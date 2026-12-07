"use client";
import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { money, localToday } from "./workspace-model";

type Choice = { id: string; name: string };
type Scenario = "new_emi" | "delayed_refund" | "travel";
type Cash = {
  baseline: string;
  original_plan: string;
  proposed_plan: string;
  difference: string;
  assumption: string;
};
type Trip = {
  items: { id: string; title: string; date: string | null; outcome: string }[];
  assumption: string;
};
const outcomes: Record<string, string> = {
  unknown: "Date missing",
  service_due: "Service due by trip end",
  after_trip: "Service due after trip",
  expires_before: "Expires before departure",
  expires_during: "Expires during trip",
  covers_dates: "Valid through trip end",
};
export function ScenarioPanel() {
  const [mode, setMode] = useState<Scenario>("new_emi"),
    [assets, setAssets] = useState<Choice[]>([]),
    [refunds, setRefunds] = useState<Choice[]>([]),
    [cash, setCash] = useState<Cash | null>(null),
    [trip, setTrip] = useState<Trip | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function choices() {
      try {
        const [a, r] = await Promise.all([
          api<Choice[]>("/assets"),
          api<{ id: string; title: string; status: string }[]>(
            "/obligations?kind=recovery&limit=500",
          ),
        ]);
        if (active) {
          setAssets(a);
          setRefunds(
            r
              .filter(
                (x) =>
                  ![
                    "completed",
                    "archived",
                    "cancelled",
                    "draft",
                    "pending_confirmation",
                  ].includes(x.status),
              )
              .map((x) => ({ id: x.id, name: x.title })),
          );
        }
      } catch (e) {
        if (active) setError((e as Error).message);
      }
    }
    void choices();
    return () => {
      active = false;
    };
  }, []);
  async function calculate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setCash(null);
    setTrip(null);
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (mode === "travel")
        setTrip(
          await api<Trip>("/scenarios/travel", {
            method: "POST",
            body: JSON.stringify(fields),
          }),
        );
      else
        setCash(
          await api<Cash>("/scenarios/cashflow", {
            method: "POST",
            body: JSON.stringify({ ...fields, scenario: mode }),
          }),
        );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="lg-card" style={{ padding: 24 }}>
      <h2>What-if planner</h2>
      <p>Compare a change against the records in your workspace.</p>
      <label className="lg-form">
        Scenario
        <select
          value={mode}
          disabled={busy}
          onChange={(e) => {
            setMode(e.target.value as Scenario);
            setCash(null);
            setTrip(null);
            setError("");
          }}
        >
          <option value="new_emi">Add a monthly EMI</option>
          <option value="delayed_refund">Delay a refund</option>
          <option value="travel">Change trip dates</option>
        </select>
      </label>
      <form className="lg-form" key={mode} onSubmit={calculate}>
        <div className="lg-form-grid">
          {mode === "travel" ? (
            <>
              <label>
                Asset
                <select required name="asset_id" defaultValue="">
                  <option value="">Choose an asset</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Departure
                <input type="date" name="start_date" required />
              </label>
              <label>
                Return
                <input type="date" name="end_date" required />
              </label>
            </>
          ) : (
            <>
              <label>
                Month
                <input
                  type="month"
                  name="month"
                  defaultValue={localToday().slice(0, 7)}
                  required
                />
              </label>
              <label>
                Opening balance (₹)
                <input
                  name="opening_balance"
                  type="number"
                  step=".01"
                  defaultValue="0"
                  required
                />
              </label>
              {mode === "new_emi" ? (
                <label>
                  Monthly instalment (₹)
                  <input
                    name="instalment"
                    type="number"
                    min=".01"
                    step=".01"
                    required
                  />
                </label>
              ) : (
                <>
                  <label>
                    Pending recovery
                    <select name="recovery_id" required defaultValue="">
                      <option value="">Choose a recovery</option>
                      {refunds.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Revised receipt date
                    <input type="date" name="proposed_receipt" required />
                  </label>
                </>
              )}
            </>
          )}
        </div>
        <button className="lg-btn primary" disabled={busy}>
          {busy ? "Calculating…" : "Compare scenario"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {cash && (
        <div aria-live="polite">
          <dl>
            {[
              ["Recorded projection", cash.baseline],
              ["Original scenario", cash.original_plan],
              ["Proposed scenario", cash.proposed_plan],
              ["Change", cash.difference],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{money(value)}</dd>
              </div>
            ))}
          </dl>
          <p>{cash.assumption}</p>
        </div>
      )}
      {trip && (
        <div aria-live="polite">
          <p>{trip.assumption}</p>
          {trip.items.length ? (
            <ul>
              {trip.items.map((x) => (
                <li key={x.id}>
                  <strong>{x.title}</strong> · {outcomes[x.outcome]}
                  {x.date ? " · " + x.date : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p>No expiry or maintenance records are linked to this asset.</p>
          )}
        </div>
      )}
    </section>
  );
}
