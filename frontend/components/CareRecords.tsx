"use client";

import {
  useCallback,
  useRef,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Plus } from "lucide-react";
import { api } from "@/lib/api";
import { Dialog, Empty, ErrorNote, Loading } from "./workspace-ui";
import {
  asMessage,
  dateLabel,
  fmt,
  localToday,
  money,
} from "./workspace-model";

type Choice = { id: string; title: string };
type ClaimEvent = {
  id: string;
  kind: string;
  event_date: string;
  note: string;
  cost: string | null;
};
type Claim = Choice & {
  status: string;
  opened_on: string;
  reference: string;
  events: ClaimEvent[];
};
type Profile = {
  id: string;
  name: string;
  relationship: string;
  shared: boolean;
  can_edit: boolean;
  responsibilities: Choice[];
};
type Stage = {
  id: string;
  obligation_id: string;
  stage: string;
  event_date: string;
  note: string;
  followup_id: string | null;
};
type Data<T> = {
  rows: T[];
  choices: Choice[];
  docs: Choice[];
  editable: boolean;
};
type Modal = { mode: string; id?: string } | null;

async function allChoices(kind: string) {
  const items: Choice[] = [];
  for (let offset = 0; ; offset += 500) {
    const batch = await api<Choice[]>(
      `/obligations?kind=${encodeURIComponent(kind)}&limit=500&offset=${offset}`,
    );
    items.push(...batch);
    if (batch.length < 500) return items;
  }
}

function useCare<T>(path: string, kind: string) {
  const [data, setData] = useState<Data<T> | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [revision, setRevision] = useState(0);
  const retryKey = useRef("");
  useEffect(() => {
    let current = true;
    Promise.all([
      api<T[]>(path),
      allChoices(kind),
      api<{ role: string }>("/me"),
      kind === "warranty" ? api<Choice[]>("/documents") : Promise.resolve([]),
    ])
      .then(([rows, choices, me, docs]) => {
        if (current)
          setData({ rows, choices, docs, editable: me.role !== "viewer" });
      })
      .catch((e) => {
        if (current) setError(asMessage(e));
      });
    return () => {
      current = false;
    };
  }, [path, kind, revision]);
  const close = useCallback(() => setModal(null), []);
  function open(value: Modal) {
    retryKey.current = crypto.randomUUID();
    setError("");
    setMessage("");
    setModal(value);
  }
  async function save(endpoint: string, method: string, body?: object) {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await api(endpoint, {
        method,
        headers: retryKey.current
          ? { "Idempotency-Key": retryKey.current }
          : {},
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      close();
      setRevision((v) => v + 1);
      setMessage("Changes saved.");
    } catch (e) {
      setError(asMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return { data, error, message, busy, modal, open, close, save };
}

function entries(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<
    string,
    string
  >;
}

function SelectRecord({
  choices,
  name,
  label,
  required = true,
}: {
  choices: Choice[];
  name: string;
  label: string;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <select name={name} defaultValue="" required={required}>
        <option value="">{required ? "Choose a record" : "None"}</option>
        {choices.map((row) => (
          <option key={row.id} value={row.id}>
            {row.title}
          </option>
        ))}
      </select>
    </label>
  );
}

function CarePanel({
  title,
  action,
  children,
  feedback,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  feedback?: string;
}) {
  return (
    <section className="lg-card">
      <div className="lg-card-head">
        <h2>{title}</h2>
        {action}
      </div>
      <div className="lg-inset-list">
        {feedback && <p role="status">{feedback}</p>}
        {children}
      </div>
    </section>
  );
}

function Add({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="lg-text-button" onClick={onClick}>
      <Plus size={16} />
      {label}
    </button>
  );
}

export function WarrantyClaims() {
  const s = useCare<Claim>("/warranty/cases", "warranty");
  const selected = s.data?.rows.find((row) => row.id === s.modal?.id);
  return (
    <CarePanel
      title="Claims and service history"
      feedback={s.message}
      action={
        s.data?.editable &&
        s.data.choices.length > 0 && (
          <Add label="Open claim" onClick={() => s.open({ mode: "new" })} />
        )
      }
    >
      {!s.modal && s.error && <ErrorNote>{s.error}</ErrorNote>}
      {!s.data ? (
        !s.error && <Loading />
      ) : s.data.rows.length === 0 ? (
        <Empty title="No claims recorded">
          {s.data.choices.length
            ? "Open a case to track service requests, repair costs and replacements."
            : "Add a warranty above to open a claim."}
        </Empty>
      ) : (
        s.data.rows.map((row) => (
          <details key={row.id} className="lg-inset">
            <summary>
              <strong>{row.title}</strong> · {fmt(row.status)}
            </summary>
            <p>
              Opened {dateLabel(row.opened_on)}
              {row.reference && " · " + row.reference}
            </p>
            {row.events.map((ev) => (
              <p key={ev.id}>
                <strong>
                  {dateLabel(ev.event_date)} · {fmt(ev.kind)}
                </strong>
                <br />
                {ev.note}
                {ev.cost && " · " + money(ev.cost)}
              </p>
            ))}
            {s.data?.editable && row.status !== "closed" && (
              <Add
                label="Record update"
                onClick={() => s.open({ mode: "event", id: row.id })}
              />
            )}
          </details>
        ))
      )}
      {s.modal && s.data && (
        <Dialog
          title={selected ? "Record case update" : "Open warranty claim"}
          onClose={s.close}
        >
          <form
            className="lg-form"
            onSubmit={(e) => {
              const v = entries(e);
              if (selected)
                void s.save(`/warranty/cases/${selected.id}/events`, "POST", {
                  ...v,
                  cost: v.cost || null,
                });
              else
                void s.save("/warranty/cases", "POST", {
                  ...v,
                  document_id: v.document_id || null,
                });
            }}
          >
            {selected ? (
              <>
                <label>
                  Update type
                  <select name="kind">
                    {[
                      "submitted",
                      "service_requested",
                      "inspection",
                      "repair",
                      "replacement",
                      "approved",
                      "declined",
                      "closed",
                      "note",
                    ].map((k) => (
                      <option key={k} value={k}>
                        {fmt(k)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Event date
                  <input
                    type="date"
                    name="event_date"
                    defaultValue={localToday()}
                    min={selected.opened_on}
                    required
                  />
                </label>
                <label>
                  Details
                  <textarea name="note" maxLength={3000} required />
                </label>
                <label>
                  Paid service or repair cost (₹, optional)
                  <input type="number" min=".01" step=".01" name="cost" />
                </label>
              </>
            ) : (
              <>
                <SelectRecord
                  choices={s.data.choices}
                  label="Warranty"
                  name="obligation_id"
                />
                <label>
                  Claim title
                  <input name="title" maxLength={160} required />
                </label>
                <label>
                  Opened on
                  <input
                    name="opened_on"
                    type="date"
                    defaultValue={localToday()}
                    required
                  />
                </label>
                <label>
                  Provider reference (optional)
                  <input name="reference" maxLength={120} />
                </label>
                <SelectRecord
                  choices={s.data.docs}
                  name="document_id"
                  label="Supporting document"
                  required={false}
                />
              </>
            )}
            {s.error && <ErrorNote>{s.error}</ErrorNote>}
            <button className="lg-btn primary" disabled={s.busy}>
              {s.busy ? "Saving…" : "Save case record"}
            </button>
          </form>
        </Dialog>
      )}
    </CarePanel>
  );
}

export function FamilyProfiles() {
  const s = useCare<Profile>("/family/profiles", "");
  const row = s.data?.rows.find((v) => v.id === s.modal?.id);
  return (
    <CarePanel
      title="Dependent profiles"
      feedback={s.message}
      action={
        s.data?.editable && (
          <Add
            label="Add profile"
            onClick={() => s.open({ mode: "profile" })}
          />
        )
      }
    >
      {!s.modal && s.error && <ErrorNote>{s.error}</ErrorNote>}
      {!s.data ? (
        !s.error && <Loading />
      ) : s.data.rows.length === 0 ? (
        <Empty title="No dependent profiles">
          Add someone whose responsibilities you manage.
        </Empty>
      ) : (
        s.data.rows.map((p) => (
          <details key={p.id} className="lg-inset">
            <summary>
              <strong>{p.name}</strong> · {p.relationship}
            </summary>
            <p>{p.shared ? "Shared with family" : "Private profile"}</p>
            {p.responsibilities.map((task) => (
              <p key={task.id}>
                {task.title}{" "}
                {p.can_edit && (
                  <button
                    className="lg-text-button"
                    disabled={s.busy}
                    onClick={() =>
                      void s.save(
                        `/family/profiles/${p.id}/responsibilities/${task.id}`,
                        "DELETE",
                      )
                    }
                  >
                    Unlink
                  </button>
                )}
              </p>
            ))}
            {p.can_edit && (
              <div className="lg-filters">
                <button
                  className="lg-btn secondary"
                  onClick={() => s.open({ mode: "profile", id: p.id })}
                >
                  Edit profile
                </button>
                {s.data!.choices.length > 0 && (
                  <Add
                    label="Link responsibility"
                    onClick={() => s.open({ mode: "link", id: p.id })}
                  />
                )}
                <button
                  className="lg-text-button"
                  onClick={() => s.open({ mode: "remove", id: p.id })}
                >
                  Remove profile
                </button>
              </div>
            )}
          </details>
        ))
      )}
      {s.modal && s.data && (
        <Dialog
          title={
            s.modal.mode === "link"
              ? "Link responsibility"
              : s.modal.mode === "remove"
                ? "Remove dependent profile"
                : row
                  ? "Edit profile"
                  : "Add dependent profile"
          }
          onClose={s.close}
        >
          <form
            className="lg-form"
            onSubmit={(e) => {
              const v = entries(e);
              if (s.modal?.mode === "link" && row)
                void s.save(
                  `/family/profiles/${row.id}/responsibilities`,
                  "POST",
                  v,
                );
              else if (s.modal?.mode === "remove" && row)
                void s.save(`/family/profiles/${row.id}`, "DELETE");
              else
                void s.save(
                  "/family/profiles" + (row ? "/" + row.id : ""),
                  row ? "PUT" : "POST",
                  { ...v, shared: v.shared === "on" },
                );
            }}
          >
            {s.modal.mode === "remove" ? (
              <p>
                Remove {row?.name} and their profile links? Linked
                responsibilities stay in your workspace.
              </p>
            ) : s.modal.mode === "link" ? (
              <SelectRecord
                choices={s.data.choices.filter(
                  (c) =>
                    !row?.responsibilities.some((task) => task.id === c.id),
                )}
                name="obligation_id"
                label="Responsibility"
              />
            ) : (
              <>
                <label>
                  Name
                  <input
                    name="name"
                    maxLength={100}
                    defaultValue={row?.name}
                    required
                  />
                </label>
                <label>
                  Relationship
                  <input
                    name="relationship"
                    maxLength={80}
                    defaultValue={row?.relationship}
                    required
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="shared"
                    defaultChecked={row?.shared}
                  />{" "}
                  Share this name and relationship with family members
                </label>
              </>
            )}
            {s.error && <ErrorNote>{s.error}</ErrorNote>}
            <button className="lg-btn primary" disabled={s.busy}>
              {s.busy
                ? "Saving…"
                : s.modal.mode === "remove"
                  ? "Remove profile"
                  : "Save"}
            </button>
          </form>
        </Dialog>
      )}
    </CarePanel>
  );
}

export function OpportunityProgress() {
  const s = useCare<Stage>("/opportunities/history", "opportunity");
  return (
    <CarePanel
      title="Application history"
      feedback={s.message}
      action={
        s.data?.editable &&
        s.data.choices.length > 0 && (
          <Add
            label="Record progress"
            onClick={() => s.open({ mode: "stage" })}
          />
        )
      }
    >
      {!s.modal && s.error && <ErrorNote>{s.error}</ErrorNote>}
      {!s.data ? (
        !s.error && <Loading />
      ) : !s.data.rows.length ? (
        <Empty title="No application updates">
          {s.data.choices.length
            ? "Record the current stage and an optional follow-up date."
            : "Add an opportunity above to start an application history."}
        </Empty>
      ) : (
        s.data.rows.map((row) => (
          <article key={row.id} className="lg-inset">
            <strong>{row.stage}</strong>
            <p>
              {s.data!.choices.find((v) => v.id === row.obligation_id)?.title} ·{" "}
              {dateLabel(row.event_date)}
            </p>
            {row.note && <p>{row.note}</p>}
            {row.followup_id && (
              <small>Follow-up responsibility scheduled</small>
            )}
          </article>
        ))
      )}
      {s.modal && s.data && (
        <Dialog title="Record application progress" onClose={s.close}>
          <form
            className="lg-form"
            onSubmit={(e) => {
              const v = entries(e);
              void s.save("/opportunities/history", "POST", {
                ...v,
                follow_up: v.follow_up || null,
              });
            }}
          >
            <SelectRecord
              choices={s.data.choices}
              name="obligation_id"
              label="Opportunity"
            />
            <label>
              Application stage
              <input name="stage" list="lg-stages" maxLength={80} required />
            </label>
            <datalist id="lg-stages">
              {[
                "Preparing",
                "Applied",
                "Interview scheduled",
                "Offer received",
                "Accepted",
                "Declined",
                "Withdrawn",
              ].map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
            <label>
              Event date
              <input
                type="date"
                name="event_date"
                defaultValue={localToday()}
                required
              />
            </label>
            <label>
              Notes
              <textarea name="note" maxLength={3000} />
            </label>
            <label>
              Follow-up reminder (optional)
              <input type="date" name="follow_up" />
            </label>
            {s.error && <ErrorNote>{s.error}</ErrorNote>}
            <button className="lg-btn primary" disabled={s.busy}>
              {s.busy ? "Saving…" : "Save progress"}
            </button>
          </form>
        </Dialog>
      )}
    </CarePanel>
  );
}
