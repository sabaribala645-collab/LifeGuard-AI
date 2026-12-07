"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ArrowRight } from "lucide-react";
import {
  usePublicLanguage,
  LanguageButton,
  saveNewWorkspaceLanguage,
} from "@/lib/public-language";
import { Brand } from "@/lib/brand";
import { api, ApiError } from "@/lib/api";
const suggestions = [
  ["Documents", "Review driving licence expiry", "expiry"],
  ["Vehicles", "Schedule vehicle maintenance", "maintenance"],
  ["Insurance", "Review insurance renewal", "expiry"],
  ["Financial commitments", "Check monthly payment", "bill"],
  ["Subscriptions", "Review subscription renewal", "subscription"],
  ["Family responsibilities", "Review household responsibilities", "custom"],
  ["Upcoming travel", "Prepare travel documents", "preparation"],
];
export default function Onboarding() {
  const router = useRouter();
  const { t, language } = usePublicLanguage();
  const [selected, select] = useState<string[]>([]),
    [review, setReview] = useState(false),
    [dates, setDates] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [authorized, setAuthorized] = useState(false);
  useEffect(() => {
    let current = true;
    api<{ onboarding_complete: boolean }>("/me").then((me) => {
      if (!current) return;
      if (me.onboarding_complete) router.replace("/workspace");
      else setAuthorized(true);
    }).catch((err: unknown) => {
      if (!current) return;
      if (err instanceof ApiError && err.status === 401) router.replace("/login");
      else setError(err instanceof Error ? err.message : "Request failed. Please try again.");
    });
    return () => { current = false; };
  }, [router]);

  async function save(skip = false) {
    setBusy(true);
    setError("");
    try {
      const reminders = Object.fromEntries(
        Object.entries(dates).filter(
          ([topic, value]) => selected.includes(topic) && value,
        ),
      );
      await saveNewWorkspaceLanguage(language);
      await api("/onboarding", {
        method: "POST",
        body: JSON.stringify({
          topics: skip ? [] : selected,
          reminders: skip ? {} : reminders,
        }),
      });
      router.push("/workspace");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  if (!authorized) return (
    <main className="lg-onboard" lang={language}><p role={error ? "alert" : "status"}>
      {t(error || "Working…")}
    </p></main>
  );
  return (
    <main className="lg-onboard" lang={language}>
      <div className="lg-public-mast">
        <Brand />
        <LanguageButton />
      </div>
      <section>
        <div className="lg-kicker">{t("WORKSPACE SETUP")}</div>
        <h1>
          {t(review ? "Review your suggestions." : "What do you look after?")}
        </h1>
        <p>
          {t(
            review
              ? "Enter the date you want to act on each suggestion. Leave a date blank to skip it."
              : "Choose the responsibilities you want to organize. You can add others at any time.",
          )}
        </p>
        {error && !review && (
          <p className="lg-error" role="alert">
            {t(error)}
          </p>
        )}
        {review ? (
          <>
            <div>
              {suggestions
                .filter(([topic]) => selected.includes(topic))
                .map(([topic, title]) => (
                  <div className="lg-review" key={topic}>
                    <label>
                      {t(title)}
                      <input
                        type="date"
                        value={dates[topic] || ""}
                        onChange={(e) =>
                          setDates({ ...dates, [topic]: e.target.value })
                        }
                        disabled={busy}
                      />
                    </label>
                  </div>
                ))}
            </div>
            {error && (
              <p className="lg-error" role="alert">
                {t(error)}
              </p>
            )}
            <div className="lg-hero-buttons">
              <button
                className="lg-btn lg-primary"
                disabled={busy}
                onClick={() => save()}
              >
                {t("Confirm and continue")} <ArrowRight size={16} />
              </button>
              <button
                className="lg-text-btn"
                onClick={() => setReview(false)}
                disabled={busy}
              >
                {t("Back")}{" "}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="lg-choices">
              {suggestions.map(([topic]) => (
                <label key={topic}>
                  <input
                    type="checkbox"
                    checked={selected.includes(topic)}
                    onChange={(e) =>
                      select(
                        e.target.checked
                          ? [...selected, topic]
                          : selected.filter((t) => t !== topic),
                      )
                    }
                  />
                  {t(topic)}
                </label>
              ))}
            </div>
            <div className="lg-hero-buttons">
              <button
                className="lg-btn lg-primary"
                disabled={!selected.length}
                onClick={() => setReview(true)}
              >
                {t("Review suggestions")} <ArrowRight size={16} />
              </button>
              <button
                className="lg-text-btn"
                disabled={busy}
                onClick={() => save(true)}
              >
                {t("Skip for now")}{" "}
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
