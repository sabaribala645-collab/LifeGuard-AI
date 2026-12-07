"use client";
import { useTranslate } from "./workspace-language";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Archive,
  Check,
  ChevronDown,
  FileClock,
  ListChecks,
  Paperclip,
  Pencil,
  Plus,
  Repeat2,
} from "lucide-react";
import { Assignee, ChecklistSelect, DocumentPicker } from "./Relations";
import { api } from "@/lib/api";
import { Dialog, Empty, ErrorNote, KindIcon, StateTag } from "./workspace-ui";
import {
  asMessage,
  dateLabel,
  due,
  fmt,
  isOpen,
  kindInfo,
  kindOf,
  money,
  type Asset,
  type Kind,
  type Member,
  type Obligation,
  type Trip,
} from "./workspace-model";

export type Draft = Partial<Obligation>;
type EditProps = {
  initial: Draft;
  assets: Asset[];
  records: Obligation[];
  activities: Trip[];
  member: Member;
  close: () => void;
  done: (message: string) => void;
};
function checks(v: unknown[]): { title: string; done: boolean }[] {
  return (v || []).map((x) =>
    typeof x === "string"
      ? { title: x, done: false }
      : (x as { title: string; done: boolean }),
  );
}
export function RecordEditor({
  initial,
  assets,
  records,
  activities,
  member,
  close,
  done,
}: EditProps) {
  const tx = useTranslate();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [kind, setKind] = useState<Kind>(initial.kind || "custom");
  const [assetId, setAssetId] = useState(initial.asset_id || "");
  const [visibility, setVisibility] = useState(initial.visibility || "private");
  const [prep, setPrep] = useState(initial.preparation_date || ""),
    [planner, setPlanner] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const str = (k: string) => String(f.get(k) || "").trim();
    const existingChecks = checks(initial.checklist || []);
    const reminders = str("reminder_days")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number);
    if (reminders.some((n) => !Number.isInteger(n) || n < 0 || n > 365)) {
      setError("Enter reminder offsets from 0 to 365 days.");
      return;
    }
    const links: Record<string, unknown> = {
      dependency_ids: f.getAll("dependency_ids"),
      activity_id: str("activity_id") || null,
    };
    if (f.has("document_links_loaded"))
      links.document_ids = f.getAll("document_ids");
    if (f.has("assignee_id")) links.assignee_id = str("assignee_id") || null;
    else if (visibility === "private") links.assignee_id = null;
    const payload = {
      ...links,
      status: str("status"),
      risk: str("risk"),
      start_date: str("start_date") || null,
      income_confirmed: kind === "income" && f.has("income_confirmed"),
      title: str("title"),
      kind,
      category: str("category") || "General",
      description: str("description"),
      due_date: str("due_date") || null,
      expiry_date: str("expiry_date") || null,
      preparation_date: str("preparation_date") || null,
      priority: str("priority"),
      amount: str("amount") || null,
      recurrence: str("recurrence"),
      asset_id: assetId || null,
      visibility: kind === "health" ? "private" : visibility,
      reminder_days: reminders,
      checklist: str("checklist")
        .split("\n")
        .filter(Boolean)
        .map((title) => ({
          title,
          done: existingChecks.find((c) => c.title === title)?.done || false,
        })),
    };
    if (!payload.title) {
      setError("Enter a title for this responsibility.");
      return;
    }
    setBusy(true);
    try {
      await api("/obligations" + (initial.id ? "/" + initial.id : ""), {
        method: initial.id ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      done(initial.id ? "Responsibility updated" : "Responsibility added");
    } catch (err) {
      setError(asMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={initial.id ? "Edit responsibility" : "New responsibility"}
      onClose={close}
    >
      <form onSubmit={submit} className="lg-form">
        <label>
          {tx("Title")}
          <input
            name="title"
            autoFocus
            required
            maxLength={160}
            placeholder="e.g. Renew bike insurance"
            defaultValue={initial.title}
          />
        </label>
        <div className="lg-form-grid">
          <label>
            {tx("Type")}
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as Kind)}
            >
              {Object.entries(kindInfo).map(([k, v]) => (
                <option key={k} value={k}>
                  {tx(v.label)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tx("Category")}
            <input
              name="category"
              defaultValue={initial.category}
              placeholder="e.g. Vehicle insurance"
            />
          </label>
          <label>
            {tx("Due date")}
            <input
              type="date"
              name="due_date"
              defaultValue={initial.due_date || ""}
            />
          </label>
          <label>
            {tx("Expiry date")}
            <input
              type="date"
              name="expiry_date"
              defaultValue={initial.expiry_date || ""}
            />
          </label>
          <label>
            {tx("Amount (INR)")}
            <input
              type="number"
              step=".01"
              min="0"
              name="amount"
              defaultValue={initial.amount ?? ""}
            />
          </label>
          <label>
            {tx("Priority")}
            <select name="priority" defaultValue={initial.priority || "normal"}>
              {["low", "normal", "high", "urgent"].map((p) => (
                <option key={p} value={p}>
                  {tx(fmt(p))}
                </option>
              ))}
            </select>
          </label>
        </div>
        {kind === "income" && (
          <label className="lg-inline-checkbox">
            <input
              type="checkbox"
              name="income_confirmed"
              defaultChecked={initial.income_confirmed}
            />
            {tx("This income is confirmed")}
          </label>
        )}
        <details
          className="lg-details"
          open={Boolean(initial.id || initial.asset_id)}
        >
          <summary>
            {tx("Planning and relationships")} <ChevronDown size={16} />
          </summary>
          <div className="lg-form-grid">
            <label>
              {tx("Start date")}
              <input
                name="start_date"
                type="date"
                defaultValue={initial.start_date || ""}
              />
            </label>
            <label>
              {tx("Status")}
              <select name="status" defaultValue={initial.status || "active"}>
                {[
                  "active",
                  "in_progress",
                  ...(!initial.id ||
                  ["draft", "pending_confirmation"].includes(
                    initial.status || "",
                  )
                    ? ["draft", "pending_confirmation"]
                    : []),
                ].map((v) => (
                  <option value={v} key={v}>
                    {tx(fmt(v))}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tx("Risk")}
              <select name="risk" defaultValue={initial.risk || "normal"}>
                {["low", "normal", "high"].map((v) => (
                  <option value={v} key={v}>
                    {tx(fmt(v))}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tx("Prepare from")}
              <input
                name="preparation_date"
                type="date"
                value={prep}
                onChange={(e) => setPrep(e.target.value)}
              />
            </label>
            <label>
              {tx("Repeat")}
              <select
                name="recurrence"
                defaultValue={initial.recurrence || "none"}
              >
                {["none", "weekly", "monthly", "annual"].map((r) => (
                  <option key={r} value={r}>
                    {tx(fmt(r))}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tx("Linked asset")}
              <select
                name="asset_id"
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
              >
                <option value="">{tx("No linked asset")}</option>
                {assets.map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tx("Visibility")}
              <select
                disabled={kind === "health"}
                value={kind === "health" ? "private" : visibility}
                onChange={(e) => setVisibility(e.target.value)}
              >
                <option value="private">{tx("Private")}</option>
                {member.workspaces.find((w) => w.id === member.workspace_id)
                  ?.kind === "family" && (
                  <option value="shared">{tx("Family workspace")}</option>
                )}
              </select>
            </label>
          </div>
          <div className="lg-form-grid">
            <label>
              {tx("Related activity")}
              <select
                name="activity_id"
                defaultValue={initial.activity_id || ""}
              >
                <option value="">{tx("No linked activity")}</option>
                {activities.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            {visibility === "shared" && (
              <Assignee selected={initial.assignee_id} />
            )}
          </div>
          <button
            className="lg-text-button"
            type="button"
            onClick={() => setPlanner((s) => !s)}
          >
            {tx("Calculate preparation date")}
          </button>
          {planner && (
            <ReversePlan
              apply={(v) => {
                setPrep(v);
                setPlanner(false);
              }}
              deadline={initial.due_date || initial.expiry_date || ""}
            />
          )}
          {visibility === "private" && (
            <DocumentPicker selected={initial.document_ids} />
          )}
          <ChecklistSelect
            name="dependency_ids"
            options={records.filter((o) => o.id !== initial.id)}
            selected={initial.dependency_ids || []}
            label={tx("Prerequisite responsibilities")}
          />
          <label>
            {tx("Reminder days before deadline")}
            <input
              name="reminder_days"
              defaultValue={(initial.reminder_days || [7, 1, 0]).join(", ")}
              placeholder="7, 1, 0"
            />
          </label>
          <label>
            {tx("Preparation checklist")}
            <textarea
              name="checklist"
              rows={3}
              placeholder={tx("One item per line")}
              defaultValue={checks(initial.checklist || [])
                .map((c) => c.title)
                .join("\n")}
            />
          </label>
          <label>
            {tx("Notes")}
            <textarea
              name="description"
              rows={3}
              defaultValue={initial.description}
            />
          </label>
        </details>
        {error && <ErrorNote>{error}</ErrorNote>}
        <footer>
          <button className="lg-btn secondary" type="button" onClick={close}>
            {tx("Cancel")}
          </button>
          <button className="lg-btn primary" disabled={busy}>
            {tx(
              busy
                ? "Saving…"
                : initial.id
                  ? "Save changes"
                  : "Add responsibility",
            )}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
type DetailProps = {
  item: Obligation;
  assets: Asset[];
  member: Member;
  close: () => void;
  edit: (o: Obligation) => void;
  done: (s: string) => void;
};
export function RecordDetail({
  item,
  assets,
  member,
  close,
  edit,
  done,
}: DetailProps) {
  const tx = useTranslate();
  const [mode, setMode] = useState(""),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [history, setHistory] = useState<Record<string, unknown>[] | null>(null);
  const can =
    member.role !== "viewer" &&
    (item.owner_id === member.id ||
      item.assignee_id === member.id ||
      ["owner", "administrator", "admin"].includes(member.role));
  const receipt = useRef<{ amount: string; key: string } | null>(null);
  const confirmed =
    isOpen(item) && !["draft", "pending_confirmation"].includes(item.status);
  useEffect(() => {
    let live = true;
    api("/obligations/" + item.id + "/history")
      .then((r) => {
        if (live) setHistory(r as Record<string, unknown>[]);
      })
      .catch((e) => {
        if (live) setErr(asMessage(e));
      });
    return () => {
      live = false;
    };
  }, [item.id]);
  async function update(
    path: string,
    method: string,
    body: Record<string, unknown>,
    message: string,
  ) {
    const headers: Record<string, string> = {};
    if (path === "/receive") {
      const amount = String(body.amount);
      if (!receipt.current || receipt.current.amount !== amount)
        receipt.current = { amount, key: crypto.randomUUID() };
      headers["Idempotency-Key"] = receipt.current.key;
    }
    setBusy(true);
    setErr("");
    try {
      await api("/obligations/" + item.id + path, {
        method,
        headers,
        body: JSON.stringify(body),
      });
      done(message);
    } catch (e) {
      setErr(asMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {};
    for (const [k, v] of data.entries()) if (v !== "") body[k] = v;
    void update(
      "/" + mode,
      "POST",
      body,
      mode === "renew"
        ? "Renewal recorded"
        : mode === "receive"
          ? "Recovery recorded"
          : mode === "archive"
            ? "Responsibility archived"
            : "Completion recorded",
    );
  }
  return (
    <Dialog title={tx("Responsibility details")} onClose={close}>
      <div className="lg-detail">
        <div className="lg-detail-title">
          <KindIcon kind={item.kind} />
          <div>
            <small>{item.category || kindOf(item.kind).label}</small>
            <h3>{item.title}</h3>
          </div>
          <StateTag item={item} />
        </div>
        {item.description && <p>{item.description}</p>}
        <dl className="lg-facts">
          {[
            ["Due date", dateLabel(item.due_date)],
            ["Expiry", dateLabel(item.expiry_date)],
            ["Prepare from", dateLabel(item.preparation_date)],
            ["Amount", item.amount == null ? "—" : money(item.amount)],
            ...(item.kind === "recovery"
              ? [["Amount received", money(item.confirmed_amount)]]
              : []),
            ["Frequency", fmt(item.recurrence)],
            ["Priority", fmt(item.priority)],
            ["Asset", assets.find((a) => a.id === item.asset_id)?.name || "—"],
            ["Visibility", fmt(item.visibility)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {checks(item.checklist).length > 0 && (
          <section>
            <h4>
              <ListChecks size={16} /> {tx("Checklist")}
            </h4>
            {checks(item.checklist).map((c, i) => (
              <label className="lg-check" key={i}>
                <input
                  type="checkbox"
                  checked={c.done}
                  disabled={!can || busy || !isOpen(item)}
                  onChange={() =>
                    void update(
                      "",
                      "PATCH",
                      {
                        checklist: checks(item.checklist).map((v, j) =>
                          i === j ? { ...v, done: !v.done } : v,
                        ),
                      },
                      "Checklist updated",
                    )
                  }
                />
                {c.title}
              </label>
            ))}
          </section>
        )}
        {can && isOpen(item) && (
          <div className="lg-action-wrap">
            <button className="lg-btn secondary" onClick={() => edit(item)}>
              <Pencil size={15} />
              {tx("Edit")}
            </button>
            {confirmed && item.kind !== "recovery" && (
              <button
                className="lg-btn primary"
                onClick={() => setMode("complete")}
              >
                <Check size={16} />
                {tx("Complete")}
              </button>
            )}
            {confirmed &&
              ["expiry", "warranty", "subscription"].includes(item.kind) && (
                <button
                  className="lg-btn secondary"
                  onClick={() => setMode("renew")}
                >
                  <Repeat2 size={16} />
                  {tx("Renew")}
                </button>
              )}
            {confirmed && item.kind === "recovery" && (
              <button
                className="lg-btn secondary"
                onClick={() => setMode("receive")}
              >
                <Plus size={15} />
                {tx("Record receipt")}
              </button>
            )}
            {isOpen(item) && (
              <button
                className="lg-btn secondary"
                onClick={() => setMode("archive")}
              >
                <Archive size={15} />
                {item.kind === "subscription" ? "Cancel tracking" : "Archive"}
              </button>
            )}
          </div>
        )}
        {mode && (
          <form className="lg-form lg-inset" onSubmit={submit}>
            <h4>
              {mode === "archive" && item.kind === "subscription"
                ? "Confirm cancellation tracking"
                : mode === "archive"
                  ? "Archive this responsibility?"
                  : mode === "renew"
                    ? "Confirm renewal"
                    : mode === "complete"
                      ? "Confirm completion"
                      : "Confirm money received"}
            </h4>
            {mode === "renew" && (
              <label>
                {tx("New expiry date")}
                <input
                  name="expiry_date"
                  type="date"
                  required
                  min={due(item) || undefined}
                />
              </label>
            )}
            {(mode === "receive" ||
              mode === "renew" ||
              mode === "complete") && (
              <label>
                {mode === "receive" ? "Amount received" : "Confirmed amount"}{" "}
                (INR)
                <input
                  name={mode === "complete" ? "confirmed_amount" : "amount"}
                  type="number"
                  min={mode === "receive" ? ".01" : "0"}
                  step=".01"
                  required={mode === "receive"}
                />
              </label>
            )}
            {mode === "complete" && (
              <label>
                {tx("Evidence or note")}
                <input name="evidence" placeholder="Optional reference" />
              </label>
            )}
            <div className="lg-action-wrap">
              <button className="lg-btn primary" disabled={busy}>
                {tx(busy ? "Saving…" : "Confirm")}
              </button>
              <button
                type="button"
                className="lg-btn secondary"
                onClick={() => setMode("")}
              >
                {tx("Cancel")}
              </button>
            </div>
          </form>
        )}
        {err && <ErrorNote>{err}</ErrorNote>}
        <details className="lg-details">
          <summary>
            <FileClock size={16} /> {tx("History")}
          </summary>
          {history === null ? (
            "Loading…"
          ) : history.length ? (
            history.map((h, i) => (
              <p key={i}>
                <Paperclip size={13} />{" "}
                {tx(
                  fmt(String(h.action || h.status || h.to_status || "Update")),
                )}{" "}
                · {String(h.detail || "")}{" "}
                <small>{dateLabel(String(h.created_at || h.at || ""))}</small>
              </p>
            ))
          ) : (
            <Empty title="No history recorded" />
          )}
        </details>
      </div>
    </Dialog>
  );
}

function ReversePlan({
  deadline,
  apply,
}: {
  deadline: string;
  apply: (v: string) => void;
}) {
  const tx = useTranslate();
  const [last, setLast] = useState(deadline),
    [days, setDays] = useState([0, 0, 0, 0]),
    [error, setError] = useState("");
  const keys = [
    "preparation_days",
    "processing_days",
    "dependency_days",
    "buffer_days",
  ];
  async function calculate() {
    try {
      const r = await api<{ start_date: string }>("/planning/reverse", {
        method: "POST",
        body: JSON.stringify({
          deadline: last,
          ...Object.fromEntries(keys.map((v, i) => [v, days[i]])),
        }),
      });
      apply(r.start_date);
    } catch (e) {
      setError(asMessage(e));
    }
  }
  return (
    <div className="lg-inset">
      <label>
        {tx("Final deadline")}
        <input
          type="date"
          value={last}
          onChange={(e) => setLast(e.target.value)}
        />
      </label>
      <div className="lg-form-grid">
        {keys.map((k, i) => (
          <label key={k}>
            {tx(fmt(k))}
            <input
              type="number"
              min={0}
              max={3650}
              value={days[i]}
              onChange={(e) =>
                setDays((d) =>
                  d.map((n, j) => (j === i ? Number(e.target.value) : n)),
                )
              }
            />
          </label>
        ))}
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button
        className="lg-text-button"
        type="button"
        onClick={calculate}
        disabled={!last}
      >
        {tx("Apply calculated date")}
      </button>
    </div>
  );
}
