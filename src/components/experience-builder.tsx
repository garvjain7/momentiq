"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { ExperienceContent } from "@/components/experience-content";

const experiences = [
  { id: "year-wrapped", title: "Year Wrapped", caption: "Your year had a plot. Let’s recap it.", icon: "↗", color: "wrapped-tile" },
  { id: "future-me", title: "Future Me", caption: "A small note for the you who’s next.", icon: "✉", color: "future-tile" },
  { id: "birthday-times", title: "Birthday Times", caption: "Breaking: your person is kind of a big deal.", icon: "✳", color: "times-tile" },
  { id: "memory-escape", title: "Memory Escape", caption: "A tiny mystery built from your shared lore.", icon: "⌁", color: "mystery-tile" },
  { id: "roast-toast", title: "Roast & Toast", caption: "A love letter with a group-chat beat.", icon: "♫", color: "roast-tile" },
] as const;

type ExperienceType = (typeof experiences)[number]["id"];
type Stage = "details" | "preview" | "share";
type Field = { key: string; label: string; placeholder?: string; helper?: string; required?: boolean; multiline?: boolean; type?: "text" | "number" | "date" | "select"; options?: string[] };
type GeneratedContent = Record<string, unknown>;
type FormValues = Record<string, string>;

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
  const [code, setCode] = useState("");
  const [availability, setAvailability] = useState<"idle" | "checking" | "available" | "taken" | "error">("idle");
  const [checkedCode, setCheckedCode] = useState("");
  const [busy, setBusy] = useState<"generate" | "publish" | "">("");
  const [loadingIndex, setLoadingIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const selected = allowedTypes.find((item) => item.id === type);
  const fields = type ? forms[type] : noFields;
  const normalizedCode = code.trim().toLowerCase();
  const validCode = /^[a-z0-9][a-z0-9-]{2,29}$/.test(normalizedCode);
  const codeStatus = checkedCode === normalizedCode ? availability : "checking";
  const codeAvailable = validCode && codeStatus === "available";
  const details = useMemo(() => Object.fromEntries(fields.map((field) => [field.key, values[field.key]?.trim() ?? ""]).filter(([, value]) => value)), [fields, values]);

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

  async function handlePhotos(event: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files ?? []);
    if (chosen.length > 4 || chosen.reduce((size, file) => size + file.size, 0) > 3 * 1024 * 1024) {
      setNotice("Choose up to four photos that total 3 MB or less."); event.target.value = ""; setFiles([]); setPreviews([]); return;
    }
    if (chosen.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
      setNotice("Photos can be JPEG, PNG, or WebP."); event.target.value = ""; setFiles([]); setPreviews([]); return;
    }
    setNotice(""); setFiles(chosen); setPreviews(await Promise.all(chosen.map(readPreview)));
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (!type) return;
    if (type === "future-me" && Date.parse(values.unlockAt ?? "") <= Date.now()) { setNotice("Choose a date in the future for your letter."); return; }
    if (type === "memory-escape" && (values.memories ?? "").split(/\n+/).filter((line) => line.trim()).length < 3) { setNotice("Add at least three memories, one per line, so we can build the mystery."); return; }
    setBusy("generate"); setNotice("");
    try {
      const body = new FormData(); body.set("payload", JSON.stringify({ type, details })); files.forEach((file) => body.append("images", file));
      const response = await fetch("/api/ai/generate", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Couldn’t make this moment yet. Give it another try.");
      setContent(result.experience.content as GeneratedContent); changeStage("preview");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Couldn’t make this moment yet. Give it another try."); }
    finally { setBusy(""); }
  }

  async function publish() {
    if (!type || !content || !codeAvailable) return;
    setBusy("publish"); setNotice("");
    try {
      const body = new FormData();
      body.set("experience", JSON.stringify({ type, slug: normalizedCode, inputData: details, generatedData: content }));
      files.forEach((file) => body.append("files", file));
      const response = await fetch("/api/experiences", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) { setAvailability("taken"); setCheckedCode(normalizedCode); }
        throw new Error(result.error ?? "Couldn’t publish this link. Please try again.");
      }
      localStorage.setItem(`momentiq-owner:${normalizedCode}`, result.ownerToken);
      await navigator.clipboard.writeText(`${window.location.origin}${result.experience.url}`).catch(() => undefined);
      router.push(result.experience.url);
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Couldn’t publish this link. Please try again."); }
    finally { setBusy(""); }
  }

  const intro = occasion === "my-birthday" ? { tag: "THE BIRTHDAY IS YOURS", title: "Make a moment for yourself.", sub: "A little celebration of who you are and where you’re headed." } : { tag: "YOU KNOW THEIR LORE", title: "Make your person feel seen.", sub: "The best gifts feel like they could only come from you." };
  const steps: Stage[] = ["details", "preview", "share"];

  return <main className="create-shell">
    <header className="site-header create-header"><Link className="brand" href="/">momentiq<span>✳</span></Link><Link className="exit-link" href="/">Save this for later <b>×</b></Link></header>
    <div className="create-progress" aria-label={`Step ${steps.indexOf(stage) + 1} of 3`}>{steps.map((item, index) => <div className={`progress-step ${steps.indexOf(stage) >= index ? "is-active" : ""}`} key={item}><span>{String(index + 1).padStart(2, "0")}</span><b>{item === "details" ? "The details" : item === "preview" ? "The reveal" : "The link"}</b></div>)}</div>
    <section className="create-heading"><span className="section-kicker">{selected ? selected.title.toUpperCase() : intro.tag}</span><h1>{stage === "details" ? selected ? selected.title : intro.title : stage === "preview" ? "Okay, this is getting good." : "Give this moment a link."}</h1><p>{stage === "details" ? selected ? selected.caption : intro.sub : stage === "preview" ? "This is your first look. Nothing’s saved yet." : "Choose a custom code and send it to your people."}</p></section>

    {!selected ? <section className="pick-experience"><div className="selection-note"><span>01 / 02</span><p>Pick what feels right. You can always come back.</p></div><div className="pick-grid">{allowedTypes.map((item) => <button className={`pick-card ${item.color}`} key={item.id} onClick={() => { setType(item.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}><span className="pick-icon">{item.icon}</span><span className="micro-label">{item.id === "year-wrapped" ? "THE HIGHLIGHT REEL" : item.id === "future-me" ? "A LETTER, LATER" : item.id === "birthday-times" ? "THE FRONT PAGE" : item.id === "memory-escape" ? "THE DEEP CUTS" : "FRIEND GROUP CLASSIC"}</span><h2>{item.title}</h2><p>{item.caption}</p><b>Let’s do this <i>↗</i></b></button>)}</div></section> : <>
      {stage === "details" && <form className="details-layout" onSubmit={generate}>
        <div className="form-main"><button type="button" className="back-link" onClick={() => setType("")}>← All experiences</button><div className="form-intro"><span className="form-step">A FEW GOOD DETAILS</span><h2>Start with the stuff that makes them them.</h2><p>Specific beats perfect. Write it how you’d tell a friend.</p></div>
          {fields.map((field, index) => <label className="field-wrap" key={field.key}><span className="field-heading"><b>{field.label}</b><small>{String(index + 1).padStart(2, "0")}</small></span>
            {field.type === "select" ? <select value={values[field.key] ?? field.options?.[0] ?? ""} onChange={(event) => setValue(field.key, event.target.value)}>{field.options?.map((option) => <option key={option}>{option}</option>)}</select> : field.multiline ? <textarea value={values[field.key] ?? ""} onChange={(event) => setValue(field.key, event.target.value)} placeholder={field.placeholder} required={field.required} maxLength={2000} rows={4} /> : <input type={field.type ?? "text"} value={values[field.key] ?? ""} onChange={(event) => setValue(field.key, event.target.value)} placeholder={field.placeholder} required={field.required} maxLength={field.key === "unlockAt" ? undefined : 180} />}
            {field.helper && <span className="field-helper">{field.helper}</span>}
          </label>)}
          <div className="field-wrap photo-field"><div className="field-heading"><b>Add a couple photos <small>(optional)</small></b><small>+03</small></div><label className="photo-drop"><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePhotos} /><span className="photo-plus">＋</span><span><b>Drop in the camera roll</b><small>JPEG, PNG or WebP · up to 4 photos · 3 MB total</small></span></label>
            {previews.length > 0 && <div className="photo-preview-row">{previews.map((src, index) => <div className="photo-preview" key={`${files[index]?.name}-${index}`}><Image src={src} alt={`Selected photo ${index + 1}`} width={144} height={128} unoptimized /><span>{files[index]?.name}</span></div>)}</div>}
          </div>
          {type === "roast-toast" && <div className="inline-note"><span>♫</span><p>We’ll make text lyrics only. After you share the link, your friends can add their own stories.</p></div>}
          {notice && !busy && <p className="inline-error" role="alert">{notice}</p>}
          <button className="big-button" disabled={Boolean(busy)}>{busy === "generate" ? "Making your first draft…" : "Make the first draft"}<span>↗</span></button>
          <p className="privacy-note">Your draft stays in this tab until you make its share link.</p>
        </div>
        <aside className={`form-side ${selected.color}`}><span className="side-stamp">A LITTLE MOMENTIQ</span><div className="side-illustration"><span className="side-big-icon">{selected.icon}</span><i /><i /><i /></div><span className="micro-label">{selected.id === "year-wrapped" ? "A YEAR IN THE REARVIEW" : selected.id === "future-me" ? "A MOMENT FOR LATER" : selected.id === "birthday-times" ? "EXTRA! EXTRA!" : selected.id === "memory-escape" ? "BET YOU REMEMBER" : "THE TOAST IS LOADING"}</span><p>{selected.caption}</p><div className="side-bottom"><span>MADE FOR SHARING</span><b>{String(allowedTypes.indexOf(selected) + 1).padStart(2, "0")} / 0{allowedTypes.length}</b></div></aside>
      </form>}

      {stage === "preview" && content && <section className="preview-stage"><ExperienceContent type={type} content={content} /><div className="preview-actions"><button className="quiet-button" onClick={() => changeStage("details")}>← Tweak the details</button><button className="big-button" onClick={() => changeStage("share")}>This is the one <span>↗</span></button></div><p className="privacy-note">Still a draft. Nothing has been saved.</p></section>}

      {stage === "share" && content && <section className="share-stage"><div className="share-preview"><ExperienceContent type={type} content={content} /></div><div className="share-panel"><span className="section-kicker">THE LAST LITTLE THING</span><h2>Make it easy to find.</h2><p>Pick a short code. Your link will look like this:</p><label className="slug-label">YOUR MOMENT’S LINK<div className="slug-input"><span>{typeof window === "undefined" ? "momentiq.app" : window.location.host}/b/</span><input value={code} onChange={(event) => setCode(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30))} maxLength={30} placeholder="your-code" autoComplete="off" aria-label="Choose your share code" /></div></label>
          <p className={`slug-status slug-${codeAvailable ? "available" : codeStatus}`}>{!validCode ? "3–30 characters · letters, numbers, hyphens" : codeStatus === "checking" || codeStatus === "idle" ? "Checking that one…" : codeAvailable ? "That one’s free ✨" : codeStatus === "taken" ? "Already taken. Try a different one." : "Couldn’t check right now. Try again."}</p>
          {notice && <p className="inline-error" role="alert">{notice}</p>}
          <button className="big-button publish-button" disabled={Boolean(busy) || !codeAvailable} onClick={publish}>{busy === "publish" ? "Saving your moment…" : "Save it & copy the link"}<span>↗</span></button>
          <button className="quiet-button edit-link" onClick={() => changeStage("preview")}>← Back to the preview</button>
          <p className="privacy-note">This is when your moment is saved. No account needed.</p>
        </div></section>}
    </>}

    {busy === "generate" && <div className="generation-veil" role="status" aria-live="polite"><div className="generation-orbit"><span>✳</span><i /><i /></div><span className="section-kicker">A LITTLE MOMENTIQ MAGIC</span><h2>{loadingLines[loadingIndex]}</h2><p>Good details deserve a second to become a story.</p></div>}
  </main>;
}
