"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight, Bell, ChevronDown, Compass, Gamepad2, Globe2, Plus,
  Search, Shield, Sparkles, Swords, Users, Volume2, Zap
} from "lucide-react";

type Language = "en" | "fa";

const copy = {
  en: {
    nav: ["Discover", "Friends", "Messages", "Leaderboard"],
    greeting: "Your next great game",
    sub: "starts with your people.",
    description: "Meet your friends, jump into a room, and make every match a story.",
    create: "Create a room",
    explore: "Explore games",
    online: "friends online",
    rooms: "live rooms",
    players: "players playing",
    quick: "Jump back in",
    quickSub: "Your community is one tap away.",
    featured: "Featured games",
    featuredSub: "A little friendly competition?",
    all: "See all games",
    room: "Open room",
    private: "Private lounge",
    privateSub: "Your own space. Your invited people.",
    privateCta: "Enter lounge",
    activity: "Around your circle",
    activitySub: "Good things happen when everyone is here.",
    onlineNow: "Online now",
    find: "Find people or games",
    ready: "Ready when you are",
    readySub: "Pick a game and bring your crew.",
    language: "Language",
    soon: "Coming soon"
  },
  fa: {
    nav: ["کشف بازی", "دوستان", "پیام‌ها", "جدول رتبه‌بندی"],
    greeting: "بازی بعدی و خاطره‌ساز تو",
    sub: "با آدم‌های خودت شروع می‌شه.",
    description: "دوستات رو پیدا کن، وارد اتاق شو و هر مسابقه رو به یه خاطره تبدیل کن.",
    create: "ساخت اتاق",
    explore: "دیدن بازی‌ها",
    online: "دوست آنلاین",
    rooms: "اتاق فعال",
    players: "بازیکن در حال بازی",
    quick: "ادامه بازی",
    quickSub: "جامعه دوستانت فقط یک لمس با تو فاصله داره.",
    featured: "بازی‌های منتخب",
    featuredSub: "یه رقابت دوستانه چطوره؟",
    all: "مشاهده همه بازی‌ها",
    room: "ورود به اتاق",
    private: "پاتوق خصوصی",
    privateSub: "فضای خودت؛ فقط با آدم‌هایی که دعوت می‌کنی.",
    privateCta: "ورود به پاتوق",
    activity: "در جمع دوستان",
    activitySub: "وقتی همه کنار هم هستن، اتفاق‌های خوب می‌افته.",
    onlineNow: "همین حالا آنلاین",
    find: "جست‌وجوی افراد یا بازی‌ها",
    ready: "هر وقت آماده‌ای",
    readySub: "یه بازی انتخاب کن و دوستات رو خبر کن.",
    language: "زبان",
    soon: "به‌زودی"
  }
};

const games = [
  { name: "Quick Draw", type: "Creative · 2–8", icon: "✦", tone: "pink", players: "1.2k" },
  { name: "Word Clash", type: "Words · 2–6", icon: "Aa", tone: "blue", players: "860" },
  { name: "Mini Golf", type: "Arcade · 2–4", icon: "◉", tone: "green", players: "540" }
];

export default function HomePage() {
  const [language, setLanguage] = useState<Language>("en");
  const [notice, setNotice] = useState("");
  useEffect(() => { const saved = localStorage.getItem("stargate-locale"); if (saved === "fa" || saved === "en") setLanguage(saved); }, []);
  const switchLanguage = () => { const next = rtl ? "en" : "fa"; setLanguage(next); localStorage.setItem("stargate-locale", next); };
  const t = useMemo(() => copy[language], [language]);
  const rtl = language === "fa";

  const soon = () => setNotice(t.soon);

  return (
    <main className={rtl ? "app-shell rtl" : "app-shell"} dir={rtl ? "rtl" : "ltr"} lang={language}>
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Stargate Duo home">
          <span className="brand-mark"><Gamepad2 size={21} /></span>
          <span>STARGATE<span className="brand-light"> DUO</span></span>
        </a>
        <div className="side-label">{rtl ? "فضای بازی" : "PLAY SPACE"}</div>
        <nav className="main-nav" aria-label="Main navigation">
          {t.nav.map((item, i) => {
            const Icon = [Compass, Users, Bell, Swords][i];
            return i === 1 ? <Link key={item} href="/friends" className="nav-item"><Icon size={18} /><span>{item}</span></Link> : <button key={item} className={i === 0 ? "nav-item active" : "nav-item"} onClick={soon}>
              <Icon size={18} /><span>{item}</span>{i === 2 && <i className="nav-dot" />}
            </button>;
          })}
        </nav>
        <div className="side-divider" />
        <div className="side-label">{rtl ? "فضای تو" : "YOUR SPACE"}</div>
        <button className="nav-item" onClick={soon}><Shield size={18} /><span>{t.private}</span></button>
        <div className="sidebar-bottom">
          <div className="mini-profile">
            <div className="avatar avatar-you">S</div>
            <div><strong>{rtl ? "مهمان" : "Guest player"}</strong><small>{rtl ? "خوش اومدی!" : "Welcome aboard"}</small></div>
            <ChevronDown size={16} />
          </div>
          <button className="language-switch" onClick={switchLanguage} aria-label={t.language}>
            <Globe2 size={16} /><span>{rtl ? "فارسی" : "English"}</span><span className="lang-code">{rtl ? "FA" : "EN"}</span>
          </button>
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Gamepad2 size={18} /></span> STARGATE DUO</div>
          <div className="search-wrap"><Search size={17} /><input placeholder={t.find} aria-label={t.find} /></div>
          <div className="top-actions">
            <button className="icon-button" aria-label="Notifications" onClick={soon}><Bell size={18} /></button>
            <Link className="mobile-friends-link" href="/friends" aria-label={rtl ? "دوستان" : "Friends"}><Users size={16}/></Link>
            <button className="mobile-language" onClick={switchLanguage} aria-label={rtl ? "Switch to English" : "تغییر زبان به فارسی"}><Globe2 size={16}/></button>
            <a className="profile-chip" href="/login">{rtl ? "ورود" : "Sign in"}</a><a className="auth-top-cta" href="/register">{rtl ? "ساخت حساب" : "Join"}</a>
          </div>
        </header>

        <div className="content-wrap">
          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow"><Sparkles size={14} /> {rtl ? "دنیای بازی تو، اینجاست" : "YOUR SOCIAL PLAYGROUND"}</div>
              <h1>{t.greeting}<br /><span>{t.sub}</span></h1>
              <p>{t.description}</p>
              <div className="hero-actions">
                <button className="primary-button" onClick={soon}><Plus size={18} />{t.create}</button>
                <button className="secondary-button" onClick={soon}>{t.explore}<ArrowUpRight size={17} /></button>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="planet"><Gamepad2 size={62} strokeWidth={1.2} /></div>
              <div className="float-card float-card-a"><span className="pulse" /> LIVE MATCH <b>2v2</b></div>
              <div className="float-card float-card-b"><span className="tiny-star">✦</span> +240 XP</div>
              <div className="spark spark-a">✧</div><div className="spark spark-b">✦</div>
            </div>
          </section>

          <section className="stat-grid" aria-label="Community statistics">
            <div className="stat-card"><span className="stat-icon violet"><Users size={18} /></span><div><strong>—</strong><small>{t.online}</small></div><span className="stat-note">{rtl ? "به‌زودی" : "LIVE SOON"}</span></div>
            <div className="stat-card"><span className="stat-icon cyan"><Gamepad2 size={18} /></span><div><strong>—</strong><small>{t.rooms}</small></div><span className="stat-note">{rtl ? "به‌زودی" : "LIVE SOON"}</span></div>
            <div className="stat-card"><span className="stat-icon orange"><Zap size={18} /></span><div><strong>—</strong><small>{t.players}</small></div><span className="stat-note">{rtl ? "به‌زودی" : "LIVE SOON"}</span></div>
          </section>

          <section className="section-block">
            <div className="section-heading"><div><h2>{t.featured}</h2><p>{t.featuredSub}</p></div><button className="text-link" onClick={soon}>{t.all}<ArrowUpRight size={15} /></button></div>
            <div className="game-grid">
              {games.map(game => <article className="game-card" key={game.name}>
                <div className={`game-art ${game.tone}`}><span className="game-symbol">{game.icon}</span><span className="game-online"><i /> {game.players}</span></div>
                <div className="game-info"><div><h3>{game.name}</h3><p>{game.type}</p></div><button className="round-arrow" onClick={soon} aria-label={t.room}><ArrowUpRight size={17} /></button></div>
              </article>)}
            </div>
          </section>

          <section className="bottom-grid">
            <article className="lounge-card">
              <div className="lounge-icon"><Shield size={22} /></div><div className="lounge-copy"><span className="eyebrow">{rtl ? "فقط برای دعوت‌شده‌ها" : "INVITE ONLY"}</span><h2>{t.private}</h2><p>{t.privateSub}</p><button className="lounge-link" onClick={soon}>{t.privateCta}<ArrowUpRight size={15} /></button></div>
              <div className="lounge-glow" />
            </article>
            <article className="activity-card"><div className="section-heading"><div><h2>{t.activity}</h2><p>{t.activitySub}</p></div><span className="activity-icon"><Volume2 size={17} /></span></div><div className="empty-activity"><div className="empty-orb"><Users size={23} /></div><strong>{t.ready}</strong><span>{t.readySub}</span></div></article>
          </section>
          {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss">×</button></div>}
          <footer className="footer"><span>© 2026 Stargate Duo</span><span>{rtl ? "ساخته‌شده برای بازی در کنار هم" : "Made for playing together"}</span></footer>
        </div>
      </section>
    </main>
  );
}