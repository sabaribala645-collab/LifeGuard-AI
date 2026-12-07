"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { FormEvent, ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  LoaderCircle,
  RotateCw,
} from "lucide-react";
import { api } from "@/lib/api";

export type Workspace = {
  id: string;
  name: string;
  role: string;
  kind: string;
};
export type Me = {
  id: string;
  name: string;
  email: string;
  workspace_id: string;
  role: string;
  workspaces: Workspace[];
};
export type Member = { id: string; name: string; email: string; role: string };
export const Language = createContext("en");
export function useT() {
  const tamil = useContext(Language) === "ta";
  return (english: string, translation: string) =>
    tamil ? translation : english;
}
export function json(method: string, value?: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: value === undefined ? undefined : JSON.stringify(value),
  };
}
export function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
export function useData<T>(path: string | null) {
  const [state, setState] = useState<{
    path: string;
    revision: number;
    data?: T;
    error?: string;
  }>();
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    if (!path) return;
    let live = true;
    api<T>(path)
      .then((data) => {
        if (live) setState({ path, revision, data });
      })
      .catch((error) => {
        if (live) setState({ path, revision, error: message(error) });
      });
    return () => {
      live = false;
    };
  }, [path, revision]);
  const current = state?.path === path ? state : undefined;
  const loading = !!path && current?.revision !== revision;
  return {
    data: current?.data,
    error: loading ? undefined : current?.error,
    loading,
    reload,
  };
}
type NoticeState = { text: string; error: boolean };
export function useAction() {
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<void>, success?: string) {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      if (success) setNotice({ text: success, error: false });
    } catch (error) {
      setNotice({ text: message(error), error: true });
    } finally {
      setBusy(false);
    }
  }
  return {
    busy,
    run,
    notice: notice && (
      <div
        className={"sf-notice " + (notice.error ? "has-error" : "")}
        role={notice.error ? "alert" : "status"}
      >
        {notice.error ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
        <span>{notice.text}</span>
      </div>
    ),
  };
}
export function formValues(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return new FormData(e.currentTarget);
}
export function val(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}
export function PageTitle({
  title,
  desc,
  action,
}: {
  title: string;
  desc: string;
  action?: ReactNode;
}) {
  return (
    <header className="sf-header">
      <div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action}
    </header>
  );
}
export function Panel({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="sf-panel">
      <h2>
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}
export function DataState({
  loading,
  error,
  reload,
}: {
  loading: boolean;
  error?: string;
  reload: () => void;
}) {
  const t = useT();
  if (loading)
    return (
      <div role="status" className="sf-skeleton">
        <LoaderCircle size={16} />
        {t("Loading…", "ஏற்றப்படுகிறது…")}
      </div>
    );
  if (error)
    return (
      <div className="sf-notice has-error" role="alert">
        <AlertCircle size={18} />
        <span>{error}</span>
        <button type="button" className="sf-textbtn" onClick={reload}>
          <RotateCw size={14} />
          {t("Retry", "மீண்டும் முயல்க")}
        </button>
      </div>
    );
  return null;
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="sf-empty">
      <FolderOpen size={25} />
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}
export function ShareControls({
  members,
  ids,
  meId,
  onSave,
  busy,
}: {
  members: Member[];
  ids: string[];
  meId: string;
  onSave: (selected: string[]) => void;
  busy: boolean;
}) {
  const t = useT();
  const options = members.filter((m) => m.id !== meId);
  return (
    <form
      className="sf-form"
      onSubmit={(e) => {
        const f = formValues(e);
        onSave(f.getAll("share").map(String));
      }}
    >
      <fieldset>
        <legend>{t("People with access", "அணுகக்கூடியவர்கள்")}</legend>
        {options.length ? (
          options.map((member) => (
            <label key={member.id} className="sf-check">
              <input
                name="share"
                type="checkbox"
                value={member.id}
                defaultChecked={ids.includes(member.id)}
              />
              <span>{member.name || member.email}</span>
            </label>
          ))
        ) : (
          <p>
            {t(
              "No other workspace members.",
              "பணியிடத்தில் வேறு உறுப்பினர்கள் இல்லை.",
            )}
          </p>
        )}
      </fieldset>
      {options.length > 0 && (
        <button className="sf-btn" disabled={busy}>
          {t("Save access", "அணுகலைச் சேமி")}
        </button>
      )}
    </form>
  );
}
