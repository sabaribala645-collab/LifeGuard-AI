"use client";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { api } from "./api";
import {
  usePublicLanguage,
  LanguageButton,
} from "./public-language";
import { Brand } from "./brand";
type Mode = "login" | "register" | "forgot" | "reset" | "verify" | "resend";
const titles: Record<Mode, string> = {
  login: "Welcome back.",
  register: "Create your workspace.",
  forgot: "Recover your account.",
  reset: "Set a new password.",
  verify: "Verify your email.",
  resend: "Request a new code.",
};
const labels: Record<Mode, string> = {
  login: "Log in",
  register: "Create account",
  forgot: "Send reset code",
  reset: "Save password",
  verify: "Verify email",
  resend: "Send verification code",
};
export function AuthScreen({ initial, initialNote = "" }: { initial: Mode; initialNote?: string }) {
  const router = useRouter();
  const { t, language } = usePublicLanguage();
  const [mode, setMode] = useState(initial),
    [error, setError] = useState(""),
    [note, setNote] = useState(initialNote),
    [busy, setBusy] = useState(false),
    [visible, setVisible] = useState(false);
  function change(next: Mode) {
    setMode(next);
    setError("");
    setNote("");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNote("");
    setError("");
    const values = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const result = await api<{
        verification_required?: boolean;
        message?: string;
        onboarding_complete?: boolean;
      }>("/auth/" + mode, { method: "POST", body: JSON.stringify(values) });
      if (result.verification_required) {
        setMode("verify");
        setNote("Enter the code sent to your email.");
      } else if (mode === "register") {
        router.replace("/login?registered=1");
        return;
      } else if (mode === "verify") {
        router.replace("/login?verified=1");
        return;
      } else if (mode === "login") {
        router.replace(result.onboarding_complete ? "/workspace" : "/onboarding");
        return;
      } else {
        setNote(result.message || "Saved.");
        setMode(
          mode === "forgot" ? "reset" : mode === "resend" ? "verify" : "login",
        );
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const account = mode === "login" || mode === "register",
    password = account || mode === "reset";
  return (
    <main className="lg-auth" lang={language}>
      <section className="lg-auth-main">
        <div className="lg-public-mast">
          <Brand />
          <LanguageButton />
        </div>
        <div className="lg-auth-form">
          <Link href="/" className="lg-back">
            <ArrowLeft size={15} /> {t("Back to home")}{" "}
          </Link>
          <h1>{t(titles[mode])}</h1>
          <p>
            {t(
              mode === "login"
                ? "Open your personal life administration workspace."
                : mode === "register"
                  ? "Keep your important dates and responsibilities together."
                  : mode === "reset" || mode === "verify"
                    ? "Use the one-time code from your email."
                    : "Enter the email address associated with your account.",
            )}
          </p>
          <form onSubmit={submit} key={mode}>
            {mode === "register" && (
              <label>
                {t("Your name")}{" "}
                <input
                  name="name"
                  required
                  autoComplete="name"
                  maxLength={100}
                />
              </label>
            )}
            {["login", "register", "forgot", "resend"].includes(mode) && (
              <label>
                {t("Email address")}{" "}
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </label>
            )}
            {(mode === "reset" || mode === "verify") && (
              <label>
                {t("One-time code")}{" "}
                <input
                  name="token"
                  autoComplete="one-time-code"
                  required
                  maxLength={128}
                />
              </label>
            )}
            {password && (
              <label>
                {t("Password")}{" "}
                <div className="lg-password">
                  <input
                    type={visible ? "text" : "password"}
                    name="password"
                    aria-label={t("Password")}
                    minLength={mode === "login" ? 1 : 12}
                    maxLength={256}
                    required
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                  />
                  <button
                    type="button"
                    aria-label={t(visible ? "Hide password" : "Show password")}
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {mode !== "login" && (
                  <small>{t("Use at least 12 characters.")}</small>
                )}
              </label>
            )}
            {error && (
              <p role="alert" className="lg-error">
                {t(error)}
              </p>
            )}
            {note && <p role="status">{t(note)}</p>}
            <button className="lg-btn lg-primary" disabled={busy}>
              {t(busy ? "Working…" : labels[mode])} <ArrowRight size={16} />
            </button>
          </form>
          {mode === "login" && (
            <button
              type="button"
              className="lg-text-btn"
              onClick={() => change("forgot")}
            >
              {t("Forgot your password?")}{" "}
            </button>
          )}
          {mode === "forgot" && (
            <button className="lg-text-btn" onClick={() => change("reset")}>
              {t("I have a reset code")}{" "}
            </button>
          )}
          {mode === "verify" && (
            <button className="lg-text-btn" onClick={() => change("resend")}>
              {t("Send another code")}{" "}
            </button>
          )}
          <div className="lg-switch">
            {mode === "login" ? (
              <>
                {t("New to LifeGuard?")}{" "}
                <Link href="/register">{t("Create an account")}</Link>
              </>
            ) : mode === "register" ? (
              <>
                {t("Already have an account?")}{" "}
                <Link href="/login">{t("Log in")}</Link>
              </>
            ) : (
              <button onClick={() => change("login")}>
                {t("Return to login")}
              </button>
            )}
          </div>
        </div>
      </section>
      <aside className="lg-auth-image">
        <Image src="/planner.webp" alt="" fill sizes="50vw" />
        <div>
          <ShieldCheck size={30} />
          <h2>
            {t("One Platform.")} <br />
            {t("Every Responsibility.")}{" "}
          </h2>
        </div>
      </aside>
    </main>
  );
}
