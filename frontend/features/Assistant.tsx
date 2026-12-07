"use client";
import { useContext, useState } from "react";
import {
  ArrowUpRight,
  CornerDownLeft,
  Sparkles,
  FileText,
  Compass,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  Language,
  useT,
  PageTitle,
  json,
  useAction,
  val,
  formValues,
} from "./shared";

type Answer = {
  answer: string;
  sources: { id: string; title: string; kind: string }[];
  assumptions: string[];
  provider: string;
};
export default function Assistant() {
  const [answer, setAnswer] = useState<(Answer & { question: string }) | null>(
    null,
  );
  const [prompt, setPrompt] = useState("");
  const [provider, setProvider] = useState(false);
  const { busy, run, notice } = useAction();
  const t = useT();
  const locale = useContext(Language);
  const prompts = [
    [
      t("What should I take care of today?", "இன்று என்ன செய்ய வேண்டும்?"),
      "What should I take care of today?",
    ],
    [
      t(
        "Which documents expire this month?",
        "இந்த மாதம் காலாவதியாகும் ஆவணங்கள் எவை?",
      ),
      "Which documents expire this month?",
    ],
    [
      t("Is my bike ready for my trip?", "எனது பயணத்திற்கு பைக் தயாரா?"),
      "Is my bike ready for my trip?",
    ],
    [
      t("How much money do I need next month?", "அடுத்த மாதம் எவ்வளவு பணம் தேவை?"),
      "How much money do I need next month?",
    ],
    [
      t("Which refunds are overdue?", "தாமதமான பணத்திருப்பங்கள் எவை?"),
      "Which refunds are overdue?",
    ],
    [
      t(
        "Which subscriptions renew soon?",
        "விரைவில் புதுப்பிக்கப்படும் சந்தாக்கள் எவை?",
      ),
      "Which subscriptions renew soon?",
    ],
  ];
  async function ask(question: string) {
    if (!question.trim()) return;
    await run(async () => {
      const result = await api<Answer>(
        "/assistant",
        json("POST", { question, locale, allow_provider: provider }),
      );
      setAnswer({ ...result, question });
      setPrompt("");
    });
  }
  return (
    <>
      <PageTitle
        title={t("Personal assistant", "தனிப்பட்ட உதவியாளர்")}
        desc={t(
          "Ask about deadlines, payments, and preparations in this workspace.",
          "இந்தப் பணியிடத்தின் காலக்கெடு, கட்டணம் மற்றும் தயாரிப்புகள் பற்றி கேளுங்கள்.",
        )}
      />
      <div className="sf-assist">
        <div className="sf-intro-icon">
          <Sparkles />
        </div>
        <h2>{t("What needs your attention?", "எதில் கவனம் செலுத்த வேண்டும்?")}</h2>
        <form
          className="sf-question"
          onSubmit={(e) => void ask(val(formValues(e), "question"))}
        >
          <label className="sf-sr" htmlFor="sf-question">
            {t("Question", "கேள்வி")}
          </label>
          <input
            id="sf-question"
            required
            name="question"
            maxLength={500}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t(
              "Ask about your workspace…",
              "உங்கள் பணியிடம் பற்றி கேளுங்கள்…",
            )}
          />
          <button disabled={busy} className="sf-primary">
            {busy ? t("Checking…", "சரிபார்க்கிறது…") : t("Ask", "கேள்")}
            <CornerDownLeft size={16} />
          </button>
        </form>
        <label className="sf-check">
          <input
            type="checkbox"
            checked={provider}
            onChange={(e) => setProvider(e.target.checked)}
          />
          {t(
            "Allow the configured AI provider to process this question and relevant record details.",
            "இந்தக் கேள்வியையும் தொடர்புடைய விவரங்களையும் கட்டமைக்கப்பட்ட AI வழங்குநருக்கு அனுப்ப அனுமதி.",
          )}
        </label>
      </div>
      {notice}
      {answer && (
        <section className="sf-panel sf-answer" aria-live="polite">
          <h2>
            <Sparkles size={20} />
            {answer.question}
          </h2>
          <p className="sf-pre">{answer.answer}</p>
          {answer.assumptions?.length > 0 && (
            <>
              <h3>
                {t(
                  "Assumptions and missing details",
                  "அனுமானங்களும் விடுபட்ட தகவல்களும்",
                )}
              </h3>
              <ul>
                {answer.assumptions.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </>
          )}
          {answer.sources?.length > 0 && (
            <>
              <h3>{t("Supporting records", "ஆதாரப் பதிவுகள்")}</h3>
              <ul className="sf-source">
                {answer.sources.map((s, i) => (
                  <li key={s.id + i}>
                    <FileText size={15} />
                    {s.title}
                    <small>{s.kind}</small>
                  </li>
                ))}
              </ul>
            </>
          )}
          <small>
            {t("Answer source", "பதில் மூலம்")} · {answer.provider}
          </small>
        </section>
      )}
      <section className="sf-panel">
        <h2>
          <Compass size={20} />
          {t("Questions to explore", "கேட்கக்கூடிய கேள்விகள்")}
        </h2>
        <div className="sf-prompts">
          {prompts.map(([label, q]) => (
            <button
              key={q}
              disabled={busy}
              onClick={() => {
                setPrompt(q);
                void ask(q);
              }}
            >
              {label}
              <ArrowUpRight size={16} />
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
