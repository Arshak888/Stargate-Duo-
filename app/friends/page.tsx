"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Globe2, LoaderCircle, Search, UserPlus, Users, X } from "lucide-react";

type Locale = "en" | "fa";
type Person = { id: string; username: string; displayName: string; avatarUrl: string | null; status?: string; level?: number };
type FriendRequest = { id: string; sender: Person; createdAt: string };

const words = {
  en: {
    back: "Back to home", title: "Your people", subtitle: "Find friends, grow your circle, and invite them to play.",
    search: "Search by username or display name", find: "Find people", friends: "Friends",
    requests: "Incoming requests", emptyFriends: "Your circle starts here", emptyRequests: "No pending requests",
    emptySearch: "No players found. Try another name.", add: "Add friend", sent: "Request sent",
    accept: "Accept", decline: "Decline", online: "Online", offline: "Offline",
    level: "Level", loading: "Loading…", login: "Sign in to manage your friends",
    loginText: "You need an account to find and add players.", error: "Something went wrong. Please try again.",
    already: "A request already exists or you are already friends.", language: "فارسی"
  },
  fa: {
    back: "بازگشت به خانه", title: "آدم‌های خودت", subtitle: "دوست پیدا کن، جمع خودت را بساز و با هم بازی کنید.",
    search: "جست‌وجو با نام کاربری یا نام نمایشی", find: "جست‌وجوی بازیکن", friends: "دوستان",
    requests: "درخواست‌های دریافتی", emptyFriends: "جمع دوستانت از اینجا شکل می‌گیرد", emptyRequests: "درخواستی برای نمایش وجود ندارد",
    emptySearch: "بازیکنی پیدا نشد؛ نام دیگری را امتحان کن.", add: "افزودن دوست", sent: "درخواست ارسال شد",
    accept: "تأیید", decline: "رد کردن", online: "آنلاین", offline: "آفلاین",
    level: "سطح", loading: "در حال بارگذاری…", login: "برای مدیریت دوستان وارد شو",
    loginText: "برای جست‌وجو و افزودن بازیکن به حساب کاربری نیاز داری.", error: "مشکلی پیش آمد؛ دوباره تلاش کن.",
    already: "درخواست قبلاً ارسال شده یا این بازیکن دوست توست.", language: "English"
  }
};

export default function FriendsPage() {
  const [locale, setLocale] = useState<Locale>("en");
  const [friends, setFriends] = useState<Person[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [results, setResults] = useState<Person[]>([]);
  const [searched, setSearched] = useState(false);
  const [query, setQuery] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [message, setMessage] = useState("");
  const t = words[locale];
  const rtl = locale === "fa";

  useEffect(() => {
    const saved = localStorage.getItem("stargate-locale");
    if (saved === "fa" || saved === "en") setLocale(saved);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [friendResponse, requestResponse] = await Promise.all([
        fetch("/api/friends", { cache: "no-store" }),
        fetch("/api/friends/requests", { cache: "no-store" })
      ]);
      if (friendResponse.status === 401 || requestResponse.status === 401) {
        setAuthRequired(true);
        return;
      }
      if (!friendResponse.ok || !requestResponse.ok) throw new Error("load_failed");
      const [friendData, requestData] = await Promise.all([friendResponse.json(), requestResponse.json()]);
      setFriends(friendData.friends || []);
      setRequests(requestData.requests || []);
      setAuthRequired(false);
    } catch {
      setMessage(t.error);
    } finally {
      setLoading(false);
    }
  }, [t.error]);

  useEffect(() => { void load(); }, [load]);

  async function searchPeople(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    setSearched(true);
    if (term.length < 2) { setResults([]); return; }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/users/search?q=" + encodeURIComponent(term), { cache: "no-store" });
      if (response.status === 401) { setAuthRequired(true); return; }
      const data = await response.json();
      if (!response.ok) throw new Error("search_failed");
      setResults(data.users || []);
    } catch { setMessage(t.error); }
    finally { setBusy(false); }
  }

  async function addFriend(username: string, id: string) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/friends/requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username })
      });
      const data = await response.json();
      if (!response.ok) { setMessage(data.error === "ALREADY_FRIENDS" || data.error?.includes("REQUEST") ? t.already : t.error); return; }
      setSent(current => [...current, id]);
    } catch { setMessage(t.error); }
    finally { setBusy(false); }
  }

  async function respond(requestId: string, action: "accept" | "decline") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/friends/requests/" + encodeURIComponent(requestId), {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action })
      });
      if (!response.ok) throw new Error("request_failed");
      await load();
    } catch { setMessage(t.error); }
    finally { setBusy(false); }
  }

  function switchLocale() {
    const next = rtl ? "en" : "fa";
    setLocale(next);
    localStorage.setItem("stargate-locale", next);
  }

  if (authRequired) return (
    <main className="friends-page" dir={rtl ? "rtl" : "ltr"} lang={locale}>
      <header className="friends-top"><Link href="/">{t.back}</Link><button onClick={switchLocale}><Globe2 size={16}/>{t.language}</button></header>
      <section className="friends-auth"><span className="friends-mark"><Users size={26}/></span><h1>{t.login}</h1><p>{t.loginText}</p><Link className="friends-primary" href="/login">{locale === "fa" ? "ورود به حساب" : "Sign in"}</Link></section>
    </main>
  );

  return (
    <main className="friends-page" dir={rtl ? "rtl" : "ltr"} lang={locale}>
      <header className="friends-top"><Link href="/"><ArrowLeft size={16}/>{t.back}</Link><button onClick={switchLocale}><Globe2 size={16}/>{t.language}</button></header>
      <div className="friends-wrap">
        <div className="friends-heading"><span className="friends-eyebrow">STARGATE DUO · SOCIAL</span><h1>{t.title}</h1><p>{t.subtitle}</p></div>
        <section className="friends-search-card">
          <form onSubmit={searchPeople}><div className="friends-search-input"><Search size={18}/><input value={query} onChange={e=>{setQuery(e.target.value);setSearched(false);setResults([]);}} placeholder={t.search} minLength={2}/></div><button className="friends-primary" disabled={busy || query.trim().length<2}>{busy ? <LoaderCircle className="friends-spin" size={16}/> : <UserPlus size={16}/>} {t.find}</button></form>
          {message && <p className="friends-message" role="status">{message}</p>}
          {results.length>0 && <div className="friends-results">{results.map(person=><PersonRow key={person.id} person={person} locale={locale} action={sent.includes(person.id) ? <span className="friends-sent"><Check size={14}/>{t.sent}</span> : <button disabled={busy} className="friends-add" onClick={()=>addFriend(person.username,person.id)}><UserPlus size={14}/>{t.add}</button>}/>)}</div>}
          {searched && query.trim().length>=2 && results.length===0 && !busy && <p className="friends-empty-search">{t.emptySearch}</p>}
        </section>
        <div className="friends-columns">
          <section className="friends-section"><div className="friends-section-head"><h2>{t.friends}</h2><span>{friends.length}</span></div>
            {loading ? <p className="friends-muted">{t.loading}</p> : friends.length===0 ? <p className="friends-muted">{t.emptyFriends}</p> : <div className="friends-list">{friends.map(person=><PersonRow key={person.id} person={person} locale={locale}/>)}</div>}
          </section>
          <section className="friends-section"><div className="friends-section-head"><h2>{t.requests}</h2><span>{requests.length}</span></div>
            {loading ? <p className="friends-muted">{t.loading}</p> : requests.length===0 ? <p className="friends-muted">{t.emptyRequests}</p> : <div className="friends-list">{requests.map(request=><PersonRow key={request.id} person={request.sender} locale={locale} action={<div className="friends-response"><button disabled={busy} onClick={()=>respond(request.id,"accept")} aria-label={t.accept}><Check size={15}/></button><button disabled={busy} onClick={()=>respond(request.id,"decline")} aria-label={t.decline}><X size={15}/></button></div>}/>)}</div>}
          </section>
        </div>
      </div>
    </main>
  );
}

function PersonRow({ person, locale, action }: { person: Person; locale: Locale; action?: ReactNode }) {
  const online = person.status === "ONLINE";
  return <article className="friends-person">
    <div className="friends-avatar">{person.avatarUrl ? <img src={person.avatarUrl} alt=""/> : person.displayName.slice(0,1).toUpperCase()}<i className={online ? "is-online" : ""}/></div>
    <div className="friends-person-info"><b>{person.displayName}</b><span>@{person.username} · {locale==="fa" ? "سطح" : "Level"} {person.level ?? 1}</span></div>
    {action}
  </article>;
}
