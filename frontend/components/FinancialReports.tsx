"use client";
import {useTranslate} from "./workspace-language";
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import {
  asMessage,
  localToday,
  money,
  type Obligation,
} from "./workspace-model";
import { Empty, ErrorNote, Loading } from "./workspace-ui";
export function SubscriptionOverview({
  records,
  open,
}: {
  records: Obligation[];
  open: (o: Obligation) => void;
}) {
 const tx=useTranslate();
  type Summary = {
    annual_forecast: string;
    monthly_forecast: string;
    active: Obligation[];
    possible_duplicates: string[][];
    year: number;
    cancellation_guidance: string;
  };
  const [result, setResult] = useState<Summary | null>(null),
    [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    api<Summary>("/subscriptions")
      .then((r) => {
        if (live) setResult(r);
      })
      .catch((e) => {
        if (live) setErr(asMessage(e));
      });
    return () => {
      live = false;
    };
  }, [records]);
  return (
    <>
      {err ? (
        <ErrorNote>{err}</ErrorNote>
      ) : result ? (
        <>
          <div className="lg-summary-grid">
            {[
              ["Active subscriptions", result.active.length],
              ["Monthly forecast", money(result.monthly_forecast)],
              [result.year + " forecast", money(result.annual_forecast)],
            ].map(([k, v]) => (
              <div className="lg-summary" key={k}>
                <small>{k}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <details className="lg-details">
            <summary>
              {tx("Subscription review")}
              {result.possible_duplicates.length
                ? " · " +
                  result.possible_duplicates.length +
                  " possible duplicates"
                : ""}
            </summary>
            <p>{result.cancellation_guidance}</p>
            {result.possible_duplicates.map((group, i) => (
              <div key={i}>
                <h4>{tx("Possible duplicate services")}</h4>
                {group.map((id) => {
                  const o = records.find((r) => r.id === id);
                  return o ? (
                    <button
                      key={id}
                      className="lg-link-row"
                      onClick={() => open(o)}
                    >
                      {o.title} · {money(o.amount)}
                    </button>
                  ) : null;
                })}
              </div>
            ))}
          </details>
        </>
      ) : (
        <Loading />
      )}
    </>
  );
}
type Summary = {
  year: number;
  annual_renewal_expenses: string;
  annual_maintenance_expenses: string;
  annual_subscription_payments: string;
  pending_recoveries: string;
  completed: string[];
  family_responsibilities: Record<string, { open: number; overdue: number }>;
  monthly_commitments: { month: string; commitments: string; paid: string }[];
};
export function AnnualReport() {
 const tx=useTranslate();
  const current = Number(localToday().slice(0, 4)),
    [year, setYear] = useState(current),
    [result, setResult] = useState<Summary | null>(null),
    [err, setErr] = useState(""),
    [members, setMembers] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    let live = true;
    Promise.all([
      api<Summary>("/reports/summary?year=" + year),
      api<{ id: string; name: string }[]>("/family/members"),
    ])
      .then(([r, m]) => {
        if (live) {
          setResult(r);
          setMembers(m);
          setErr("");
        }
      })
      .catch((e) => {
        if (live) setErr(asMessage(e));
      });
    return () => {
      live = false;
    };
  }, [year]);
  const chart =
    result?.monthly_commitments.map((m) => ({
      month: new Intl.DateTimeFormat("en-IN", {
        month: "short",
        timeZone: "UTC",
      }).format(new Date(m.month + "-01T12:00:00Z")),
      Commitments: Number(m.commitments),
      Paid: Number(m.paid),
    })) || [];
  return (
    <section className="lg-card">
      <div className="lg-card-head">
        <h2>{tx("Annual financial report")}</h2>
        <select
          aria-label="Reporting year"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
        >
          {Array.from({ length: 12 }, (_, i) => current + 3 - i).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      {err ? (
        <ErrorNote>{err}</ErrorNote>
      ) : !result || result.year !== year ? (
        <Loading />
      ) : (
        <div className="lg-report-body">
          <div className="lg-summary-grid">
            {[
              ["Renewal expenses", result.annual_renewal_expenses],
              ["Maintenance expenses", result.annual_maintenance_expenses],
              ["Subscription payments", result.annual_subscription_payments],
            ].map(([k, v]) => (
              <div className="lg-summary" key={k}>
                <small>{k}</small>
                <strong>{money(v)}</strong>
              </div>
            ))}
          </div>
          <h3>{tx("Monthly commitments and payments")}</h3>
          <div style={{ width: "100%", height: 210, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chart}
                margin={{ top: 5, left: 0, right: 8, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" fontSize={10} tickLine={false} />
                <YAxis
                  tickFormatter={(n) => money(n)}
                  width={70}
                  fontSize={10}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => money(v)}
                  contentStyle={{
                    background: "var(--surface)",
                    borderColor: "var(--border)",
                    fontSize: 12,
                  }}
                />
                <Bar
                  name="Commitments"
                  dataKey="Commitments"
                  fill="#236f59"
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  name="Paid"
                  dataKey="Paid"
                  fill="#99bba3"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <details className="lg-details">
            <summary>{tx("View monthly figures")}</summary>
            <table>
              <thead>
                <tr>
                  <th>{tx("Month")}</th>
                  <th>{tx("Commitments")}</th>
                  <th>{tx("Paid")}</th>
                </tr>
              </thead>
              <tbody>
                {chart.map((m) => (
                  <tr key={m.month}>
                    <td>{m.month}</td>
                    <td>{money(m.Commitments)}</td>
                    <td>{money(m.Paid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          <details className="lg-details">
            <summary>{tx("Responsibilities by person")}</summary>
            {Object.keys(result.family_responsibilities).length ? (
              Object.entries(result.family_responsibilities).map(([id, s]) => (
                <p key={id}>
                  {members.find((m) => m.id === id)?.name || "Former member"} ·{" "}
                  {s.open} {tx("open ·")} {s.overdue} {tx("overdue")}
                </p>
              ))
            ) : (
              <Empty title="No open responsibilities" />
            )}
          </details>
        </div>
      )}
    </section>
  );
}
