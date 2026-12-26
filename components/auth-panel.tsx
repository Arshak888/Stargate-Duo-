"use client";

import { FormEvent, useEffect, useState } from "react";
import { LoaderCircle, LogOut, X } from "lucide-react";

type Language = "en" | "fa";
type User = {
  id: string;
  username: string;
  email: string;
  displayName: string;
  locale: Language;
  level?: number;
};

const words = {
  en: {
    signIn: "Welcome back", signUp: "Create your account", intro: "Your people are waiting.",
    username: "Username", email: "Email address", identifier: "Username or email", password: "Password",
    displayName: "Display name", login: "Sign in", register: "Create account",
    switchIn: "Already have an account? Sign in", switchUp: "New to Stargate Duo? Create an account",
    close: "Close", loading: "Please wait…", invalid: "Check your details and try again.",
    exists: "That username or email is already in use.", rate: "Too many attempts. Try again later.",
    logout: "Sign out", signed: "Signed in as", minPassword: "At least 10 characters",
    account: "Your account", network: "Could not reach the server. Try again."
  },
  fa: {
    signIn: "خوش برگشتی", signUp: "ساخت حساب کاربری", intro: "دوست‌هات منتظرت هستن.",
    username: "نام کاربری", email: "نام کاربری یا ایمیل", password: "رمز عبور",
    displayName: "نام نمایشی", login: "ورود", register: "ساخت حساب",
    switchIn: "قبلاً حساب داری؟ وارد شو", switchUp: "تازه اومدی؟ حساب بساز",
    close: "بستن", loading: "لطفاً صبر کن…", invalid: "اطلاعات واردشده را بررسی کن.",
    exists: "این نام کاربری یا ایمیل قبلاً استفاده شده است.", rate: "تعداد تلاش‌ها زیاد است. بعداً دوباره امتحان کن.",
    logout: "خروج از حساب", signed: "واردشده با حساب", minPassword: "حداقل ۱۰ نویسه",
    account: "حساب کاربری", network: "ارتباط با سرور برقرار نشد. دوباره تلاش کن."
  }
};

export function AuthPanel({ language, onClose, onAuthenticated }: {
  language: Language;
  onClose: () => void;
  onAuthenticated: (user: User | null) => void;
}) {
  const t = words[language];
  const rtl = language === "fa";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(r => r.json())
      .then(data => { if (alive && data.user) setUser(data.user as User); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "login"
          ? { identifier: email, password }
          : { username, email, password, displayName: displayName || username, locale: language })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error === "ACCOUNT_ALREADY_EXISTS" ? t.exists
          : data.error === "RATE_LIMITED" ? t.rate : t.invalid);
        return;
      }
      setUser(data.user as User);
      onAuthenticated(data.user as User);
    } catch {
      setError(t.network);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      onAuthenticated(null);
    } catch {
      setError(t.network);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-backdrop" role="presentation" onMouseDown={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title" dir={rtl ? "rtl" : "ltr"}>
        <button className="auth-close" onClick={onClose} aria-label={t.close}><X size={18}/></button>
        <div className="auth-emblem">✦</div>
        {user ? (
          <div className="auth-account">
            <span className="auth-kicker">{t.account}</span>
            <h2 id="auth-title">{user.displayName}</h2>
            <p>{t.signed} <b>@{user.username}</b></p>
            <button className="auth-submit" onClick={signOut} disabled={busy}>
              {busy ? <LoaderCircle className="auth-spin" size={17}/> : <LogOut size={17}/>} {t.logout}
            </button>
          </div>
        ) : (
          <>
            <span className="auth-kicker">STARGATE DUO</span>
            <h2 id="auth-title">{mode === "login" ? t.signIn : t.signUp}</h2>
            <p className="auth-intro">{t.intro}</p>
            <form onSubmit={submit} className="auth-form">
              {mode === "register" && <>
                <label>{t.username}<input autoComplete="username" required minLength={3} maxLength={24} value={username} onChange={e=>setUsername(e.target.value)} pattern="[A-Za-z0-9_]+" /></label>
                <label>{t.displayName}<input autoComplete="nickname" maxLength={40} value={displayName} onChange={e=>setDisplayName(e.target.value)} /></label>
              </>}
              <label>{mode === "login" ? t.identifier : t.email}<input type={mode === "login" ? "text" : "email"} autoComplete={mode === "login" ? "username" : "email"} required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} /></label>
              <label>{t.password}<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "login" ? 1 : 10} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode === "register" ? t.minPassword : ""} /></label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={busy}>
                {busy && <LoaderCircle className="auth-spin" size={17}/>}
                {busy ? t.loading : mode === "login" ? t.login : t.register}
              </button>
            </form>
            <button className="auth-switch" onClick={() => {setMode(mode === "login" ? "register" : "login");setError("");}}>
              {mode === "login" ? t.switchUp : t.switchIn}
            </button>
          </>
        )}
      </section>
    </div>
  );
}
