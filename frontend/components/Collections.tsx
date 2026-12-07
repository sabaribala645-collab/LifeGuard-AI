"use client";
import {useTranslate} from "./workspace-language";
import dynamic from "next/dynamic";
import { ScenarioPanel } from "./ScenarioPanel";
import { WarrantyClaims, OpportunityProgress } from "./CareRecords";
import { useState } from "react";
import {
  Download,
  Filter,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  asMessage,
  due,
  fmt,
  isOpen,
  kindForView,
  kindInfo,
  localToday,
  money,
  modules,
  ordered,
  type Member,
  type Obligation,
  type View,
  type WorkspaceData,
} from "./workspace-model";
import { Dialog, ErrorNote, Records } from "./workspace-ui";
import type { Draft } from "./RecordEditor";
const AnnualReport = dynamic(
  () => import("./FinancialReports").then((m) => m.AnnualReport),
  { ssr: false },
);
const SubscriptionOverview = dynamic(
  () => import("./FinancialReports").then((m) => m.SubscriptionOverview),
  { ssr: false },
);
const notes: Partial<Record<View, string>> = {
  actions: "Review and manage responsibilities across your workspace.",
  expiries: "Keep track of documents that need renewal.",
  subscriptions: "Track recurring services and their next renewal dates.",
  warranties: "Manage coverage, returns and claim preparation.",
  recoveries: "Follow up on refunds, deposits and reimbursements.",
  opportunities: "Keep application deadlines and preparation tasks together.",
  health: "Manage appointments, checkups and healthcare paperwork.",
  finance: "Track bills, income and upcoming financial commitments.",
};
export function Collections({
  view,
  data,
  member,
  add,
  open,
}: {
  view: View;
  data: WorkspaceData;
  member: Member;
  add: (d: Draft) => void;
  open: (o: Obligation) => void;
}) {
 const tx=useTranslate();
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("open"),
    [type, setType] = useState("all"),
    [page, setPage] = useState(0),
    [simulate, setSimulate] = useState(false);
  const allowed = kindForView[view],
    section = modules.find((m) => m.id === view)!,
    today = localToday();
  const all = ordered(
    data.obligations.filter((o) => !allowed || allowed.includes(o.kind)),
  );
  const filtered = all.filter(
    (o) =>
      (type === "all" || o.kind === type) &&
      (status === "all" ||
        (status === "open" && isOpen(o)) ||
        status === (o.lifecycle || o.status) ||
        (status === "closed" && !isOpen(o))) &&
      [o.title, o.category, o.description].some((s) =>
        s?.toLowerCase().includes(query.toLowerCase()),
      ),
  );
  const current = Math.min(
      page,
      Math.max(0, Math.ceil(filtered.length / 15) - 1),
    ),
    active = all.filter(isOpen);
  const stats =
    view === "finance"
      ? [
          ["Monthly commitments", money(data.finance.commitments)],
          ["Confirmed income", money(data.finance.confirmed_income)],
          ["Projected balance", money(data.finance.projected_balance)],
        ]
      : view === "recoveries"
        ? [
            ["Awaiting recovery", money(data.finance.outstanding_recoveries)],
            ["Received this month", money(data.finance.received)],
            ["Open recoveries", active.length],
          ]
        : view === "subscriptions"
          ? [
              ["Active subscriptions", active.length],
              ["This month", money(data.finance.subscription_spend)],
              ["Closed", all.length - active.length],
            ]
          : [
              ["Active", active.length],
              [
                "Overdue",
                active.filter((o) => due(o) && due(o) < today).length,
              ],
              ["Closed", all.length - active.length],
            ];
  return (
    <div className="lg-stack">
      <header className="lg-page-head">
        <div>
          <h1>{tx(section.label)}</h1>
          <p>{notes[view]}</p>
        </div>
        {member.role !== "viewer" && (
          <button
            className="lg-btn primary"
            onClick={() => add({ kind: allowed?.[0] || "custom" })}
          >
            <Plus size={17} />
            {tx("Add")}{" "}
            {allowed?.length === 1
              ? kindInfo[allowed[0]].label.toLowerCase()
              : "responsibility"}
          </button>
        )}
      </header>
      {view === "subscriptions" ? (
        <SubscriptionOverview records={data.obligations} open={open} />
      ) : (
        <div className="lg-summary-grid">
          {stats.map(([k, v]) => (
            <div key={String(k)} className="lg-summary">
              <small>{k}</small>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      )}
      <section className="lg-card">
        <div className="lg-card-head">
          <h2>{tx(view === "actions" ? "All responsibilities" : section.label)}</h2>
          {view === "finance" && (
            <button
              className="lg-text-button"
              onClick={() => setSimulate(true)}
            >
              <SlidersHorizontal size={15} />
              {tx("What-if simulation")}
            </button>
          )}
        </div>
        <div className="lg-filters">
          <label className="lg-input-icon">
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              aria-label="Search responsibilities"
              placeholder={tx("Search responsibilities…")}
            />
          </label>
          <select
            aria-label="Status filter"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
          >
            {[
              "open",
              "overdue",
              "due",
              "due_soon",
              "preparation_required",
              "in_progress",
              "draft",
              "pending_confirmation",
              "closed",
              "all",
            ].map((s) => (
              <option value={s} key={s}>
                {tx(fmt(s))}
              </option>
            ))}
          </select>
          {(!allowed || allowed.length > 1) && (
            <select
              aria-label="Type filter"
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(0);
              }}
            >
              <option value="all">{tx("All types")}</option>
              {(allowed || Object.keys(kindInfo)).map((k) => (
                <option key={k} value={k}>
                  {tx(fmt(k))}
                </option>
              ))}
            </select>
          )}
        </div>
        <Records
          records={filtered.slice(current * 15, current * 15 + 15)}
          onOpen={open}
          empty={
            all.length
              ? "No matching responsibilities"
              : "No responsibilities recorded"
          }
        />
        <footer className="lg-pagination">
          <span>
            {filtered.length}{" "}
            {filtered.length === 1 ? "responsibility" : "responsibilities"}
          </span>
          {filtered.length > 15 && (
            <div>
              <button
                className="lg-btn secondary"
                disabled={!current}
                onClick={() => setPage(current - 1)}
              >
                {tx("Previous")}
              </button>
              <button
                className="lg-btn secondary"
                disabled={(current + 1) * 15 >= filtered.length}
                onClick={() => setPage(current + 1)}
              >
                {tx("Next")}
              </button>
            </div>
          )}
        </footer>
      </section>
      {view === "warranties" && <WarrantyClaims key={member.workspace_id} />}
      {view === "opportunities" && (
        <OpportunityProgress key={member.workspace_id} />
      )}
      {simulate && <Simulator close={() => setSimulate(false)} />}
    </div>
  );
}
function Simulator({ close }: { close: () => void }) {
 const tx=useTranslate();
  const [result, setResult] = useState<Record<string, unknown> | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Dialog title={tx("What-if simulation")} onClose={close}>
      <form
        className="lg-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const body = Object.fromEntries(new FormData(e.currentTarget));
          setBusy(true);
          setResult(null);
          setError("");
          try {
            setResult(
              await api("/finance/simulate", {
                method: "POST",
                body: JSON.stringify(body),
              }),
            );
          } catch (e) {
            setError(asMessage(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        <p>{tx("See how a new expense changes your projected balance.")}</p>
        <label>
          {tx("Month")}
          <input
            name="month"
            required
            type="month"
            defaultValue={localToday().slice(0, 7)}
          />
        </label>
        <div className="lg-form-grid">
          <label>
            {tx("Opening balance (INR)")}
            <input
              name="opening_balance"
              required
              type="number"
              defaultValue="0"
              step=".01"
            />
          </label>
          <label>
            {tx("Additional expense (INR)")}
            <input
              name="additional_expense"
              required
              type="number"
              min="0"
              step=".01"
            />
          </label>
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
        {result && (
          <section className="lg-inset">
            <h4>{tx("Projected outcome")}</h4>
            <dl className="lg-facts">
              {Object.entries(result)
                .filter(
                  ([k, v]) =>
                    !["month", "assumptions", "currency"].includes(k) &&
                    v !== null &&
                    ["string", "number"].includes(typeof v) &&
                    !Number.isNaN(Number(v)),
                )
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{tx(fmt(k))}</dt>
                    <dd>{money(v)}</dd>
                  </div>
                ))}
            </dl>
            {Array.isArray(result.assumptions) &&
              result.assumptions.map((s, i) => <p key={i}>{String(s)}</p>)}
          </section>
        )}
        <button className="lg-btn primary" disabled={busy}>
          {busy ? "Calculating…" : "Calculate projection"}
        </button>
      </form>
    </Dialog>
  );
}
export function Reports({
  data,
  open,
}: {
  data: WorkspaceData;
  open: (o: Obligation) => void;
}) {
 const tx=useTranslate();
  const [period, setPeriod] = useState(localToday().slice(0, 7)),
    [mode, setMode] = useState("Upcoming expiries");
  const today = localToday();
  const report = data.obligations.filter((o) => {
    const date = due(o);
    if (!date?.startsWith(period)) return false;
    switch (mode) {
      case "Upcoming expiries":
        return o.kind === "expiry" && isOpen(o) && date >= today;
      case "Overdue":
        return isOpen(o) && date < today;
      case "Completed":
        return o.status === "completed" || o.status === "renewed";
      case "Subscriptions":
        return o.kind === "subscription";
      case "Maintenance":
        return o.kind === "maintenance";
      case "Pending recoveries":
        return o.kind === "recovery" && isOpen(o);
      case "Family responsibilities":
        return o.visibility === "shared";
      default:
        return [
          "bill",
          "maintenance",
          "subscription",
          "warranty",
          "expiry",
        ].includes(o.kind);
    }
  });
  return (
    <div className="lg-stack">
      <header className="lg-page-head">
        <div>
          <h1>{tx("Reports")}</h1>
          <p>{tx("Review your workspace records by reporting period.")}</p>
        </div>
        <a href="/api/reports.csv" className="lg-btn primary" download>
          <Download size={16} />
          {tx("Export workspace CSV")}
        </a>
      </header>
      <AnnualReport />
      <section className="lg-card">
        <div className="lg-card-head">
          <h2>{tx("Responsibility report")}</h2>
          <Filter size={17} />
        </div>
        <div className="lg-filters">
          <select
            aria-label="Report"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            {[
              "Upcoming expiries",
              "Overdue",
              "Completed",
              "Financial commitments",
              "Subscriptions",
              "Maintenance",
              "Pending recoveries",
              "Family responsibilities",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input
            type="month"
            aria-label="Report month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          />
        </div>
        <Records
          records={ordered(report)}
          onOpen={open}
          empty="No records in this report"
        />
        <footer className="lg-pagination">
          <span>{report.length} {tx("matching records")}</span>
        </footer>
      </section>
      <section className="lg-card">
        <div className="lg-card-head">
          <h2>{tx("Readiness findings")}</h2>
        </div>
        <div className="lg-inset-list">
          {data.findings.length ? (
            data.findings.map((f) => (
              <p key={f.id}>
                <strong>{tx(fmt(f.severity))}</strong> · {f.explanation}
              </p>
            ))
          ) : (
            <p>{tx("No findings in this workspace.")}</p>
          )}
        </div>
      </section>
      <ScenarioPanel />
    </div>
  );
}
