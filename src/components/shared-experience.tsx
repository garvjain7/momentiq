"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ExperienceContent } from "@/components/experience-content";

type PublicExperience = {
  code: string;
  type: string;
  status: "published" | "locked";
  unlockAt?: string;
  expiresAt?: string | null;
  generatedData?: Record<string, unknown>;
  media?: Array<{ url: string; path?: string; mimeType?: string }>;
  contributions?: Array<{ id: string; name: string; memory: string; createdAt: string }>;
  acceptingContributions?: boolean;
};

export function SharedExperience({ code }: { code: string }) {
  const router = useRouter();
  const [experience, setExperience] = useState<PublicExperience | null>(null);
  const [ownerToken, setOwnerToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [memory, setMemory] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/experiences/${encodeURIComponent(code)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "This share link is unavailable.");
        setExperience(result.experience as PublicExperience);
        setOwnerToken(localStorage.getItem(`momentiq-owner:${code}`) ?? "");
      })
      .catch((cause) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "This share link is unavailable."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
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

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href).catch(() => undefined);
    setNotice("Link copied — send the good feeling around.");
  }

  return <main className="shared-shell">
    <header className="site-header"><Link className="brand" href="/">momentiq<span>✳</span></Link><button className="share-button" onClick={copyLink}>Share this moment ↗</button></header>
    {loading ? <div className="loading-card"><span className="loading-orb">✳</span><p>Unwrapping this moment…</p></div> : error ? <section className="message-page"><div className="section-kicker">A MOMENTIQ LINK</div><h1>This moment is out of reach.</h1><p>{error}</p><Link className="header-cta" href="/">Make another moment <span>↗</span></Link></section> : experience?.status === "locked" ? <section className="locked-card"><div className="lock-icon">⌑</div><div className="section-kicker">A NOTE FROM THE PAST</div><h1>Not quite time yet.</h1><p>This letter opens {experience.unlockAt ? new Date(experience.unlockAt).toLocaleDateString(undefined, { dateStyle: "long" }) : "on its chosen day"}. Come back then for a little message from the past.</p></section> : experience ? <>
      <ExperienceContent type={experience.type} content={experience.generatedData ?? {}} code={code} />
      {experience.media?.length ? <div className="shared-media">{experience.media.map((image, index) => <Image key={image.path ?? index} src={image.url} alt={`A memory shared with this experience, photo ${index + 1}`} width={900} height={600} unoptimized />)}</div> : null}
      {experience.type === "roast-toast" && <section className="contribution-section"><div className="section-kicker">THE FRIENDS’ VERSE</div><h2>Add your story to the toast.</h2><p>Share one memory, inside joke, or kind roast. Keep it birthday-table friendly.</p>
        {experience.acceptingContributions ? <form className="contribution-form" onSubmit={contribute}><label>Your name<input required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="What should we call you?" /></label><label>Your story<textarea required minLength={3} maxLength={1200} rows={4} value={memory} onChange={(event) => setMemory(event.target.value)} placeholder="The story everyone still brings up…" /></label><button className="big-button" disabled={sending}>{sending ? "Adding your story…" : "Add to the toast ✨"}<span>↗</span></button></form> : <div className="inline-note">The creator has closed this room to new stories.</div>}
        {experience.contributions?.length ? <div className="contribution-list">{experience.contributions.map((item) => <article className="contribution-card" key={item.id}><div className="micro-label">FROM {item.name}</div><p>{item.memory}</p></article>)}</div> : <p className="empty-contributions">The first story could be yours.</p>}
        {ownerToken && <button className="text-button owner-action" onClick={toggleRoom}>{experience.acceptingContributions ? "Close contributions" : "Reopen contributions"}</button>}
      </section>}
      {ownerToken && <div className="owner-tools"><span>You’re viewing this with creator access.</span><button className="danger-button" onClick={deleteExperience}>Delete experience</button></div>}
      {notice && <p className="global-notice" role="status">{notice}</p>}
    </> : null}
    <footer className="shared-footer"><Link href="/">Make a moment of your own ↗</Link><span>Made for the people who make life feel like something.</span></footer>
  </main>;
}
