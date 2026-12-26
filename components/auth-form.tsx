"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gamepad2, Globe2, LoaderCircle, Sparkles } from "lucide-react";

type Mode = "login" | "register";
type Locale = "en" | "fa";

const words = {
  en: {
    login: "Welcome back", register: "Create your account",
    loginSub: "Your people and your next game are waiting.",
    registerSub: "Join the community. Your next game starts here.",
    username: "Username", email: "Email address", password: "Password",
    displayName: "Display name", signIn: "Sign in", signUp: "Create account",
    switchLogin: "Already have an account? Sign in",
    switchRegister: "New here? Create an account",
    loading: "Please wait…", invalid: "Check your details and try again.",
    conflict: "That username or email is already in use.",
    credentials: "The username/email or password is incorrect.",
    failed: "Something went wrong. Please try again.",
    passwordHint: "At least 10 characters", back: "Back to home",
    lang: "فارسی"
  },
  fa: {
    login: "خوش برگشتی", register: "ساخت حساب کاربری",
    loginSub: "دوستات و بازی بعدیت منتظرت هستن.",
    registerSub: "به جمع ما بپیوند؛ بازی بعدی از اینجا شروع می‌شه.",
    username: "نام کاربری", email: "ایمیل", password: "رمز عبور",
    displayName: "نام نمایشی", signIn: "ورود به حساب", signUp: "ساخت حساب",
    switchLogin: "قبلاً حساب ساختی؟ وارد شو",
    switchRegister: "تازه اومدی؟ حساب بساز",
    loading: "لطفاً صبر کن…", invalid: "اطلاعات واردشده رو بررسی کن.",
    conflict: "این نام کاربری یا ایمیل قبلاً استفاده شده.",
    credentials: "نام کاربری یا رمز عبور اشتباهه.",
    failed: "مشکلی پیش اومد؛ دوباره تلاش کن.",
    passwordHint: "حداقل ۱۰ کاراکتر", back: "بازگشت به خانه",
    lang: "English"
  }
};

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("en");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = words[locale];
  const rtl = locale === "fa";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = mode === "login"
      ? { identifier: String(form.get("identifier") || ""), password: String(form.get("password") || "") }
      : {
          username: String(form.get("username") || ""),
          email: String(form.get("email") || ""),
          password: String(form.get("password") || ""),
          displayName: String(form.get("displayName") || "") || undefined,
          locale
        };
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (data.error === "ACCOUNT_ALREADY_EXISTS") setError(t.conflict);
        else if (data.error === "INVALID_CREDENTIALS") setError(t.credentials);
        else if (data.error === "INVALID_INPUT") setError(t.invalid);
        else if (data.error === "RATE_LIMITED") setError(locale === "fa" ? "تعداد تلاش‌ها زیاد بوده؛ کمی بعد دوباره امتحان کن." : "Too many attempts. Please try again later.");
        else setError(t.failed);
        return;
      }
      localStorage.setItem("stargate-locale", locale);
      router.push("/");
      router.refresh();
    } catch {
      setError(t.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`auth-page ${rtl ? "auth-rtl" : ""}`} dir={rtl ? "rtl" : "ltr"} lang={locale}>
      <div className="auth-top">
        <Link href="/" className="auth-brand"><span className="brand-mark"><Gamepad2 size={20} /></span> STARGATE DUO</Link>
        <button className="auth-language" onClick={() => setLocale(rtl ? "en" : "fa")}><Globe2 size={15} />{t.lang}</button>
      </div>
      <section className="auth-panel">
        <div className="auth-emblem"><Sparkles size={22} /></div>
        <div className="auth-kicker">YOUR SOCIAL PLAYGROUND</div>
        <h1>{mode === "login" ? t.login : t.register}</h1>
        <p className="auth-subtitle">{mode === "login" ? t.loginSub : t.registerSub}</p>
        <form className="auth-form" onSubmit={submit}>
          {mode === "register" && <>
            <label>{t.username}<input name="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" autoComplete="username" /></label>
            <label>{t.displayName}<input name="displayName" minLength={2} maxLength={40} autoComplete="nickname" /></label>
            <label>{t.email}<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
          </>}
          {mode === "login" && <label>{t.username} / {t.email}<input name="identifier" required minLength={3} maxLength={254} autoComplete="username" /></label>}
          <label>{t.password}<input name="password" type="password" required minLength={mode === "register" ? 10 : 1} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} />{mode === "register" && <small>{t.passwordHint}</small>}</label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy && <LoaderCircle size={16} className="spin" />}{busy ? t.loading : mode === "login" ? t.signIn : t.signUp}</button>
        </form>
        <Link className="auth-switch" href={mode === "login" ? "/register" : "/login"}>{mode === "login" ? t.switchRegister : t.switchLogin}</Link>
        <Link className="auth-back" href="/">{t.back}</Link>
      </section>
      <div className="auth-foot">© 2026 Stargate Duo · Play together</div>
    </main>
  );
}