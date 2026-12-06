import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Heart, Mail, Music2, Newspaper, ScanSearch, Sparkles } from "lucide-react";
import { TiltCard } from "@/components/tilt-card";

const experiences = [
  { title: "Year Wrapped", type: "year-wrapped", path: "my-birthday", number: "01", tag: "YOUR YEAR, YOUR CUT", color: "wrapped-tile", icon: ArrowUpRight, copy: "The plot twists, tiny wins, and moments that made it yours." },
  { title: "Future Me", type: "future-me", path: "my-birthday", number: "02", tag: "A NOTE FOR LATER", color: "future-tile", icon: Mail, copy: "Say something to the version of you that’s still becoming." },
  { title: "Birthday Times", type: "birthday-times", path: "someone-special", number: "03", tag: "BREAKING: BIRTHDAY", color: "times-tile", icon: Newspaper, copy: "Put your favorite person on the front page. Finally." },
  { title: "Memory Escape", type: "memory-escape", path: "someone-special", number: "04", tag: "A VERY PERSONAL MYSTERY", color: "mystery-tile", icon: ScanSearch, copy: "Make them solve the memories only your group knows." },
  { title: "Roast & Toast", type: "roast-toast", path: "someone-special", number: "05", tag: "THE FRIEND GROUP CLASSIC", color: "roast-tile", icon: Music2, copy: "Collect the stories. Turn the friendly chaos into lyrics." },
];

function SoloArtwork() {
  return <svg className="path-artwork" viewBox="0 0 640 430" role="img" aria-labelledby="solo-art-title">
    <title id="solo-art-title">Illustration of a birthday cake and glowing candles</title>
    <defs><linearGradient id="solo-bg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#FFB86B" /><stop offset=".52" stopColor="#FA6F7E" /><stop offset="1" stopColor="#B965B5" /></linearGradient><linearGradient id="solo-cake" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#FFF1D1" /><stop offset="1" stopColor="#F3D0D9" /></linearGradient><radialGradient id="solo-glow"><stop stopColor="#FFE798" stopOpacity=".92" /><stop offset="1" stopColor="#FFE798" stopOpacity="0" /></radialGradient></defs>
    <rect width="640" height="430" fill="url(#solo-bg)" />
    <circle cx="522" cy="82" r="148" fill="#FFD790" opacity=".48" /><circle cx="522" cy="82" r="220" fill="url(#solo-glow)" />
    <path d="M0 334c104-51 191-22 270 14s175 45 370-24v106H0z" fill="#6A407A" opacity=".55" />
    <path d="M62 70c8-24 35-24 43 0l5 20H57zM144 125c7-20 29-20 36 0l4 18h-44zM529 176c7-20 29-20 36 0l4 18h-44z" fill="#FFF0BA" opacity=".85" />
    <path d="M74 318h239l-24 34H98z" fill="#E8A7B7" /><path d="M101 269h189v50H101z" fill="url(#solo-cake)" /><path d="M123 234h145v38H123z" fill="#FFF4DE" /><path d="M100 265c15 15 27-13 42 1 14 13 28-13 42 0s30 14 44 0 28 13 51-1" fill="none" stroke="#E98B9C" strokeWidth="8" strokeLinecap="round" />
    <path d="M147 233v-41M190 233v-50M232 233v-41" stroke="#FFE3A4" strokeWidth="7" strokeLinecap="round" /><path d="M147 190c-13-17 5-30 0-43 18 11 15 29 0 43M190 181c-14-19 6-31 0-48 18 13 15 33 0 48M232 190c-13-17 5-30 0-43 18 11 15 29 0 43" fill="#FFF4A7" />
    <path d="M427 291c-37-50-16-122 36-133 47-10 88 34 81 78-6 40-37 71-75 75z" fill="#463152" /><path d="M444 208c-2-24 15-38 35-35 20 2 31 22 24 40-6 15-20 22-37 20-13-2-21-11-22-25z" fill="#D88E83" /><path d="M418 299c22-48 92-50 124-12l22 47H397z" fill="#3E334F" /><path d="M446 159l19-31 19 31" fill="#F1C46E" /><circle cx="464" cy="126" r="7" fill="#FFF1BD" />
    <g fill="#FFF1C1"><path d="M355 83l5 15 15 5-15 5-5 15-5-15-15-5 15-5z"/><path d="M570 262l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/><circle cx="375" cy="204" r="4"/><circle cx="84" cy="172" r="5"/></g>
    <path d="M366 337c-14-15-34 7-12 24l12 10 12-10c22-17 2-39-12-24z" fill="#FFCAD1" />
  </svg>;
}

function FriendsArtwork() {
  return <svg className="path-artwork" viewBox="0 0 640 430" role="img" aria-labelledby="friends-art-title">
    <title id="friends-art-title">Illustration of friends celebrating around a birthday cake</title>
    <defs><linearGradient id="crew-bg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#9B95FF" /><stop offset=".52" stopColor="#E58CBF" /><stop offset="1" stopColor="#FFAF76" /></linearGradient><linearGradient id="crew-light" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#FFE7A3" /><stop offset="1" stopColor="#FFB66D" /></linearGradient></defs>
    <rect width="640" height="430" fill="url(#crew-bg)" />
    <path d="M44 75h552v13H44z" fill="#433968" opacity=".52" />
    <path d="M77 73l28 48 28-48M183 73l28 48 28-48M289 73l28 48 28-48M395 73l28 48 28-48M501 73l28 48 28-48" fill="#FFD57B" />
    <path d="M77 74h480" stroke="#FFF3D0" strokeWidth="5" strokeDasharray="1 25" strokeLinecap="round" />
    <circle cx="319" cy="174" r="54" fill="#F4B695" /><path d="M264 168c1-45 27-70 61-67 36 3 54 31 50 71-13-21-26-30-43-29-20 1-37 16-68 25z" fill="#42304A" /><path d="M267 211c24-16 82-15 105 5l41 125H226z" fill="#FFDC7B" />
    <circle cx="148" cy="194" r="43" fill="#A96E64" /><path d="M107 188c-2-34 22-59 49-57 27 2 43 24 40 54-14-15-29-18-41-17-20 2-30 12-48 20z" fill="#342B49" /><path d="M112 230c20-17 55-16 76 3l40 112H79z" fill="#5B53AA" />
    <circle cx="492" cy="190" r="42" fill="#F4C39D" /><path d="M450 187c-4-34 18-55 45-57 29-2 49 22 43 59-14-14-31-23-48-20-14 2-27 12-40 18z" fill="#6A394E" /><path d="M460 227c20-18 52-18 73 0l39 119H425z" fill="#F18C9D" />
    <path d="M220 333h201l-20 41H239z" fill="#FFF0CC" /><path d="M243 293h155v41H243z" fill="#FFF7E6" /><path d="M263 260h115v34H263z" fill="#FFE5C1" /><path d="M246 290c12 12 22-10 34 1s25 11 37 0 22 11 36 0 21 10 45-1" fill="none" stroke="#F28EA1" strokeWidth="7" strokeLinecap="round" /><path d="M291 259v-35M323 259v-43M355 259v-35" stroke="#FFF6D5" strokeWidth="6" strokeLinecap="round"/><path d="M291 220c-12-15 5-26 0-39 16 9 13 25 0 39M323 212c-12-17 5-28 0-42 17 11 14 29 0 42M355 220c-12-15 5-26 0-39 16 9 13 25 0 39" fill="url(#crew-light)" />
    <path d="M285 151l34-65 34 65z" fill="#FFD37C" stroke="#FFF2C9" strokeWidth="5"/><circle cx="319" cy="83" r="7" fill="#FFF2C9" />
    <g fill="#FFF3C7"><path d="M90 244l5 14 14 5-14 5-5 14-5-14-14-5 14-5z"/><path d="M548 120l5 14 14 5-14 5-5 14-5-14-14-5 14-5z"/><circle cx="234" cy="167" r="5"/><circle cx="402" cy="193" r="4"/><circle cx="574" cy="270" r="6"/><circle cx="58" cy="166" r="4"/></g>
  </svg>;
}

export default function Home() {
  return <main className="home-shell">
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Momentiq home">momentiq<span><Sparkles size={18} aria-hidden="true" /></span></Link>
      <nav aria-label="Main navigation"><a href="#experiences">The experiences</a><a href="#how-it-works">How it works</a></nav>
      <Link className="header-cta" href="#celebrate">Make a moment <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </header>

    <section className="home-hero" id="celebrate">
      <div className="hero-copy-block">
        <div className="hero-kicker"><span className="kicker-dot" /> BIRTHDAYS, WITH A LITTLE MORE YOU IN THEM</div>
        <h1>Make it feel like <span>their kind of</span> birthday.</h1>
        <p>For the inside jokes, the camera roll, the people who just get it. Make something worth sending to the group chat.</p>
        <div className="hero-note"><span><Sparkles size={16} aria-hidden="true" /></span> No account needed <i /> Drafts stay yours until you share</div>
      </div>
      <div className="choice-heading"><span>FIRST THINGS FIRST</span><p>Who are we celebrating?</p></div>
      <div className="path-card-grid">
        <TiltCard className="path-tilt"><Link className="path-card path-self" href="/celebrate/my-birthday">
          <div className="path-art art-solo"><SoloArtwork /><div className="art-preview wrapped-hero-preview"><div className="wrapped-preview-top"><span><Sparkles size={12} /> YOUR YEAR, YOUR CUT</span><b>03 / 08</b></div><div className="wrapped-preview-bars"><i /><i /><i /><i /><i /></div><span className="wrapped-preview-kicker">THE PLOT TWIST</span><strong>You kept<br />showing up.</strong><div className="wrapped-preview-bottom"><span>2026 · A YEAR IN MOMENTS</span><ArrowUpRight size={15} /></div></div><span className="art-caption">chapter 01 · the main character</span></div>
          <div className="path-card-copy"><div><span className="path-eyebrow">MAKE A MOMENT FOR YOURSELF</span><h2>It’s my birthday</h2><p>Your year, your memories, your next chapter.</p></div><span className="path-arrow"><ArrowUpRight aria-hidden="true" /></span></div>
        </Link></TiltCard>
        <TiltCard className="path-tilt"><Link className="path-card path-friend" href="/celebrate/someone-special">
          <div className="path-art art-friends"><FriendsArtwork /><div className="art-preview newspaper-hero-preview"><div className="newspaper-preview-top"><span>SPECIAL EDITION</span><span>EST. TODAY</span></div><b className="newspaper-preview-masthead">THE BIRTHDAY TIMES</b><div className="newspaper-preview-rule" /><span className="newspaper-preview-kicker">BREAKING: A VERY GOOD HUMAN</span><strong>THE WORLD’S<br />FAVORITE PERSON<br />LEVELS UP</strong><div className="newspaper-preview-photo"><Heart size={27} fill="currentColor" /></div><div className="newspaper-preview-bottom">A LIFE WELL LOVED · VOL. 01</div></div><span className="art-caption">chapter 02 · the people person</span></div>
          <div className="path-card-copy"><div><span className="path-eyebrow">MAKE A MOMENT FOR YOUR PERSON</span><h2>Someone special</h2><p>Turn what you know about them into a proper surprise.</p></div><span className="path-arrow"><ArrowUpRight aria-hidden="true" /></span></div>
        </Link></TiltCard>
      </div>
      <a className="scroll-cue" href="#experiences"><span><ArrowDown size={14} aria-hidden="true" /></span> OR TAKE A LOOK AROUND</a>
    </section>

    <section className="experience-section" id="experiences">
      <div className="section-topline"><div><span className="section-kicker">FIVE WAYS TO MAKE IT PERSONAL</span><h2>Pick the feeling.<br /><em>We’ll help with the rest.</em></h2></div><p>Each one starts with your details and ends somewhere worth sharing.</p></div>
      <div className="experience-rail">{experiences.map((experience) => <Link className={`experience-tile ${experience.color}`} href={`/celebrate/${experience.path}?type=${experience.type}`} key={experience.type}>
        <div className="tile-top"><span>{experience.tag}</span><b>{experience.number}</b></div><span className="tile-icon" aria-hidden="true"><experience.icon size={24} strokeWidth={1.8} /></span><h3>{experience.title}</h3><p>{experience.copy}</p><span className="tile-link">MAKE THIS ONE <b><ArrowRight size={14} aria-hidden="true" /></b></span>
      </Link>)}</div>
      <div className="rail-hint"><span>SWIPE TO EXPLORE</span><i /></div>
    </section>

    <section className="how-section" id="how-it-works"><div className="how-heading"><span className="section-kicker">EASY AS THREE LITTLE THINGS</span><h2>A few details in.<br /><em>A whole moment out.</em></h2></div>
      <div className="how-steps"><article><span>01</span><h3>Tell us the lore</h3><p>Drop in a few stories, details, or photos. The specifics are what make it yours.</p></article><article><span>02</span><h3>Make it yours</h3><p>Get a first version, see how it feels, and shape the moment before it goes anywhere.</p></article><article><span>03</span><h3>Send the link</h3><p>Pick a custom link, share it with your people, and let the birthday happen.</p></article></div>
    </section>

    <footer className="site-footer"><Link className="brand" href="/">momentiq<span><Sparkles size={18} aria-hidden="true" /></span></Link><p>For the people who make your life feel like something.</p><span>MADE WITH A LITTLE EXTRA CARE © MOMENTIQ</span></footer>
  </main>;
}
