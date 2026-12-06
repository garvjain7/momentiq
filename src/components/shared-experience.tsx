"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, LockKeyhole, Share2, Sparkles } from "lucide-react";
import { ExperienceContent } from "@/components/experience-content";
import type { PublicExperience } from "@/lib/experiences/public";

export function SharedExperience({ code, initialExperience, initialError }: { code: string; initialExperience: PublicExperience | null; initialError?: string }) {
  const router = useRouter();
  const [experience, setExperience] = useState<PublicExperience | null>(initialExperience);
  const [ownerToken, setOwnerToken] = useState("");
  const [error] = useState(initialError ?? "");
  const [name, setName] = useState("");
  const [memory, setMemory] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const ownerTimer = window.setTimeout(() => setOwnerToken(localStorage.getItem(`momentiq-owner:${code}`) ?? ""), 0);
    const refreshSignedMedia = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`/api/experiences/${encodeURIComponent(code)}`, { cache: "no-store" });
        const result = await response.json();
        if (response.ok) setExperience(result.experience as PublicExperience);
      } catch { /* Existing signed photos remain visible until another refresh succeeds. */ }
    };
    document.addEventListener("visibilitychange", refreshSignedMedia);
    return () => { window.clearTimeout(ownerTimer); document.removeEventListener("visibilitychange", refreshSignedMedia); };
  }, [code]);

  async function contribute(event: FormEvent) {
    event.preventDefault(); setSending(true); setNotice("");
    try {
      const response = await fetch(`/api/experiences/${encodeURIComponent(code)}/contributions`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, memory }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not add your story.");
      setExperience((current) => current ? { ...current, contributions: [...(current.contributions ?? []), result.contribution] } : current);
      setName(""); setMemory(""); setNotice("Your story joined the toast ✨");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Could not add your story."); }
    finally { setSending(false); }
  }

  async function toggleRoom() {
    if (!ownerToken || !experience) return;
    setNotice("");
    try {
      const response = await fetch(`/api/experiences/${encodeURIComponent(code)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ acceptingContributions: !experience.acceptingContributions }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not update the room.");
      setExperience((current) => current ? { ...current, acceptingContributions: !current.acceptingContributions } : current);
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Could not update the room."); }
  }

  async function deleteExperience() {
    if (!ownerToken || !window.confirm("Delete this experience and its uploaded photos? This can’t be undone.")) return;
    const response = await fetch(`/api/experiences/${encodeURIComponent(code)}`, { method: "DELETE", headers: { Authorization: `Bearer ${ownerToken}` } });
    if (response.ok) {
      localStorage.removeItem(`momentiq-owner:${code}`);
      router.push("/");
    } else setNotice("Could not delete this experience.");
  }

  function handleArtworkError() {
    setExperience((current) => current?.artwork ? { ...current, artwork: undefined } : current);
    setNotice("The illustration couldn’t be displayed. Showing the original uploaded photos instead.");
  }

  async function copyLink() {
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url: window.location.href }); return; }
      catch (cause) { if (cause instanceof DOMException && cause.name === "AbortError") return; }
    }
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(window.location.href);
      else {
        const field = document.createElement("textarea"); field.value = window.location.href; field.style.position = "fixed"; field.style.opacity = "0";
        document.body.append(field); field.select(); document.execCommand("copy"); field.remove();
      }
      setNotice("Link copied — send the good feeling around.");
    } catch { setNotice("Your link is ready in the address bar to copy."); }
  }

  return <main className="shared-shell">
    <header className="site-header"><Link className="brand" href="/">momentiq<span><Sparkles size={17} aria-hidden="true" /></span></Link><button className="share-button" onClick={copyLink}><Share2 size={15} aria-hidden="true" /> Share this moment</button></header>
    {error && !experience ? <section className="message-page"><div className="section-kicker">A MOMENTIQ LINK</div><h1>This moment is out of reach.</h1><p>{error}</p><Link className="header-cta" href="/">Make another moment <ArrowUpRight aria-hidden="true" /></Link></section> : experience?.status === "locked" ? <section className="locked-card"><div className="lock-icon"><LockKeyhole aria-hidden="true" /></div><div className="section-kicker">A NOTE FROM THE PAST</div><h1>Not quite time yet.</h1><p>This letter opens {experience.unlockAt ? new Date(experience.unlockAt).toLocaleDateString(undefined, { dateStyle: "long" }) : "on its chosen day"}. Come back then for a little message from the past.</p></section> : experience ? <>
      <ExperienceContent type={experience.type} content={experience.generatedData ?? {}} code={code} theme={experience.theme} photos={experience.artwork ? [] : experience.media?.map((image) => image.url)} artwork={experience.artwork} onArtworkError={handleArtworkError} />
      {!experience.artwork && experience.media?.length ? <div className="shared-media">{experience.media.map((image, index) => <Image key={image.path ?? index} src={image.url} alt={`A memory shared with this experience, photo ${index + 1}`} width={900} height={600} unoptimized />)}</div> : null}
      {experience.type === "roast-toast" && <section className="contribution-section"><div className="section-kicker">THE FRIENDS’ VERSE</div><h2>Add your story to the toast.</h2><p>Share one memory, inside joke, or kind roast. Keep it birthday-table friendly.</p>
        {experience.acceptingContributions ? <form className="contribution-form" onSubmit={contribute}><label>Your name<input required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="What should we call you?" /></label><label>Your story<textarea required minLength={3} maxLength={1200} rows={4} value={memory} onChange={(event) => setMemory(event.target.value)} placeholder="The story everyone still brings up…" /></label><button className="big-button" disabled={sending}>{sending ? "Adding your story…" : "Add to the toast"}<Sparkles size={17} aria-hidden="true" /></button></form> : <div className="inline-note">The creator has closed this room to new stories.</div>}
        {experience.contributions?.length ? <div className="contribution-list">{experience.contributions.map((item) => <article className="contribution-card" key={item.id}><div className="micro-label">FROM {item.name}</div><p>{item.memory}</p></article>)}</div> : <p className="empty-contributions">The first story could be yours.</p>}
        {ownerToken && <button className="text-button owner-action" onClick={toggleRoom}>{experience.acceptingContributions ? "Close contributions" : "Reopen contributions"}</button>}
      </section>}
      {ownerToken && <div className="owner-tools"><span>You’re viewing this with creator access.</span><button className="danger-button" onClick={deleteExperience}>Delete experience</button></div>}
      {notice && <p className="global-notice" role="status">{notice}</p>}
    </> : null}
    <footer className="shared-footer"><Link href="/">Make a moment of your own <ArrowUpRight size={15} aria-hidden="true" /></Link><span>Made for the people who make life feel like something.</span></footer>
  </main>;
}
