"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Download, Lightbulb, Mail, Music2, Newspaper, RotateCw, Sparkles } from "lucide-react";
import { toPng } from "html-to-image";
import { celebrate } from "@/lib/confetti";

type Content = Record<string, unknown>;
type Story = Record<string, unknown>;

function CountUp({ value, reduceMotion }: { value: number; reduceMotion: boolean }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    let frame = 0;
    const start = performance.now();
    const duration = 900;
    const animate = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setCount(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion, value]);
  return <strong>{(reduceMotion ? value : count).toLocaleString()}</strong>;
}

function ReadableContent({ value, label }: { value: unknown; label: string }): ReactNode {
  const heading = label.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
  if (typeof value === "string") return <section className="readable-block"><span className="micro-label">{heading}</span><p>{value}</p></section>;
  if (Array.isArray(value)) return <div className="readable-list">{value.map((entry, index) => <article className="readable-card" key={`${label}-${index}`}>
    {typeof entry === "string" ? <p>{entry}</p> : Object.entries((entry ?? {}) as Content).filter(([key]) => key !== "acceptedAnswers").map(([key, child]) => <ReadableContent key={key} value={child} label={key} />)}
  </article>)}</div>;
  if (value && typeof value === "object") return <div className="readable-list">{Object.entries(value as Content).filter(([key]) => key !== "acceptedAnswers").map(([key, child]) => <ReadableContent key={key} value={child} label={key} />)}</div>;
  return null;
}

function photosForSection(photos: string[], sectionCount: number, sectionIndex: number) {
  if (!photos.length || sectionCount <= 0) return [];
  return photos.filter((_, photoIndex) => Math.min(sectionCount - 1, Math.floor(photoIndex * sectionCount / photos.length)) === sectionIndex);
}

function StoryPhotos({ photos, alt, className = "story-photo-cluster" }: { photos: string[]; alt: string; className?: string }) {
  if (!photos.length) return null;
  return <div className={className} aria-label={alt}>{photos.map((photo, index) => <figure key={`${index}-${photo.slice(0, 24)}`}>
    <Image src={photo} alt={`${alt}, photo ${index + 1}`} width={900} height={675} unoptimized />
    {photos.length > 1 && <figcaption>PHOTO {String(index + 1).padStart(2, "0")}</figcaption>}
  </figure>)}</div>;
}

function GeneratedArtwork({ src, alt, className = "experience-artwork", onError }: { src?: string; alt: string; className?: string; onError?: () => void }) {
  if (!src) return null;
  return <figure className={className}><Image src={src} alt={alt} width={1024} height={768} unoptimized onError={onError} /><figcaption>MADE FOR THIS MOMENT</figcaption></figure>;
}

const wrappedGradients = ["linear-gradient(145deg,#dbcaff,#ad92f6 60%,#8873db)", "linear-gradient(145deg,#ffc7ac,#f38c83 58%,#d66f84)", "linear-gradient(145deg,#bce8d9,#70bda8 58%,#408e92)", "linear-gradient(145deg,#ffe99c,#ffc75e 58%,#ef926b)", "linear-gradient(145deg,#bcdaf6,#82b0ed 58%,#6e83d1)"];

function YearWrapped({ content, photos = [], artwork, onArtworkError }: { content: Content; photos?: string[]; artwork?: string; onArtworkError?: () => void }) {
  const slides = Array.isArray(content.slides) ? content.slides as Story[] : [];
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const startX = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();
  const slide = slides[index] ?? {};
  const step = (direction: number) => setIndex((current) => Math.max(0, Math.min(slides.length - 1, current + direction)));
  useEffect(() => {
    if (!playing || reduceMotion || slides.length < 2 || index >= slides.length - 1) return;
    const timer = window.setTimeout(() => setIndex((current) => Math.min(slides.length - 1, current + 1)), 7000);
    return () => window.clearTimeout(timer);
  }, [index, playing, reduceMotion, slides.length]);
  useEffect(() => {
    if (!slides.length || index !== slides.length - 1 || reduceMotion) return;
    celebrate({ particleCount: 100, spread: 72, origin: { y: 0.68 }, colors: ["#fff5b3", "#f5917e", "#b4ecb1", "#d8c7ff"] });
  }, [index, reduceMotion, slides.length]);
  const countMatch = String(slide.body ?? "").match(/\b\d{1,4}\b/);
  return <article className="feature-output wrapped-output wrapped-fullscreen" style={{ background: wrappedGradients[index % wrappedGradients.length] }} onMouseEnter={() => setPlaying(false)} onMouseLeave={() => setPlaying(true)}>
    <div className="wrapped-fullscreen-top"><span className="wrapped-brand"><Sparkles size={16} /> MOMENTIQ · YOUR YEAR</span><button className="wrapped-play" onClick={() => setPlaying((value) => !value)}>{playing ? "Pause story" : "Play story"}</button></div>
    <div className="chapter-progress" aria-label={`Slide ${index + 1} of ${slides.length}`}>{slides.map((_, item) => <span key={item} className={item <= index ? "active" : ""}><i key={`${index}-${item}`} className={item === index && playing && !reduceMotion ? "is-filling" : ""} /></span>)}</div>
    <button className="wrapped-tap-zone tap-prev" aria-label="Previous slide" onClick={() => step(-1)} />
    <button className="wrapped-tap-zone tap-next" aria-label="Next slide" onClick={() => step(1)} />
    {slides.length ? <section className="wrapped-slide story-slide" onTouchStart={(event) => { startX.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={(event) => { if (startX.current === null) return; const delta = (event.changedTouches[0]?.clientX ?? startX.current) - startX.current; if (Math.abs(delta) > 45) step(delta < 0 ? 1 : -1); startX.current = null; }}>
      <AnimatePresence mode="wait"><motion.div key={index} className="story-slide-content" initial={reduceMotion ? false : { opacity: 0, y: 25, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: -16, scale: .99 }} transition={{ duration: reduceMotion ? 0 : .4, ease: "easeOut" }}>
        <span className="slide-index">{String(index + 1).padStart(2, "0")}</span><span className="micro-label">{String(slide.eyebrow ?? "THE HIGHLIGHT")}</span>
        <h1>{String(content.title ?? "A year worth keeping")}</h1><p className="output-deck">{String(content.subtitle ?? "The little things added up to a lot.")}</p>
        {index === 0 && <GeneratedArtwork src={artwork} alt="AI-generated artwork for this year" className="wrapped-generated-artwork" onError={onArtworkError} />}
        <h2>{String(slide.heading ?? "A moment that mattered")}</h2><p>{String(slide.body ?? "")}</p>
        <StoryPhotos photos={photosForSection(photos, slides.length, index)} alt="Photos paired with this year highlight" className="wrapped-story-photos" />
        {countMatch && <motion.div className="wrapped-count" key={`count-${index}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .18, duration: reduceMotion ? 0 : .35 }}><CountUp value={Number(countMatch[0])} reduceMotion={Boolean(reduceMotion)} /><span>and it still makes the highlight reel</span></motion.div>}
      </motion.div></AnimatePresence>
    </section> : <ReadableContent value={content} label="Story" />}
    <div className="wrapped-fullscreen-bottom"><button className="quiet-button" disabled={index === 0} onClick={() => step(-1)}><ArrowLeft size={15} /> Previous</button><span>{String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span><button className="accent-button" disabled={index >= slides.length - 1} onClick={() => step(1)}>{index === slides.length - 1 ? "The whole story" : "Next moment"}<ArrowRight size={15} /></button></div>
    {index === slides.length - 1 && typeof content.closingLine === "string" && <p className="closing-note">{content.closingLine}</p>}
  </article>;
}

function FutureLetter({ content, photos = [], artwork, onArtworkError }: { content: Content; photos?: string[]; artwork?: string; onArtworkError?: () => void }) {
  const [opened, setOpened] = useState(false);
  return <article className="feature-output future-output">
    <div className="future-orbit" aria-hidden="true"><span><Sparkles size={22} /></span><i /><i /><i /></div>
    <div className="output-meta"><span>A NOTE TO YOUR FUTURE SELF</span><span>KEEP THIS CLOSE</span></div>
    <h1>{String(content.title ?? "A letter for later")}</h1><p className="output-deck">{String(content.subtitle ?? "Written by the you who is here, right now.")}</p>
    <GeneratedArtwork src={artwork} alt="AI-generated keepsake art for this letter" className="future-generated-artwork" onError={onArtworkError} />
    <button className={`letter-envelope ${opened ? "is-open" : ""}`} onClick={() => setOpened((value) => !value)} aria-expanded={opened}>
      {photos[0] ? <Image className="letter-envelope-photo" src={photos[0]} alt="A photo tucked into this letter" width={112} height={112} unoptimized /> : <span className="envelope-spark"><Mail size={22} aria-hidden="true" /></span>}<span className="envelope-copy">{opened ? "A little reminder" : "Tap to open your letter"}</span><span className="envelope-arrow">{opened ? <RotateCw size={16} aria-hidden="true" /> : <ArrowUpRight size={16} aria-hidden="true" />}</span>
    </button>
    <div className={`letter-paper ${opened ? "revealed" : ""}`} aria-hidden={!opened}>
      <span className="micro-label">FROM THE YOU WHO MADE IT HERE</span>
      <p>{String(content.letter ?? "")}</p>
      <div className="letter-signoff">{String(content.closingLine ?? "With love, you")}</div>
      <StoryPhotos photos={photos} alt="Photos from the chapter in this letter" className="letter-story-photos" />
    </div>
    {!opened && <p className="small-note">A small reminder of what matters, whenever you need it.</p>}
  </article>;
}

const newspaperThemes: Record<string, { paper: string; ink: string; accent: string; rule: string }> = {
  "Glossy pop-culture cover": { paper: "#fff1ee", ink: "#291f2b", accent: "#d44f76", rule: "#d9a6ad" },
  "Vintage birthday paper": { paper: "#f8f0dc", ink: "#2c261d", accent: "#9a7043", rule: "#9f9277" },
  "Breaking-news tabloid": { paper: "#fff8e8", ink: "#242126", accent: "#bd3134", rule: "#554d49" },
  "Royal announcement": { paper: "#f0ebf9", ink: "#28213b", accent: "#7653a1", rule: "#9584ae" },
};

function BirthdayTimes({ content, theme, photos = [], artwork, onArtworkError }: { content: Content; theme?: string; photos?: string[]; artwork?: string; onArtworkError?: () => void }) {
  const stories = Array.isArray(content.stories) ? content.stories as Story[] : [];
  const paperRef = useRef<HTMLElement>(null);
  const [downloading, setDownloading] = useState(false);
  const palette = newspaperThemes[theme ?? "Vintage birthday paper"] ?? newspaperThemes["Vintage birthday paper"];
  async function downloadPaper() {
    if (!paperRef.current) return;
    setDownloading(true);
    try {
      const data = await toPng(paperRef.current, { pixelRatio: 2, cacheBust: true, backgroundColor: palette.paper });
      const anchor = document.createElement("a"); anchor.download = "the-birthday-times.png"; anchor.href = data; anchor.click();
    } finally { setDownloading(false); }
  }
  return <div className="times-export-wrap"><article ref={paperRef} className="feature-output times-output" style={{ "--paper": palette.paper, "--paper-ink": palette.ink, "--paper-accent": palette.accent, "--paper-rule": palette.rule } as CSSProperties}>
    <div className="paper-topline"><span><Newspaper size={13} aria-hidden="true" /> THE BIRTHDAY EDITION</span><span>EST. TODAY</span><span>VOL. 01</span></div>
    <div className="paper-masthead">{String(content.masthead ?? "THE BIRTHDAY TIMES")}</div>
    <div className="paper-rule" />
    <p className="paper-kicker">A VERY IMPORTANT PERSON HAS A VERY IMPORTANT DAY</p>
    <h1>{String(content.headline ?? "Today’s headline: it’s all about you")}</h1>
    <p className="paper-deck">{String(content.subheadline ?? "The people have spoken. This one is worth celebrating.")}</p>
    <GeneratedArtwork src={artwork} alt="AI-generated birthday newspaper illustration" className="paper-generated-artwork" onError={onArtworkError} />
    {!stories.length && <StoryPhotos photos={photos} alt="Photos from this birthday edition" className="paper-story-photos paper-fallback-photos" />}
    <div className="paper-stories">{stories.map((story, index) => <section className={`paper-story ${index === 0 ? "lead-story" : ""} ${photosForSection(photos, stories.length, index).length ? "has-story-photos" : ""}`} key={index}>
      <span className="micro-label">{index === 0 ? "THE BIG STORY" : `IN OTHER NEWS · 0${index + 1}`}</span>
      <h2>{String(story.headline ?? "A moment worth mentioning")}</h2><StoryPhotos photos={photosForSection(photos, stories.length, index)} alt="Photos paired with this birthday story" className="paper-story-photos" /><p>{String(story.body ?? "")}</p>
    </section>)}</div>
    {typeof content.birthdayQuote === "string" && <blockquote>“{content.birthdayQuote}”</blockquote>}
    {typeof content.signoff === "string" && <div className="paper-signoff">{content.signoff}</div>}
  </article><button className="newspaper-download" onClick={downloadPaper} disabled={downloading}><Download size={16} /> {downloading ? "Making your keepsake…" : "Download this front page"}</button></div>;
}

function MemoryEscape({ content, code, photos = [], artwork, onArtworkError }: { content: Content; code?: string; photos?: string[]; artwork?: string; onArtworkError?: () => void }) {
  const clues = Array.isArray(content.clues) ? content.clues as Story[] : [];
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState("");
  const [isCorrect, setIsCorrect] = useState(false);
  const [checking, setChecking] = useState(false);
  const [finished, setFinished] = useState(false);
  const [shake, setShake] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [hintText, setHintText] = useState("");
  const reduceMotion = useReducedMotion();
  const clue = clues[index] ?? {};
  const accepted = Array.isArray(clue.acceptedAnswers) ? clue.acceptedAnswers.filter((item): item is string => typeof item === "string") : [];
  async function check(event: FormEvent) {
    event.preventDefault();
    setChecking(true);
    try {
      let correct: boolean;
      let feedback: string;
      if (code) {
        const response = await fetch(`/api/experiences/${encodeURIComponent(code)}/answer`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clueIndex: index, answer }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Could not check that answer.");
        correct = result.correct === true;
        feedback = correct ? String(result.message ?? "You got it.") : "Not quite. Try again, or open a hint.";
        setHintText(String(result.hint ?? clue.hint ?? "Think about the details only your group would know."));
      } else {
        correct = accepted.some((candidate) => candidate.trim().toLocaleLowerCase() === answer.trim().toLocaleLowerCase());
        feedback = correct ? String(clue.successText ?? "You got it.") : "Not quite. Try again, or open a hint.";
        setHintText(String(clue.hint ?? "Think about the details only your group would know."));
      }
      setIsCorrect(correct); setMessage(feedback); setHintVisible(false);
      if (!correct) { setShake(true); window.setTimeout(() => setShake(false), 450); }
    } catch (cause) { setIsCorrect(false); setMessage(cause instanceof Error ? cause.message : "Could not check that answer."); }
    finally { setChecking(false); }
  }
  function next() {
    if (index === clues.length - 1) { setFinished(true); if (!reduceMotion) celebrate({ particleCount: 150, spread: 90, origin: { y: .64 }, colors: ["#d5f398", "#d8ceff", "#ffb89b"] }); return; }
    setIndex((current) => current + 1); setAnswer(""); setMessage(""); setIsCorrect(false); setHintVisible(false); setHintText("");
  }
  return <article className="feature-output mystery-output">
    <div className="output-meta"><span>A LITTLE MEMORY MYSTERY</span><span>{finished ? "SOLVED" : `CLUE ${String(index + 1).padStart(2, "0")} / ${String(clues.length).padStart(2, "0")}`}</span></div>
    <div className="mystery-stars" aria-hidden="true">✦　·　✧　·　✦</div>
    <h1>{String(content.title ?? "The memory files")}</h1><p className="output-deck">{String(content.intro ?? "Every clue leads back to a moment you shared.")}</p>
    <GeneratedArtwork src={artwork} alt="AI-generated illustration for this memory mystery" className="mystery-generated-artwork" onError={onArtworkError} />
    {finished ? <motion.section className="mystery-finale" initial={reduceMotion ? false : { opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduceMotion ? 0 : .45 }}><span className="finale-mark"><Sparkles size={38} /></span><div className="micro-label">CASE CLOSED</div><p>{String(content.ending ?? "The best answer was the memories you made together.")}</p></motion.section> : clues.length ? <AnimatePresence mode="wait"><motion.section key={index} className={`clue-card ${shake ? "is-shaking" : ""}`} initial={reduceMotion ? false : { opacity: 0, x: 30 }} animate={shake && !reduceMotion ? { opacity: 1, x: [0, -9, 9, -6, 6, 0] } : { opacity: 1, x: 0 }} exit={reduceMotion ? undefined : { opacity: 0, x: -24 }} transition={{ duration: reduceMotion ? 0 : .3 }}>
      <div className="clue-stamp">MEMORY<br />NO. 0{index + 1}</div><p className="clue-scene">{String(clue.scene ?? "")}</p><h2>{String(clue.question ?? "")}</h2>
      <StoryPhotos photos={photosForSection(photos, clues.length, index)} alt="Photos from this memory" className="clue-story-photos" />
      {message && <p className={`clue-feedback ${isCorrect ? "correct" : ""}`} role="status">{message}</p>}
      {isCorrect ? <button className="accent-button" onClick={next}>{index === clues.length - 1 ? "Reveal the ending" : "Next clue"}<ArrowRight size={15} /></button> : <><form className="clue-form" onSubmit={check}><input value={answer} onChange={(event) => { setAnswer(event.target.value); setMessage(""); }} aria-label="Your answer" placeholder="What do you remember?" required /><button className="accent-button" disabled={checking}>{checking ? "Checking…" : "Unlock this memory"}<ArrowUpRight size={15} /></button></form><button className="hint-button" type="button" onClick={() => setHintVisible((value) => !value)}><Lightbulb size={15} /> {hintVisible ? "Hide hint" : "I need a hint"}</button>{hintVisible && <p className="hint-copy">{hintText || String(clue.hint ?? "Think of the details that only your group would know.")}</p>}</>}
    </motion.section></AnimatePresence> : <ReadableContent value={content} label="Story" />}
  </article>;
}

function RoastToast({ content, photos = [], artwork, onArtworkError }: { content: Content; photos?: string[]; artwork?: string; onArtworkError?: () => void }) {
  const verses = Array.isArray(content.verses) ? content.verses as Story[] : [];
  return <article className="feature-output roast-output">
    <div className="concert-lights" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    <div className="output-meta"><span>ONE-NIGHT-ONLY BIRTHDAY SET</span><span>TEXT-ONLY LYRICS</span></div>
    <div className="roast-ticket"><Music2 size={14} aria-hidden="true" /> ADMIT ONE · FRONT ROW</div>
    <h1>{String(content.title ?? "A toast to the legend")}</h1><p className="output-deck">{String(content.intro ?? "A few stories, a lot of love, and the birthday person at center stage.")}</p>
    <GeneratedArtwork src={artwork} alt="AI-generated artwork for this birthday toast" className="roast-generated-artwork" onError={onArtworkError} />
    <div className="lyric-sheet">{verses.map((verse, index) => <section className="lyric-verse" key={index}><span className="micro-label">{String(verse.section ?? `VERSE 0${index + 1}`)}</span><p>{Array.isArray(verse.lines) ? verse.lines.join("\n") : ""}</p><StoryPhotos photos={photosForSection(photos, verses.length, index)} alt="Photos from the people in this toast" className="roast-story-photos" /></section>)}</div>
    {typeof content.toast === "string" && <div className="final-toast"><span>THE TOAST</span><p>{content.toast}</p></div>}
  </article>;
}

export function ExperienceContent({ type, content, code, theme, photos = [], artwork, onArtworkError }: { type: string; content: Content; code?: string; theme?: string; photos?: string[]; artwork?: string; onArtworkError?: () => void }) {
  let experience: ReactNode;
  switch (type) {
    case "year-wrapped": experience = <YearWrapped content={content} photos={photos} artwork={artwork} onArtworkError={onArtworkError} />; break;
    case "future-me": experience = <FutureLetter content={content} photos={photos} artwork={artwork} onArtworkError={onArtworkError} />; break;
    case "birthday-times": experience = <BirthdayTimes content={content} theme={theme} photos={photos} artwork={artwork} onArtworkError={onArtworkError} />; break;
    case "memory-escape": experience = <MemoryEscape content={content} code={code} photos={photos} artwork={artwork} onArtworkError={onArtworkError} />; break;
    case "roast-toast": experience = <RoastToast content={content} photos={photos} artwork={artwork} onArtworkError={onArtworkError} />; break;
    default: experience = <article className="feature-output"><ReadableContent value={content} label="Story" /></article>;
  }
  return experience;
}
