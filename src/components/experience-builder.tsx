"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, Mail, Music2, Newspaper, ScanSearch, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ExperienceContent } from "@/components/experience-content";

const experiences = [
  { id: "year-wrapped", title: "Year Wrapped", caption: "Your year had a plot. Let’s recap it.", icon: ArrowUpRight, color: "wrapped-tile" },
  { id: "future-me", title: "Future Me", caption: "A small note for the you who’s next.", icon: Mail, color: "future-tile" },
  { id: "birthday-times", title: "Birthday Times", caption: "Breaking: your person is kind of a big deal.", icon: Newspaper, color: "times-tile" },
  { id: "memory-escape", title: "Memory Escape", caption: "A tiny mystery built from your shared lore.", icon: ScanSearch, color: "mystery-tile" },
  { id: "roast-toast", title: "Roast & Toast", caption: "A love letter with a group-chat beat.", icon: Music2, color: "roast-tile" },
] as const;

type ExperienceType = (typeof experiences)[number]["id"];
type Stage = "details" | "preview" | "share";
type Field = { key: string; label: string; placeholder?: string; helper?: string; required?: boolean; multiline?: boolean; type?: "text" | "number" | "date" | "select"; options?: string[] };
type GeneratedContent = Record<string, unknown>;
type FormValues = Record<string, string>;
type StoredDraft = { type?: string; stage?: Stage; values?: FormValues; content?: GeneratedContent; code?: string; questionIndex?: number; previews?: string[] };

const forms: Record<ExperienceType, Field[]> = {
  "year-wrapped": [
    { key: "recipientName", label: "What should we call you?", placeholder: "Your name or your nickname", required: true },
    { key: "year", label: "Which year are we wrapping?", placeholder: "2026" },
    { key: "moments", label: "The moments that made the year", placeholder: "Wins, new places, unexpected turns, tiny things you keep thinking about…", helper: "Give us the highlights in your own words.", required: true, multiline: true },
    { key: "chaosMoment", label: "One chaotic or funny moment", placeholder: "The story that still makes you laugh", multiline: true },
    { key: "tone", label: "Set the vibe", type: "select", options: ["Warm and reflective", "Funny and self-aware", "Big main-character energy"] },
  ],
  "future-me": [
    { key: "recipientName", label: "Your name", placeholder: "The name you want to sign this with", required: true },
    { key: "currentChapter", label: "What’s life looking like right now?", placeholder: "The stuff taking up space in your head lately…", required: true, multiline: true },
    { key: "hopes", label: "What do you hope happens next?", placeholder: "Big goals, small hopes, or just something you’re curious about…", required: true, multiline: true },
    { key: "rememberThis", label: "Something you want future-you to remember", placeholder: "A person, a feeling, or a tiny detail worth keeping", multiline: true },
    { key: "unlockAt", label: "Open this letter on", type: "date", required: true, helper: "Choose a day in the future. The letter stays locked until then." },
  ],
  "birthday-times": [
    { key: "recipientName", label: "Who’s on the front page?", placeholder: "Their name or legendary nickname", required: true },
    { key: "relationship", label: "Your connection", placeholder: "Best friend, sibling, partner, favorite menace…" },
    { key: "memories", label: "The stories people need to know", placeholder: "A moment, a tiny habit, a legendary incident…", required: true, multiline: true },
    { key: "insideJokes", label: "Inside jokes and signature moves", placeholder: "The deep cuts make the best headlines", multiline: true },
    { key: "style", label: "Pick the editorial vibe", type: "select", options: ["Glossy pop-culture cover", "Vintage birthday paper", "Breaking-news tabloid", "Royal announcement"] },
  ],
  "memory-escape": [
    { key: "recipientName", label: "Who’s solving the mystery?", placeholder: "Their name or nickname", required: true },
    { key: "relationship", label: "Your connection", placeholder: "The group chat, the siblings, the day-ones…" },
    { key: "memories", label: "Give us at least three memory clues", placeholder: "Put each memory on its own line. Keep the details only your person would recognize.", helper: "One memory per line works best.", required: true, multiline: true },
    { key: "finalReveal", label: "What should the final reveal feel like?", placeholder: "A birthday message, a surprise plan, or a heartfelt ending…", multiline: true },
  ],
  "roast-toast": [
    { key: "recipientName", label: "Who’s getting the birthday anthem?", placeholder: "Their name or iconic nickname", required: true },
    { key: "relationship", label: "Your connection", placeholder: "Friend group, cousin, partner in chaos…" },
    { key: "stories", label: "The stories that belong in the lyrics", placeholder: "A harmless roast, a classic incident, a thing they always do…", required: true, multiline: true },
    { key: "appreciation", label: "What do you love about them?", placeholder: "Bring the toast part too", multiline: true },
    { key: "sound", label: "What should the words feel like?", type: "select", options: ["Big pop anthem", "Pop-punk throwback", "Bollywood-inspired", "Soft acoustic toast", "Playful and affectionate"] },
  ],
};

const loadingLines = ["Pulling the best bits into focus…", "Finding the story in the details…", "Putting a little extra into this one…"];
const noFields: Field[] = [];

function readPreview(file: File) {
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function restorePhoto(dataUrl: string, index: number) {
  const [metadata, encoded = ""] = dataUrl.split(",");
  const mimeType = metadata.match(/^data:([^;]+)/)?.[1] ?? "image/jpeg";
  const raw = atob(encoded);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return new File([bytes], `moment-${index + 1}.jpg`, { type: mimeType, lastModified: Date.now() });
}

async function resizePhoto(file: File, maxDimension = 1400, quality = 0.8) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) { bitmap.close(); throw new Error("This photo could not be prepared. Try another image."); }
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("This photo could not be resized.")), "image/jpeg", quality));
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "moment"}.jpg`, { type: "image/jpeg", lastModified: file.lastModified });
}

function dataUrlToFile(dataUrl: string, filename: string) {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!match) throw new Error("The generated artwork is not in a supported image format.");
  const raw = atob(match[2]);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  const extension = match[1] === "image/png" ? "png" : match[1] === "image/webp" ? "webp" : "jpg";
  return new File([bytes], `${filename}.${extension}`, { type: match[1], lastModified: Date.now() });
}

async function compressArtwork(dataUrl: string) {
  const source = dataUrlToFile(dataUrl, "momentiq-artwork");
  let compressed = await resizePhoto(source, 1024, 0.72);
  if (compressed.size > 900 * 1024) compressed = await resizePhoto(source, 960, 0.58);
  if (compressed.size > 900 * 1024) throw new Error("This artwork is too large to save with the current photo set. Try generating it again.");
  return compressed;
}

export function ExperienceBuilder({ occasion, initialType }: { occasion: "my-birthday" | "someone-special"; initialType?: string }) {
  const router = useRouter();
  const allowedTypes = occasion === "my-birthday" ? experiences.slice(0, 2) : experiences.slice(2);
  const validInitial = allowedTypes.find((item) => item.id === initialType)?.id;
  const [type, setType] = useState<ExperienceType | "">(validInitial ?? "");
  const [stage, setStage] = useState<Stage>(validInitial ? "details" : "details");
  const [values, setValues] = useState<FormValues>({ tone: "Warm and reflective", style: "Glossy pop-culture cover", sound: "Big pop anthem" });
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [content, setContent] = useState<GeneratedContent | null>(null);
  const [artwork, setArtwork] = useState<string | null>(null);
  const [artworkStatus, setArtworkStatus] = useState<"idle" | "generating" | "ready" | "error">("idle");
  const [artworkMessage, setArtworkMessage] = useState("");
  const [artworkBusy, setArtworkBusy] = useState(false);
  const [code, setCode] = useState("");
  const [availability, setAvailability] = useState<"idle" | "checking" | "available" | "taken" | "error">("idle");
  const [checkedCode, setCheckedCode] = useState("");
  const [busy, setBusy] = useState<"generate" | "publish" | "">("");
  const [loadingIndex, setLoadingIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const [draftRestored, setDraftRestored] = useState(false);
  const [savedDraft, setSavedDraft] = useState<StoredDraft | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const reduceMotion = useReducedMotion();
  const selected = allowedTypes.find((item) => item.id === type);
  const fields = type ? forms[type] : noFields;
  const currentField = fields[questionIndex];
  const normalizedCode = code.trim().toLowerCase();
  const validCode = /^[a-z0-9][a-z0-9-]{1,21}[a-z0-9]$/.test(normalizedCode);
  const codeStatus = checkedCode === normalizedCode ? availability : "checking";
  const codeAvailable = validCode && codeStatus === "available";
  const details = useMemo(() => Object.fromEntries(fields.map((field) => [field.key, values[field.key]?.trim() ?? ""]).filter(([, value]) => value)), [fields, values]);
  const inputWords = Object.entries(details).filter(([key]) => !fields.some((field) => field.key === key && (field.type === "select" || field.type === "date")))
    .reduce((count, [, value]) => count + (typeof value === "string" ? value.trim().split(/\s+/).filter(Boolean).length : 0), 0);

  function restoreDraft(draft: StoredDraft) {
    const savedType = allowedTypes.find((item) => item.id === draft.type);
    if (!savedType) return;
    setType(savedType.id);
    if (draft.stage && ["details", "preview", "share"].includes(draft.stage)) setStage(draft.stage);
    if (draft.values && typeof draft.values === "object") setValues((current) => ({ ...current, ...draft.values }));
    if (draft.content && typeof draft.content === "object") setContent(draft.content);
    if (typeof draft.code === "string") setCode(draft.code);
    if (Number.isInteger(draft.questionIndex)) setQuestionIndex(Math.max(0, Math.min(forms[savedType.id].length, draft.questionIndex ?? 0)));
    if (Array.isArray(draft.previews) && draft.previews.length <= 4) {
      const photos = draft.previews.filter((preview): preview is string => typeof preview === "string" && preview.startsWith("data:image/jpeg;base64,"));
      setPreviews(photos);
      try { setFiles(photos.map(restorePhoto)); } catch { setFiles([]); setPreviews([]); }
    }
    setSavedDraft(null);
    setDraftRestored(true);
  }

  function startExperience(id: ExperienceType) {
    setType(id);
    setStage("details");
    setValues({ tone: "Warm and reflective", style: "Glossy pop-culture cover", sound: "Big pop anthem" });
    setFiles([]); setPreviews([]); setContent(null); setArtwork(null);
    setArtworkStatus("idle"); setArtworkMessage(""); setCode(""); setQuestionIndex(0);
    setSavedDraft(null); setDraftRestored(true); setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = sessionStorage.getItem(`momentiq-draft:${occasion}`);
        if (stored) {
          const draft = JSON.parse(stored) as StoredDraft;
          if (allowedTypes.some((item) => item.id === draft.type)) {
            if (initialType && draft.type === initialType) restoreDraft(draft);
            else if (!initialType) setSavedDraft(draft);
          }
        }
      } catch { sessionStorage.removeItem(`momentiq-draft:${occasion}`); }
      setDraftRestored(true);
    }, 0);
    return () => window.clearTimeout(timer);
  // Inspect once per builder visit; resume drafts only when the user chooses.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [occasion, initialType]);

  useEffect(() => {
    if (!draftRestored || (!type && savedDraft)) return;
    try { sessionStorage.setItem(`momentiq-draft:${occasion}`, JSON.stringify({ type, stage, values, content, code, questionIndex, previews })); }
    catch { sessionStorage.setItem(`momentiq-draft:${occasion}`, JSON.stringify({ type, stage, values, code, questionIndex })); }
  }, [code, content, draftRestored, occasion, previews, questionIndex, savedDraft, stage, type, values]);

  useEffect(() => {
    if (busy !== "generate") return;
    const timer = window.setInterval(() => setLoadingIndex((index) => (index + 1) % loadingLines.length), 1800);
    return () => window.clearInterval(timer);
  }, [busy]);

  useEffect(() => {
    if (!validCode) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setAvailability("checking"); setCheckedCode("");
      try {
        const response = await fetch(`/api/codes/check?code=${encodeURIComponent(normalizedCode)}`, { signal: controller.signal, cache: "no-store" });
        const result = await response.json();
        setAvailability(response.ok && result.available ? "available" : response.ok ? "taken" : "error"); setCheckedCode(normalizedCode);
      } catch { if (!controller.signal.aborted) { setAvailability("error"); setCheckedCode(normalizedCode); } }
    }, 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [normalizedCode, validCode]);

  function changeStage(next: Stage) {
    setStage(next); setNotice(""); window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setValue(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function advanceQuestion() {
    if (!currentField) return;
    if (currentField.required && !values[currentField.key]?.trim()) { setNotice("Add this detail to keep going."); return; }
    if (currentField.key === "unlockAt" && Date.parse(values.unlockAt ?? "") <= Date.now()) { setNotice("Choose a day in the future for your letter."); return; }
    if (currentField.key === "memories" && (values.memories ?? "").split(/\n+/).filter((line) => line.trim()).length < 3) { setNotice("Add at least three memories, one per line, so we can build the mystery."); return; }
    setNotice(""); setQuestionIndex((index) => Math.min(fields.length, index + 1));
  }

  async function handlePhotos(event: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files ?? []).filter((file) => !files.some((current) => current.name === file.name && current.size === file.size && current.lastModified === file.lastModified));
    if (files.length + chosen.length > 4) { setNotice("You can add up to four photos. Remove one before adding more."); event.target.value = ""; return; }
    if (chosen.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
      setNotice("Photos can be JPEG, PNG, or WebP."); event.target.value = ""; return;
    }
    if (!chosen.length) { event.target.value = ""; return; }
    setPhotoProcessing(true);
    try {
      const resized = await Promise.all(chosen.map((file) => resizePhoto(file)));
      if ([...files, ...resized].reduce((size, file) => size + file.size, 0) > 3 * 1024 * 1024) throw new Error("After resizing, your photos must total 3 MB or less.");
      const resizedPreviews = await Promise.all(resized.map(readPreview));
      setNotice(""); setFiles((current) => [...current, ...resized]); setPreviews((current) => [...current, ...resizedPreviews]);
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Could not prepare these photos."); }
    finally { setPhotoProcessing(false); event.target.value = ""; }
  }

  function removePhoto(indexToRemove: number) {
    setFiles((current) => current.filter((_, index) => index !== indexToRemove));
    setPreviews((current) => current.filter((_, index) => index !== indexToRemove));
    setNotice("");
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (!type) return;
    if (type === "future-me" && Date.parse(values.unlockAt ?? "") <= Date.now()) { setNotice("Choose a date in the future for your letter."); return; }
    if (type === "memory-escape" && (values.memories ?? "").split(/\n+/).filter((line) => line.trim()).length < 3) { setNotice("Add at least three memories, one per line, so we can build the mystery."); return; }
    setBusy("generate"); setNotice(""); setArtwork(null); setArtworkStatus("generating"); setArtworkMessage("");
    try {
      const body = new FormData(); body.set("payload", JSON.stringify({ type, details })); files.forEach((file) => body.append("images", file));
      const [storyResponseResult, artworkResponseResult] = await Promise.allSettled([
        fetch("/api/ai/generate", { method: "POST", body }),
        fetch("/api/ai/artwork", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, details }) }),
      ]);
      if (storyResponseResult.status === "rejected") throw storyResponseResult.reason;
      const response = storyResponseResult.value;
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Couldn’t make this moment yet. Give it another try.");
      setContent(result.experience.content as GeneratedContent);
      if (artworkResponseResult.status === "fulfilled") {
        const artworkResult = await artworkResponseResult.value.json().catch(() => ({}));
        if (artworkResponseResult.value.ok && typeof artworkResult.image === "string" && artworkResult.image.startsWith("data:image/")) {
          setArtwork(artworkResult.image); setArtworkStatus("ready"); setArtworkMessage("AI artwork is ready. Your uploaded photos stay saved as a fallback.");
        } else {
          setArtworkStatus("error"); setArtworkMessage(artworkResult.error ?? "AI artwork couldn’t be made this time. Your story and uploaded photos are still ready.");
        }
      } else {
        setArtworkStatus("error"); setArtworkMessage("AI artwork couldn’t be reached. Your story and uploaded photos are still ready.");
      }
      changeStage("preview");
    } catch (cause) { setArtworkStatus("error"); setArtworkMessage("Artwork generation did not finish. You can retry it from the preview."); setNotice(cause instanceof Error ? cause.message : "Couldn’t make this moment yet. Give it another try."); }
    finally { setBusy(""); }
  }

  async function regenerateArtwork() {
    if (!type || !content || artworkBusy) return;
    setArtworkBusy(true); setArtworkStatus("generating"); setArtworkMessage("");
    try {
      const response = await fetch("/api/ai/artwork", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, details }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || typeof result.image !== "string" || !result.image.startsWith("data:image/")) {
        throw new Error(result.error ?? "AI artwork couldn’t be made this time.");
      }
      setArtwork(result.image); setArtworkStatus("ready"); setArtworkMessage("New artwork is ready. Your uploaded photos stay saved as a fallback.");
    } catch (cause) {
      setArtworkStatus("error"); setArtworkMessage(cause instanceof Error ? cause.message : "AI artwork couldn’t be made this time.");
    } finally { setArtworkBusy(false); }
  }

  function artworkControls() {
    return <div className={`artwork-status artwork-${artworkStatus}`} role="status" aria-live="polite">
      <span>{artworkStatus === "generating" ? "Making a custom illustration…" : artworkStatus === "ready" ? artworkMessage : artworkStatus === "error" ? artworkMessage : "A custom illustration will be added when available."}</span>
      {(artworkStatus === "error" || artworkStatus === "ready") && <button type="button" className="text-button" disabled={artworkBusy} onClick={regenerateArtwork}>{artworkBusy ? "Making another…" : artworkStatus === "ready" ? "Try another illustration" : "Retry illustration"}</button>}
    </div>;
  }

  function handleArtworkError() {
    setArtwork(null);
    setArtworkStatus("error");
    setArtworkMessage("The illustration couldn’t be displayed. Your uploaded photos are showing instead.");
  }

  async function publish() {
    if (!type || !content || !codeAvailable) return;
    setBusy("publish"); setNotice("");
    try {
      const body = new FormData();
      body.set("experience", JSON.stringify({ type, slug: normalizedCode, inputData: details, generatedData: content }));
      files.forEach((file) => body.append("files", file));
      if (artwork) body.set("artwork", await compressArtwork(artwork));
      const response = await fetch("/api/experiences", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) { setAvailability("taken"); setCheckedCode(normalizedCode); }
        throw new Error(result.error ?? "Couldn’t publish this link. Please try again.");
      }
      localStorage.setItem(`momentiq-owner:${normalizedCode}`, result.ownerToken);
      localStorage.setItem(`momentiq-owner:${result.experience.code}`, result.ownerToken);
      sessionStorage.removeItem(`momentiq-draft:${occasion}`);
      await navigator.clipboard.writeText(`${window.location.origin}${result.experience.url}`).catch(() => undefined);
      router.push(result.experience.url);
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Couldn’t publish this link. Please try again."); }
    finally { setBusy(""); }
  }

  const intro = occasion === "my-birthday" ? { tag: "THE BIRTHDAY IS YOURS", title: "Make a moment for yourself.", sub: "A little celebration of who you are and where you’re headed." } : { tag: "YOU KNOW THEIR LORE", title: "Make your person feel seen.", sub: "The best gifts feel like they could only come from you." };
  const steps: Stage[] = ["details", "preview", "share"];

  return <main className="create-shell">
    <header className="site-header create-header"><Link className="brand" href="/">momentiq<span><Sparkles size={17} aria-hidden="true" /></span></Link><Link className="exit-link" href="/">Save this for later <b>×</b></Link></header>
    <div className="create-progress" aria-label={`Step ${steps.indexOf(stage) + 1} of 3`}>{steps.map((item, index) => <div className={`progress-step ${steps.indexOf(stage) >= index ? "is-active" : ""}`} key={item}><span>{String(index + 1).padStart(2, "0")}</span><b>{item === "details" ? "The details" : item === "preview" ? "The reveal" : "The link"}</b></div>)}</div>
    <section className="create-heading"><span className="section-kicker">{selected ? selected.title.toUpperCase() : intro.tag}</span><h1>{stage === "details" ? selected ? selected.title : intro.title : stage === "preview" ? "Okay, this is getting good." : "Give this moment a link."}</h1><p>{stage === "details" ? selected ? selected.caption : intro.sub : stage === "preview" ? "This is your first look. Nothing’s saved yet." : "Choose a custom code and send it to your people."}</p></section>

    {!selected ? <section className="pick-experience"><div className="selection-note"><span>01 / 02</span><p>Pick what feels right. You can always come back.</p></div><div className="pick-grid">{allowedTypes.map((item) => <button className={`pick-card ${item.color}`} key={item.id} onClick={() => startExperience(item.id)}><span className="pick-icon"><item.icon size={24} aria-hidden="true" /></span><span className="micro-label">{item.id === "year-wrapped" ? "THE HIGHLIGHT REEL" : item.id === "future-me" ? "A LETTER, LATER" : item.id === "birthday-times" ? "THE FRONT PAGE" : item.id === "memory-escape" ? "THE DEEP CUTS" : "FRIEND GROUP CLASSIC"}</span><h2>{item.title}</h2><p>{item.caption}</p><b>Let’s do this <i><ArrowUpRight size={14} aria-hidden="true" /></i></b></button>)}</div>{savedDraft?.type && <div className="saved-draft"><p>Your saved draft: <strong>{experiences.find((item) => item.id === savedDraft.type)?.title}</strong></p><button className="text-button" type="button" onClick={() => restoreDraft(savedDraft)}>Continue where you left off <ArrowUpRight size={15} aria-hidden="true" /></button></div>}</section> : <>
      {stage === "details" && <form className="details-layout" onSubmit={generate}>
          <div className="form-main"><button type="button" className="back-link" onClick={() => setType("")}><ArrowLeft size={14} aria-hidden="true" /> All experiences</button><div className="form-intro"><span className="form-step">A FEW GOOD DETAILS</span><h2>Start with the stuff that makes them them.</h2><p>Specific beats perfect. Write it how you’d tell a friend.</p></div>
          <div className="question-progress"><span>QUESTION {String(Math.min(questionIndex + 1, fields.length + 1)).padStart(2, "0")} / {String(fields.length + 1).padStart(2, "0")}</span><div><i style={{ width: `${((questionIndex + 1) / (fields.length + 1)) * 100}%` }} /></div></div>
          <AnimatePresence mode="wait" initial={false}><motion.div key={`${type}-${currentField?.key ?? "photos"}`} className="question-screen" initial={reduceMotion ? false : { opacity: 0, x: 22 }} animate={{ opacity: 1, x: 0 }} exit={reduceMotion ? undefined : { opacity: 0, x: -18 }} transition={{ duration: reduceMotion ? 0 : .23 }}>
            {currentField ? <label className="field-wrap question-field"><span className="field-heading"><b>{currentField.label}</b><small>{currentField.required ? "REQUIRED" : "OPTIONAL"}</small></span>
              {currentField.type === "select" ? <select autoFocus value={values[currentField.key] ?? currentField.options?.[0] ?? ""} onChange={(event) => setValue(currentField.key, event.target.value)}>{currentField.options?.map((option) => <option key={option}>{option}</option>)}</select> : currentField.multiline ? <textarea autoFocus value={values[currentField.key] ?? ""} onChange={(event) => setValue(currentField.key, event.target.value)} placeholder={currentField.placeholder} required={currentField.required} maxLength={2000} rows={6} /> : <input autoFocus type={currentField.type ?? "text"} value={values[currentField.key] ?? ""} onChange={(event) => setValue(currentField.key, event.target.value)} placeholder={currentField.placeholder} required={currentField.required} maxLength={currentField.key === "unlockAt" ? undefined : 180} />}
              {currentField.helper && <span className="field-helper">{currentField.helper}</span>}
            </label> : <p className="field-helper photo-step-copy">Photos are ready below. Add a few, then make the first draft.</p>}
          </motion.div></AnimatePresence>
          <div className="field-wrap photo-field"><div className="field-heading"><b>Add a couple photos <small>(optional)</small></b><small>{files.length} / 4 ADDED</small></div><label className={`photo-drop ${photoProcessing ? "is-processing" : ""}`}><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={photoProcessing || files.length >= 4} onChange={handlePhotos} /><span className="photo-plus">＋</span><span><b>{photoProcessing ? "Getting your photos ready…" : files.length >= 4 ? "That’s the full set" : files.length ? "Add more photos" : "Choose photos"}</b><small>JPEG, PNG or WebP · up to 4 photos · 3 MB total</small></span></label>
            {previews.length > 0 && <div className="photo-preview-row">{previews.map((src, index) => <div className="photo-preview" key={`${files[index]?.name}-${index}`}><Image src={src} alt={`Selected photo ${index + 1}`} width={144} height={128} unoptimized /><button className="photo-remove" type="button" onClick={() => removePhoto(index)} aria-label={`Remove ${files[index]?.name ?? `photo ${index + 1}`}`} title="Remove photo"><X size={14} aria-hidden="true" /></button><span>{files[index]?.name}</span></div>)}</div>}
          </div>
          {type === "roast-toast" && questionIndex === 0 && <div className="inline-note"><Music2 size={18} aria-hidden="true" /><p>We’ll make text lyrics only. After you share the link, your friends can add their own stories.</p></div>}
          {notice && !busy && <p className="inline-error" role="alert">{notice}</p>}
          <div className={`word-budget ${inputWords > 140 ? "is-over" : ""}`} role="status"><span>Your story details</span><strong>{inputWords} / 140 words</strong><div className="word-budget-track"><i style={{ width: `${Math.min(100, (inputWords / 140) * 100)}%` }} /></div></div>
          {questionIndex < fields.length ? <div className="question-controls"><button type="button" className="quiet-button" disabled={questionIndex === 0} onClick={() => { setNotice(""); setQuestionIndex((index) => Math.max(0, index - 1)); }}><ArrowLeft size={14} /> Back</button><button type="button" className="big-button" onClick={advanceQuestion}>{currentField?.required ? "Next question" : "Continue"}<ArrowUpRight size={17} /></button>{!currentField?.required && <button type="button" className="skip-question" onClick={() => setQuestionIndex((index) => Math.min(fields.length, index + 1))}>Skip this one</button>}</div> : <div className="question-controls"><button type="button" className="quiet-button" onClick={() => { setNotice(""); setQuestionIndex((index) => Math.max(0, index - 1)); }}><ArrowLeft size={14} /> Back</button><button className="big-button" disabled={Boolean(busy) || photoProcessing || inputWords > 140}>{busy === "generate" ? "Making your first draft…" : "Make the first draft"}<ArrowUpRight size={17} aria-hidden="true" /></button></div>}
          <p className="privacy-note">Your draft stays in this tab until you make its share link.</p>
        </div>
        <aside className={`form-side ${selected.color}`}><span className="side-stamp">A LITTLE MOMENTIQ</span><div className="side-illustration"><span className="side-big-icon"><selected.icon size={48} strokeWidth={1.6} aria-hidden="true" /></span><i /><i /><i /></div><span className="micro-label">{selected.id === "year-wrapped" ? "A YEAR IN THE REARVIEW" : selected.id === "future-me" ? "A MOMENT FOR LATER" : selected.id === "birthday-times" ? "EXTRA! EXTRA!" : selected.id === "memory-escape" ? "BET YOU REMEMBER" : "THE TOAST IS LOADING"}</span><p>{selected.caption}</p><div className="side-bottom"><span>MADE FOR SHARING</span><b>{String(allowedTypes.indexOf(selected) + 1).padStart(2, "0")} / 0{allowedTypes.length}</b></div></aside>
      </form>}

      {stage === "preview" && content && <section className="preview-stage">{artworkControls()}<ExperienceContent type={type} content={content} theme={values.style} photos={artwork ? [] : previews} artwork={artwork ?? undefined} onArtworkError={handleArtworkError} /><div className="preview-actions"><button className="quiet-button" onClick={() => changeStage("details")}><ArrowLeft size={14} aria-hidden="true" /> Tweak the details</button><button className="big-button" onClick={() => changeStage("share")}>This is the one <ArrowUpRight size={17} aria-hidden="true" /></button></div><p className="privacy-note">Still a draft. Nothing has been saved.</p></section>}

      {stage === "share" && content && <section className="share-stage"><div className="share-preview"><ExperienceContent type={type} content={content} theme={values.style} photos={artwork ? [] : previews} artwork={artwork ?? undefined} onArtworkError={handleArtworkError} /></div><div className="share-panel">{artworkControls()}<span className="section-kicker">THE LAST LITTLE THING</span><h2>Make it easy to find.</h2><p>Choose a name for your link. We’ll add a short random ending when it’s created:</p><label className="slug-label">YOUR MOMENT’S LINK<div className="slug-input"><span>{typeof window === "undefined" ? "momentiq.app" : window.location.host}/b/</span><input value={code} onChange={(event) => setCode(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 23))} maxLength={23} placeholder="your-name" autoComplete="off" aria-label="Choose your share code" /></div></label>
          <p className="slug-example">Preview: /b/{normalizedCode || "your-name"}-a1b2c3</p>
          <p className={`slug-status slug-${codeAvailable ? "available" : codeStatus}`}>{!validCode ? "3–23 characters · start and end with a letter or number" : codeStatus === "checking" || codeStatus === "idle" ? "Checking that name…" : codeAvailable ? "That name’s free ✨" : codeStatus === "taken" ? "Already taken. Try a different one." : "Couldn’t check right now. Try again."}</p>
          {notice && <p className="inline-error" role="alert">{notice}</p>}
          <button className="big-button publish-button" disabled={Boolean(busy) || !codeAvailable} onClick={publish}>{busy === "publish" ? "Saving your moment…" : "Save it & copy the link"}<ArrowUpRight size={17} aria-hidden="true" /></button>
          <button className="quiet-button edit-link" onClick={() => changeStage("preview")}><ArrowLeft size={14} aria-hidden="true" /> Back to the preview</button>
          <p className="privacy-note">This is when your moment is saved. No account needed.</p>
        </div></section>}
    </>}

    {busy === "generate" && <div className="generation-veil" role="status" aria-live="polite"><div className="generation-orbit"><span><Sparkles size={28} /></span><i /><i /></div><span className="section-kicker">A LITTLE MOMENTIQ MAGIC</span><h2>{loadingLines[loadingIndex]}</h2><p>Good details deserve a second to become a story.</p></div>}
  </main>;
}
