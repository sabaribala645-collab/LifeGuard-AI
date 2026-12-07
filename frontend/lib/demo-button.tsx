"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CirclePlay } from "lucide-react";
import { usePublicLanguage, saveNewWorkspaceLanguage } from "./public-language";
import { api } from "./api";
export function DemoButton() {
  const router = useRouter();
  const { t, language } = usePublicLanguage();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="lg-demo">
      <button
        className="lg-btn lg-outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await api("/auth/demo", { method: "POST" });
            if (language !== "en") await saveNewWorkspaceLanguage(language);
            router.push("/workspace");
          } catch (e) {
            setError((e as Error).message);
            setBusy(false);
          }
        }}
      >
        <CirclePlay size={17} />
        {t(busy ? "Opening…" : "Explore demo")}
      </button>
      {error && <small role="alert">{t(error)}</small>}
    </div>
  );
}
