"use client";
import { useTranslate } from "./workspace-language";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Bike,
  CarFront,
  CircleAlert,
  Laptop,
  Pencil,
  Plane,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { DocumentPicker } from "./Relations";
import { api } from "@/lib/api";
import { Dialog, Empty, ErrorNote, Records } from "./workspace-ui";
import {
  asMessage,
  dateLabel,
  fmt,
  isOpen,
  money,
  ordered,
  type Asset,
  type Trip,
  type Member,
  type Obligation,
  type WorkspaceData,
} from "./workspace-model";
import type { Draft } from "./RecordEditor";

export function Planning({
  mode,
  data,
  member,
  add,
  open,
  refresh,
}: {
  mode: "assets" | "readiness";
  data: WorkspaceData;
  member: Member;
  add: (d: Draft) => void;
  open: (o: Obligation) => void;
  refresh: (s: string) => Promise<void>;
}) {
  const tx = useTranslate();
  const assets = mode === "assets",
    can = member.role !== "viewer",
    [dialog, setDialog] = useState<"edit" | "delete" | "suggest" | null>(null),
    [record, setRecord] = useState<Asset | Trip | null>(null),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [suggest, setSuggest] = useState<Draft[]>([]),
    [event, setEvent] = useState("buying_vehicle");
  const path = assets ? "/assets" : "/activities";
  const a = record as Asset | null,
    t = record as Trip | null;
  function show(type: typeof dialog, row: typeof record) {
    setErr("");
    setDialog(type);
    setRecord(row);
  }
  async function post(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {};
    d.forEach((v, k) => {
      if (v && !["document_links_loaded", "document_ids"].includes(k))
        body[k] = v;
    });
    if (!assets) {
      if (d.has("document_links_loaded"))
        body.document_ids = d.getAll("document_ids");
      body.requirements = String(d.get("requirements") || "")
        .split("\n")
        .map((v) => v.trim())
        .filter(Boolean);
      body.asset_id = d.get("asset_id") || null;
      if (String(body.end_date) < String(body.start_date)) {
        setErr("The end date must follow the start date.");
        return;
      }
    }
    setBusy(true);
    setErr("");
    try {
      const saved = await api<Asset | Trip>(
        path + (record ? "/" + record.id : ""),
        { method: record ? "PATCH" : "POST", body: JSON.stringify(body) },
      );
      setDialog(null);
      await refresh(assets ? "Asset saved" : "Activity saved");
      if (assets && !record) {
        await suggestions(saved as Asset);
      }
    } catch (e) {
      setErr(asMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function suggestions(asset: Asset | null, eventId = event) {
    setBusy(true);
    setErr("");
    try {
      const result = await api<Draft[]>(
        asset
          ? "/assets/" + asset.id + "/suggestions"
          : "/events/" + eventId + "/suggestions",
      );
      setSuggest(result);
      show("suggest", asset);
    } catch (e) {
      setErr(asMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!record) return;
    setBusy(true);
    try {
      await api(path + "/" + record.id, { method: "DELETE" });
      setDialog(null);
      refresh(assets ? "Asset deleted" : "Activity deleted");
    } catch (e) {
      setErr(asMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function prepare(id: string) {
    setBusy(true);
    setErr("");
    try {
      await api("/activities/" + id + "/prepare", {
        method: "POST",
        body: "{}",
      });
      refresh("Preparation tasks updated");
    } catch (e) {
      setErr(asMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="lg-stack">
      <header className="lg-page-head">
        <div>
          <h1>{tx(assets ? "Assets & maintenance" : "Activity readiness")}</h1>
          <p>
            {tx(
              assets
                ? "Manage what you own and the responsibilities linked to it."
                : "Check documents, maintenance and preparation before you go.",
            )}
          </p>
        </div>
        {can && (
          <button className="lg-btn primary" onClick={() => show("edit", null)}>
            <Plus size={16} />
            {tx(assets ? "Add asset" : "Plan activity")}
          </button>
        )}
      </header>
      {err && !dialog && <ErrorNote>{err}</ErrorNote>}
      {assets ? (
        <>
          <div className="lg-entity-grid">
            {data.assets.map((asset) => {
              const Icon = /bike|motorcycle/i.test(asset.category)
                ? Bike
                : /car|vehicle/i.test(asset.category)
                  ? CarFront
                  : /laptop|phone/i.test(asset.category)
                    ? Laptop
                    : Wrench;
              const linked = data.obligations.filter(
                (o) => o.asset_id === asset.id && isOpen(o),
              );
              return (
                <article className="lg-card lg-entity" key={asset.id}>
                  <div className="lg-entity-top">
                    <span className="lg-record-icon green">
                      <Icon size={23} />
                    </span>
                    <div>
                      {can && asset.owner_id === member.id && (
                        <>
                          <button
                            className="lg-icon-button"
                            aria-label={"Edit " + asset.name}
                            onClick={() => show("edit", asset)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="lg-icon-button"
                            aria-label={"Delete " + asset.name}
                            onClick={() => show("delete", asset)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="lg-eyebrow">{asset.category}</span>
                  <h2>{asset.name}</h2>
                  <p>
                    {[asset.manufacturer, asset.model]
                      .filter(Boolean)
                      .join(" · ") || "Custom asset"}
                  </p>
                  <div className="lg-entity-body">
                    <small>
                      {linked.length} {tx("active responsibilities")}
                    </small>
                    {linked.slice(0, 3).map((o) => (
                      <button
                        className="lg-link-row"
                        key={o.id}
                        onClick={() => open(o)}
                      >
                        {o.title}
                        <ArrowRight size={13} />
                      </button>
                    ))}
                  </div>
                  {can && (
                    <button
                      className="lg-text-button"
                      disabled={busy}
                      onClick={() => void suggestions(asset)}
                    >
                      <Sparkles size={14} />
                      {tx("Discover responsibilities")}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
          {!data.assets.length && (
            <div className="lg-card">
              <Empty title="Add your first asset">
                Save a bike, car, device or home to discover its
                responsibilities.
              </Empty>
            </div>
          )}
          <section className="lg-card">
            <div className="lg-card-head">
              <h2>{tx("Maintenance schedule")}</h2>
              {can && (
                <button
                  className="lg-text-button"
                  onClick={() => add({ kind: "maintenance" })}
                >
                  <Plus size={15} />
                  {tx("Add maintenance")}
                </button>
              )}
            </div>
            <Records
              records={ordered(
                data.obligations.filter((o) => o.kind === "maintenance"),
              )}
              onOpen={open}
              empty="No maintenance scheduled"
            />
          </section>
          {can && (
            <form
              className="lg-card lg-event-form"
              onSubmit={(e) => {
                e.preventDefault();
                void suggestions(null);
              }}
            >
              <div>
                <h2>{tx("Life event planning")}</h2>
                <p>
                  {tx("Review responsibilities for a change in your life.")}
                </p>
              </div>
              <select
                aria-label="Life event"
                value={event}
                onChange={(e) => setEvent(e.target.value)}
              >
                {[
                  "buying_vehicle",
                  "buying_electronics",
                  "moving_house",
                  "starting_job",
                  "planning_travel",
                  "starting_course",
                  "family",
                ].map((e) => (
                  <option key={e} value={e}>
                    {tx(fmt(e))}
                  </option>
                ))}
              </select>
              <button className="lg-btn secondary" disabled={busy}>
                {tx("Discover")}
              </button>
            </form>
          )}
        </>
      ) : (
        <>
          {data.activities.map((trip) => {
            const findings = data.findings.filter(
              (f) =>
                f.activity_id === trip.id && f.resolution_status !== "resolved",
            );
            return (
              <article className="lg-card lg-trip" key={trip.id}>
                <div className="lg-card-head">
                  <div className="lg-heading-icon">
                    <span className="lg-record-icon blue">
                      <Plane size={21} />
                    </span>
                    <div>
                      <small>{trip.category}</small>
                      <h2>{trip.name}</h2>
                    </div>
                  </div>
                  {can && trip.owner_id === member.id && (
                    <div>
                      <button
                        className="lg-icon-button"
                        aria-label={"Edit " + trip.name}
                        onClick={() => show("edit", trip)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="lg-icon-button"
                        aria-label={"Delete " + trip.name}
                        onClick={() => show("delete", trip)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
                <div className="lg-trip-meta">
                  {dateLabel(trip.start_date)} – {dateLabel(trip.end_date)}{" "}
                  {trip.asset_id &&
                    " · " +
                      (data.assets.find((a) => a.id === trip.asset_id)?.name ||
                        "Linked asset")}{" "}
                  {trip.estimated_expense &&
                    " · " + money(trip.estimated_expense)}
                </div>
                <div className="lg-findings">
                  {findings.length ? (
                    findings.map((f) => (
                      <div key={f.id}>
                        <CircleAlert size={17} />
                        <span>
                          <strong>{f.explanation}</strong>
                          <p>{f.action}</p>
                          {f.obligation_id &&
                            data.obligations.some(
                              (o) => o.id === f.obligation_id,
                            ) && (
                              <button
                                className="lg-text-button"
                                onClick={() =>
                                  open(
                                    data.obligations.find(
                                      (o) => o.id === f.obligation_id,
                                    )!,
                                  )
                                }
                              >
                                {tx("View linked responsibility")}
                                <ArrowRight size={13} />
                              </button>
                            )}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div>
                      <ShieldCheck size={18} />
                      <span>{tx("No conflicts found in linked records.")}</span>
                    </div>
                  )}
                </div>
                {can && findings.length > 0 && (
                  <button
                    className="lg-btn secondary"
                    disabled={busy}
                    onClick={() => void prepare(trip.id)}
                  >
                    <Plus size={15} />
                    {tx("Generate preparation tasks")}
                  </button>
                )}
              </article>
            );
          })}
          {!data.activities.length && (
            <section className="lg-card">
              <Empty title="Plan your first activity">
                {tx("Add dates and link an asset to check your preparations.")}
              </Empty>
            </section>
          )}
        </>
      )}
      {dialog === "edit" && (
        <Dialog
          title={(record ? "Edit " : "New ") + (assets ? "asset" : "activity")}
          onClose={() => setDialog(null)}
        >
          <form className="lg-form" onSubmit={post}>
            <label>
              {tx("Name")}
              <input
                name="name"
                autoFocus
                required
                maxLength={160}
                defaultValue={record?.name}
                placeholder={
                  assets ? "e.g. My commuter bike" : "e.g. Weekend bike trip"
                }
              />
            </label>
            <label>
              {tx("Category")}
              <input
                name="category"
                list="lg-categories"
                required
                defaultValue={record?.category}
              />
            </label>
            <datalist id="lg-categories">
              {(assets
                ? ["Bike", "Car", "Laptop", "Phone", "Home", "Appliance"]
                : [
                    "Bike trip",
                    "Car trip",
                    "International travel",
                    "Examination",
                    "Warranty claim",
                    "Job joining",
                    "Property rental",
                  ]
              ).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </datalist>
            {assets ? (
              <div className="lg-form-grid">
                <label>
                  {tx("Manufacturer")}
                  <input name="manufacturer" defaultValue={a?.manufacturer} />
                </label>
                <label>
                  {tx("Model")}
                  <input name="model" defaultValue={a?.model} />
                </label>
                <label>
                  {tx("Purchase date")}
                  <input
                    type="date"
                    name="purchase_date"
                    defaultValue={a?.purchase_date}
                  />
                </label>
                <label>
                  {tx("Price (INR)")}
                  <input
                    type="number"
                    min="0"
                    step=".01"
                    name="purchase_price"
                    defaultValue={a?.purchase_price}
                  />
                </label>
              </div>
            ) : (
              <>
                <div className="lg-form-grid">
                  <label>
                    {tx("Start date")}
                    <input
                      required
                      name="start_date"
                      type="date"
                      defaultValue={t?.start_date}
                    />
                  </label>
                  <label>
                    {tx("End date")}
                    <input
                      required
                      name="end_date"
                      type="date"
                      defaultValue={t?.end_date}
                    />
                  </label>
                  <label>
                    {tx("Related asset")}
                    <select name="asset_id" defaultValue={t?.asset_id || ""}>
                      <option value="">{tx("No asset")}</option>
                      {data.assets.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {tx("Estimated cost (INR)")}
                    <input
                      name="estimated_expense"
                      type="number"
                      min="0"
                      step=".01"
                      defaultValue={t?.estimated_expense}
                    />
                  </label>
                </div>
                <label>
                  {tx("Preparation requirements")}
                  <textarea
                    name="requirements"
                    placeholder="One requirement per line"
                    defaultValue={t?.requirements?.join("\n")}
                  />
                </label>
              </>
            )}
            {member.workspaces.find((w) => w.id === member.workspace_id)
              ?.kind === "family" && (
              <label>
                {tx("Visibility")}
                <select
                  name="visibility"
                  defaultValue={record?.visibility || "private"}
                >
                  <option value="private">{tx("Private")}</option>
                  <option value="shared">{tx("Shared with family")}</option>
                </select>
              </label>
            )}
            {!assets && <DocumentPicker selected={t?.document_ids} />}
            {err && <ErrorNote>{err}</ErrorNote>}
            <footer>
              <button
                type="button"
                className="lg-btn secondary"
                onClick={() => setDialog(null)}
              >
                {tx("Cancel")}
              </button>
              <button className="lg-btn primary" disabled={busy}>
                {tx("Save")} {assets ? "asset" : "activity"}
              </button>
            </footer>
          </form>
        </Dialog>
      )}
      {dialog === "delete" && (
        <Dialog
          title={"Delete " + record?.name + "?"}
          onClose={() => setDialog(null)}
        >
          <div className="lg-form">
            <p>
              {tx("This permanently removes this")}{" "}
              {assets ? "asset" : "activity"}.
            </p>
            {err && <ErrorNote>{err}</ErrorNote>}
            <footer>
              <button
                className="lg-btn secondary"
                onClick={() => setDialog(null)}
              >
                {tx("Cancel")}
              </button>
              <button
                className="lg-btn danger"
                disabled={busy}
                onClick={remove}
              >
                {tx("Delete")}
              </button>
            </footer>
          </div>
        </Dialog>
      )}
      {dialog === "suggest" && (
        <Dialog
          title="Suggested responsibilities"
          onClose={() => setDialog(null)}
        >
          <div className="lg-form">
            <p>
              {tx("Review each suggestion and confirm the dates that apply.")}
            </p>
            {suggest.map((s, i) => (
              <button
                key={i}
                className="lg-suggestion"
                onClick={() => {
                  setDialog(null);
                  add(s);
                }}
              >
                <span>
                  <strong>{s.title}</strong>
                  <small>{s.category || s.kind}</small>
                </span>
                <Plus size={17} />
              </button>
            ))}
            {suggest.length === 0 && <Empty title="No new suggestions" />}
          </div>
        </Dialog>
      )}
    </div>
  );
}
