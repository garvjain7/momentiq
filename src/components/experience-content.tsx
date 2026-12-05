"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";

type Content = Record<string, unknown>;
type Story = Record<string, unknown>;

function ReadableContent({ value, label }: { value: unknown; label: string }): ReactNode {
  const heading = label.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
  if (typeof value === "string") return <section className="readable-block"><span className="micro-label">{heading}</span><p>{value}</p></section>;
  if (Array.isArray(value)) return <div className="readable-list">{value.map((entry, index) => <article className="readable-card" key={`${label}-${index}`}>
    {typeof entry === "string" ? <p>{entry}</p> : Object.entries((entry ?? {}) as Content).filter(([key]) => key !== "acceptedAnswers").map(([key, child]) => <ReadableContent key={key} value={child} label={key} />)}
  </article>)}</div>;
  if (value && typeof value === "object") return <div className="readable-list">{Object.entries(value as Content).filter(([key]) => key !== "acceptedAnswers").map(([key, child]) => <ReadableContent key={key} value={child} label={key} />)}</div>;
  return null;
}

function YearWrapped({ content }: { content: Content }) {
  const slides = Array.isArray(content.slides) ? content.slides as Story[] : [];
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);
  const slide = slides[index] ?? {};
  return <article className="feature-output wrapped-output">
    <div className="output-meta"><span>YOUR YEAR, IN MOMENTS</span><span>{String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span></div>
    <h1>{String(content.title ?? "A year worth keeping")}</h1><p className="output-deck">{String(content.subtitle ?? "The little things added up to a lot.")}</p>
    <div className="chapter-progress" aria-label={`Slide ${index + 1} of ${slides.length}`}>{slides.map((_, item) => <span key={item} className={item <= index ? "active" : ""} />)}</div>
    {slides.length ? <section key={index} className="wrapped-slide" onTouchStart={(event) => { startX.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={(event) => {
      if (startX.current === null) return;
      const delta = (event.changedTouches[0]?.clientX ?? startX.current) - startX.current;
      if (Math.abs(delta) > 45) setIndex((current) => Math.max(0, Math.min(slides.length - 1, current + (delta < 0 ? 1 : -1))));
      startX.current = null;
    }}>
      <span className="slide-index">{String(index + 1).padStart(2, "0")}</span>
      <span className="micro-label">{String(slide.eyebrow ?? "THE HIGHLIGHT")}</span>
      <h2>{String(slide.heading ?? "A moment that mattered")}</h2>
      <p>{String(slide.body ?? "")}</p>
    </section> : <ReadableContent value={content} label="Story" />}
    <div className="slide-controls"><button className="quiet-button" disabled={index === 0} onClick={() => setIndex((current) => Math.max(0, current - 1))}>← Previous</button><button className="accent-button" disabled={index >= slides.length - 1} onClick={() => setIndex((current) => Math.min(slides.length - 1, current + 1))}>{index === slides.length - 1 ? "All caught up" : "Next moment →"}</button></div>
    {index === slides.length - 1 && typeof content.closingLine === "string" && <p className="closing-note">{content.closingLine}</p>}
  </article>;
}

function FutureLetter({ content }: { content: Content }) {
  const [opened, setOpened] = useState(false);
  return <article className="feature-output future-output">
    <div className="future-orbit" aria-hidden="true"><span>✳</span><i /><i /><i /></div>
    <div className="output-meta"><span>A NOTE TO YOUR FUTURE SELF</span><span>KEEP THIS CLOSE</span></div>
    <h1>{String(content.title ?? "A letter for later")}</h1><p className="output-deck">{String(content.subtitle ?? "Written by the you who is here, right now.")}</p>
    <button className={`letter-envelope ${opened ? "is-open" : ""}`} onClick={() => setOpened((value) => !value)} aria-expanded={opened}>
      <span className="envelope-spark">✳</span><span className="envelope-copy">{opened ? "A little reminder" : "Tap to open your letter"}</span><span className="envelope-arrow">{opened ? "↻" : "↗"}</span>
    </button>
    <div className={`letter-paper ${opened ? "revealed" : ""}`} aria-hidden={!opened}>
      <span className="micro-label">FROM THE YOU WHO MADE IT HERE</span>
      <p>{String(content.letter ?? "")}</p>
      <div className="letter-signoff">{String(content.closingLine ?? "With love, you")}</div>
    </div>
    {!opened && <p className="small-note">A small reminder of what matters, whenever you need it.</p>}
  </article>;
}

function BirthdayTimes({ content }: { content: Content }) {
  const stories = Array.isArray(content.stories) ? content.stories as Story[] : [];
  return <article className="feature-output times-output">
    <div className="paper-topline"><span>THE BIRTHDAY EDITION</span><span>EST. TODAY</span><span>VOL. 01</span></div>
    <div className="paper-masthead">{String(content.masthead ?? "THE BIRTHDAY TIMES")}</div>
    <div className="paper-rule" />
    <p className="paper-kicker">A VERY IMPORTANT PERSON HAS A VERY IMPORTANT DAY</p>
    <h1>{String(content.headline ?? "Today’s headline: it’s all about you")}</h1>
    <p className="paper-deck">{String(content.subheadline ?? "The people have spoken. This one is worth celebrating.")}</p>
    <div className="paper-stories">{stories.map((story, index) => <section className={`paper-story ${index === 0 ? "lead-story" : ""}`} key={index}>
      <span className="micro-label">{index === 0 ? "THE BIG STORY" : `IN OTHER NEWS · 0${index + 1}`}</span>
      <h2>{String(story.headline ?? "A moment worth mentioning")}</h2><p>{String(story.body ?? "")}</p>
    </section>)}</div>
    {typeof content.birthdayQuote === "string" && <blockquote>“{content.birthdayQuote}”</blockquote>}
    {typeof content.signoff === "string" && <div className="paper-signoff">{content.signoff}</div>}
  </article>;
}

function MemoryEscape({ content, code }: { content: Content; code?: string }) {
  const clues = Array.isArray(content.clues) ? content.clues as Story[] : [];
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState("");
  const [isCorrect, setIsCorrect] = useState(false);
  const [checking, setChecking] = useState(false);
  const [finished, setFinished] = useState(false);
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
        feedback = correct ? String(result.message ?? "You got it.") : `Hint: ${String(result.hint ?? "Try another answer.")}`;
      } else {
        correct = accepted.some((candidate) => candidate.trim().toLocaleLowerCase() === answer.trim().toLocaleLowerCase());
        feedback = correct ? String(clue.successText ?? "You got it.") : `Hint: ${String(clue.hint ?? "Try another answer.")}`;
      }
      setIsCorrect(correct); setMessage(feedback);
    } catch (cause) { setIsCorrect(false); setMessage(cause instanceof Error ? cause.message : "Could not check that answer."); }
    finally { setChecking(false); }
  }
  function next() {
    if (index === clues.length - 1) { setFinished(true); return; }
    setIndex((current) => current + 1); setAnswer(""); setMessage(""); setIsCorrect(false);
  }
  return <article className="feature-output mystery-output">
    <div className="output-meta"><span>A LITTLE MEMORY MYSTERY</span><span>{finished ? "SOLVED" : `CLUE ${String(index + 1).padStart(2, "0")} / ${String(clues.length).padStart(2, "0")}`}</span></div>
    <div className="mystery-stars" aria-hidden="true">✦　·　✧　·　✦</div>
    <h1>{String(content.title ?? "The memory files")}</h1><p className="output-deck">{String(content.intro ?? "Every clue leads back to a moment you shared.")}</p>
    {finished ? <section className="mystery-finale"><span className="finale-mark">✦</span><div className="micro-label">CASE CLOSED</div><p>{String(content.ending ?? "The best answer was the memories you made together.")}</p></section> : clues.length ? <section key={index} className="clue-card">
      <div className="clue-stamp">MEMORY<br />NO. 0{index + 1}</div><p className="clue-scene">{String(clue.scene ?? "")}</p><h2>{String(clue.question ?? "")}</h2>
      {message && <p className={`clue-feedback ${isCorrect ? "correct" : ""}`} role="status">{message}</p>}
      {isCorrect ? <button className="accent-button" onClick={next}>{index === clues.length - 1 ? "Reveal the ending →" : "Next clue →"}</button> : <form className="clue-form" onSubmit={check}><input value={answer} onChange={(event) => { setAnswer(event.target.value); setMessage(""); }} aria-label="Your answer" placeholder="What do you remember?" required /><button className="accent-button" disabled={checking}>{checking ? "Checking…" : "Unlock this memory ↗"}</button></form>}
    </section> : <ReadableContent value={content} label="Story" />}
  </article>;
}

function RoastToast({ content }: { content: Content }) {
  const verses = Array.isArray(content.verses) ? content.verses as Story[] : [];
  return <article className="feature-output roast-output">
    <div className="concert-lights" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    <div className="output-meta"><span>ONE-NIGHT-ONLY BIRTHDAY SET</span><span>TEXT-ONLY LYRICS</span></div>
    <div className="roast-ticket">ADMIT ONE · FRONT ROW</div>
    <h1>{String(content.title ?? "A toast to the legend")}</h1><p className="output-deck">{String(content.intro ?? "A few stories, a lot of love, and the birthday person at center stage.")}</p>
    <div className="lyric-sheet">{verses.map((verse, index) => <section className="lyric-verse" key={index}><span className="micro-label">{String(verse.section ?? `VERSE 0${index + 1}`)}</span><p>{Array.isArray(verse.lines) ? verse.lines.join("\n") : ""}</p></section>)}</div>
    {typeof content.toast === "string" && <div className="final-toast"><span>THE TOAST</span><p>{content.toast}</p></div>}
  </article>;
}

export function ExperienceContent({ type, content, code }: { type: string; content: Content; code?: string }) {
  switch (type) {
    case "year-wrapped": return <YearWrapped content={content} />;
    case "future-me": return <FutureLetter content={content} />;
    case "birthday-times": return <BirthdayTimes content={content} />;
    case "memory-escape": return <MemoryEscape content={content} code={code} />;
    case "roast-toast": return <RoastToast content={content} />;
    default: return <article className="feature-output"><ReadableContent value={content} label="Story" /></article>;
  }
}
