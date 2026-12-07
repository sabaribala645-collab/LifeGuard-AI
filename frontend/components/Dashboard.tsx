"use client";
import {useTranslate} from "./workspace-language";
import { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CarFront,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  FileClock,
  Files,
  Plus,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { api } from "@/lib/api";
import { Empty, Records } from "./workspace-ui";
import {
  afterDays,
  dateLabel,
  dayKey,
  due,
  i18n,
  isOpen,
  localToday,
  money,
  ordered,
  type Lang,
  type Member,
  type Obligation,
  type View,
  type WorkspaceData,
} from "./workspace-model";
type Props = {
  data: WorkspaceData;
  member: Member;
  lang: Lang;
  go: (v: View) => void;
  open: (o: Obligation) => void;
  add: () => void;
};
export function MiniCalendar({
  records,
  go,
  open,
  lang,
}: {
  records: Obligation[];
  go: () => void;
  open: (o: Obligation) => void;
  lang: Lang;
}) {
  const today = localToday();
  const [month, setMonth] = useState(new Date(today + "T12:00:00")),
    [selected, setSelected] = useState(today);
  const year = month.getFullYear(),
    m = month.getMonth(),
    first = (new Date(year, m, 1).getDay() + 6) % 7,
    days = new Date(year, m + 1, 0).getDate();
  const dates = Array.from(
    { length: Math.ceil((days + first) / 7) * 7 },
    (_, i) => new Date(year, m, 1 + i - first),
  );
  const seen = new Set(records.map(due));
  const onDay = records.filter((r) => due(r) === selected);
  return (
    <section className="lg-card lg-mini-cal">
      <div className="lg-card-head">
        <h2>{i18n(lang, "Calendar", "நாட்காட்டி")}</h2>
        <button
          className="lg-icon-button"
          onClick={go}
          aria-label="Open calendar"
        >
          <ArrowUpRight size={18} />
        </button>
      </div>
      <div className="lg-cal-month">
        <strong>
          {dateLabel(dayKey(month), { month: "long", year: "numeric" }, lang)}
        </strong>
        <span>
          <button
            aria-label="Previous month"
            className="lg-icon-button"
            onClick={() => setMonth(new Date(year, m - 1, 1))}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            aria-label="Next month"
            className="lg-icon-button"
            onClick={() => setMonth(new Date(year, m + 1, 1))}
          >
            <ChevronRight size={16} />
          </button>
        </span>
      </div>
      <div className="lg-cal-grid">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <small key={i}>{d}</small>
        ))}
        {dates.map((d) => {
          const key = dayKey(d);
          return (
            <button
              key={key}
              aria-pressed={selected === key}
              aria-label={
                dateLabel(key, { dateStyle: "full" }, lang) +
                (seen.has(key) ? ", responsibilities scheduled" : "")
              }
              className={[
                d.getMonth() !== m ? "muted" : "",
                selected === key ? "selected" : "",
                seen.has(key) ? "has-event" : "",
              ].join(" ")}
              onClick={() => setSelected(key)}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
      <div className="lg-cal-agenda">
        <small>
          {dateLabel(
            selected,
            { weekday: "long", day: "numeric", month: "short" },
            lang,
          )}
        </small>
        {onDay.length ? (
          onDay.map((o) => (
            <button key={o.id} onClick={() => open(o)}>
              {o.title}
              <ChevronRight size={14} />
            </button>
          ))
        ) : (
          <p>
            {i18n(
              lang,
              "No responsibilities scheduled.",
              "பொறுப்புகள் எதுவும் திட்டமிடப்படவில்லை.",
            )}
          </p>
        )}
      </div>
    </section>
  );
}
export default function Dashboard({
  data,
  member,
  lang,
  go,
  open,
  add,
}: Props) {
 const tx=useTranslate();
  const today = localToday(),
    end = afterDays(today, 30),
    active = ordered(data.obligations.filter(isOpen)),
    overdue = active.filter((o) => due(o) && due(o) < today),
    expiries = active.filter(
      (o) =>
        ["expiry", "warranty"].includes(o.kind) &&
        due(o) >= today &&
        due(o) <= end,
    ),
    dueToday = active.filter((o) => due(o) === today),
    upcoming = active.filter((o) => due(o) && due(o) >= today),
    urgent = ordered([...overdue, ...dueToday]);
  const [tab, setTab] = useState<"upcoming" | "attention">("upcoming");
  const findings = data.findings.filter(
      (f) => f.resolution_status !== "resolved",
    ),
    financial = data.finance;
  const [events, setEvents] = useState<
      { id: string; action: string; target_id: string; created: string }[]
    >([]),
    [auditErr, setAuditErr] = useState(false);
  useEffect(() => {
    let live = true;
    api<typeof events>("/family/history")
      .then((r) => {
        if (live) {
          setEvents(r);
          setAuditErr(false);
        }
      })
      .catch(() => {
        if (live) setAuditErr(true);
      });
    return () => {
      live = false;
    };
  }, [data]);
  const activityName = (id: string) =>
    data.obligations.find((o) => o.id === id)?.title ||
    data.assets.find((a) => a.id === id)?.name ||
    data.activities.find((a) => a.id === id)?.name;
  const monthName = dateLabel(today, { month: "long" }, lang);
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );
  const greet =
    hour < 12
      ? ["Good morning", "காலை வணக்கம்"]
      : hour < 17
        ? ["Good afternoon", "மதிய வணக்கம்"]
        : ["Good evening", "மாலை வணக்கம்"];
  return (
    <div className="lg-dashboard">
      <header className="lg-page-head">
        <div>
          <p className="lg-date-line">
            <span />{" "}
            {dateLabel(
              today,
              {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              },
              lang,
            )}
          </p>
          <h1>
            {i18n(lang, greet[0], greet[1])}, {member.name.split(" ")[0]}
            <span className="lg-period">.</span>
          </h1>
          <p>
            {i18n(
              lang,
              "Here’s what’s coming up in your workspace.",
              "உங்கள் வரவிருக்கும் பொறுப்புகள் ஒரு பார்வையில்.",
            )}
          </p>
        </div>
        {member.role !== "viewer" && (
          <button className="lg-btn primary" onClick={add}>
            <Plus size={17} />
            {i18n(lang, "Quick capture", "விரைவாகச் சேர்")}
          </button>
        )}
      </header>
      <div className="lg-metric-grid">
        <button className="lg-metric finance" onClick={() => go("finance")}>
          <span className="lg-metric-label">
            <Wallet size={17} />
            {i18n(lang, "Monthly commitments", "மாதக் கடமைகள்")}
          </span>
          <strong>{money(financial.commitments)}</strong>
          <small>
            {monthName} <span>·</span> INR
          </small>
          <ArrowUpRight className="corner" size={16} />
        </button>
        <button className="lg-metric" onClick={() => go("actions")}>
          <span className="lg-metric-label">
            <Clock3 size={17} />
            {i18n(lang, "Needs attention", "கவனம் தேவை")}
          </span>
          <strong>{urgent.length}</strong>
          <small>
            {overdue.length} {i18n(lang, "overdue", "காலதாமதம்")} <span>·</span>{" "}
            {dueToday.length} {i18n(lang, "due today", "இன்று முடிவு")}
          </small>
          <ArrowUpRight className="corner" size={15} />
        </button>
        <button className="lg-metric" onClick={() => go("expiries")}>
          <span className="lg-metric-label">
            <FileClock size={17} />
            {i18n(lang, "Upcoming expiries", "காலாவதிகள்")}
          </span>
          <strong>{expiries.length}</strong>
          <small>{i18n(lang, "In the next 30 days", "அடுத்த 30 நாட்களில்")}</small>
          <ArrowUpRight className="corner" size={15} />
        </button>
        <button className="lg-metric" onClick={() => go("recoveries")}>
          <span className="lg-metric-label">
            <ArrowDownLeft size={17} />
            {i18n(lang, "Pending recovery", "வரவேண்டிய பணம்")}
          </span>
          <strong>{money(financial.outstanding_recoveries)}</strong>
          <small>
            {i18n(lang, "Awaiting confirmation", "உறுதிப்படுத்தல் நிலுவை")}
          </small>
          <ArrowUpRight className="corner" size={15} />
        </button>
      </div>
      <div className="lg-dash-layout">
        <div className="lg-stack">
          <section className="lg-card">
            <div className="lg-card-head">
              <div className="lg-heading-icon">
                <span className="lg-section-symbol">
                  <CheckCheck size={18} />
                </span>
                <h2>
                  {i18n(lang, "Responsibility agenda", "பொறுப்புகளின் பட்டியல்")}
                </h2>
              </div>
              <button className="lg-text-button" onClick={() => go("actions")}>
                {i18n(lang, "View all", "அனைத்தும்")}
                <ArrowRight size={14} />
              </button>
            </div>
            <div className="lg-tab-line">
              <button
                className={tab === "upcoming" ? "active" : ""}
                onClick={() => setTab("upcoming")}
              >
                {i18n(lang, "Upcoming", "வரவிருப்பவை")} <b>{upcoming.length}</b>
              </button>
              <button
                className={tab === "attention" ? "active" : ""}
                onClick={() => setTab("attention")}
              >
                {i18n(lang, "Needs attention", "கவனம் தேவை")}{" "}
                <b>{urgent.length}</b>
              </button>
            </div>
            <Records
              compact
              records={(tab === "upcoming" ? upcoming : urgent).slice(0, 5)}
              onOpen={open}
              empty={
                tab === "upcoming" ? "No upcoming deadlines" : "All caught up"
              }
            />
          </section>
          <section className="lg-card">
            <div className="lg-card-head">
              <div className="lg-heading-icon">
                <span className="lg-section-symbol purple">
                  <Sparkles size={17} />
                </span>
                <h2>{i18n(lang, "Readiness insights", "தயார்நிலைத் தகவல்கள்")}</h2>
              </div>
              <button
                className="lg-text-button"
                onClick={() => go("readiness")}
              >
                {tx("View all")}
                <ArrowRight size={14} />
              </button>
            </div>
            {findings.length ? (
              <div className="lg-insights">
                {findings.slice(0, 3).map((f) => (
                  <button key={f.id} onClick={() => go("readiness")}>
                    <CircleAlert size={17} />
                    <span>
                      <strong>{f.explanation}</strong>
                      <small>{f.action}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            ) : (
              <Empty
                title={
                  data.activities.length
                    ? "No open readiness findings"
                    : "No activities planned"
                }
              >
                {tx("Add an activity to check linked records against its dates.")}
              </Empty>
            )}
          </section>
          <section className="lg-card">
            <div className="lg-card-head">
              <h2>{i18n(lang, "Upcoming payments", "வரவிருக்கும் கட்டணங்கள்")}</h2>
              <button className="lg-text-button" onClick={() => go("finance")}>
                {tx("View bills")}
                <ArrowRight size={14} />
              </button>
            </div>
            <Records
              records={upcoming
                .filter((o) => ["bill", "subscription"].includes(o.kind))
                .slice(0, 3)}
              onOpen={open}
              empty={tx("No upcoming payments")}
            />
          </section>
          <section className="lg-card">
            <div className="lg-card-head">
              <h2>{i18n(lang, "Recent activity", "சமீபத்திய செயல்பாடு")}</h2>
            </div>
            {auditErr ? (
              <p className="lg-muted-message">
                {tx("Could not load activity history.")}
              </p>
            ) : events.length ? (
              <ol className="lg-audit-list">
                {events.slice(0, 4).map((e) => (
                  <li key={e.id}>
                    <span />
                    <div>
                      <strong>
                        {activityName(e.target_id) ||
                          e.action
                            .split(".")
                            .at(0)
                            ?.replace(/^trn_/, "")
                            .replaceAll("_", " ")}
                      </strong>
                      <small>
                        {(e.action.split(".").at(-1) || "Updated").replaceAll(
                          "_",
                          " ",
                        )}{" "}
                        ·{" "}
                        {dateLabel(
                          e.created,
                          {
                            day: "numeric",
                            month: "short",
                            hour: "numeric",
                            minute: "2-digit",
                          },
                          lang,
                        )}
                      </small>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <Empty title={tx("No recent activity")} />
            )}
          </section>
        </div>
        <div className="lg-stack">
          <MiniCalendar
            records={active}
            go={() => go("calendar")}
            open={open}
            lang={lang}
          />
          <section className="lg-card">
            <div className="lg-card-head">
              <h2>{i18n(lang, "Your workspace", "உங்கள் பணியிடம்")}</h2>
            </div>
            <div className="lg-shortcuts">
              {[
                [CarFront, "Managed assets", data.assets.length, "assets"],
                [
                  CalendarDays,
                  "Planned activities",
                  data.activities.length,
                  "readiness",
                ],
                [
                  ShieldCheck,
                  "Active responsibilities",
                  active.length,
                  "actions",
                ],
              ].map(([I, label, count, target]) => {
                const Icon = I as typeof Files;
                return (
                  <button
                    key={String(label)}
                    onClick={() => go(target as View)}
                  >
                    <Icon size={17} />
                    <span>{tx(String(label))}</span>
                    <b>{String(count)}</b>
                    <ChevronRight size={13} />
                  </button>
                );
              })}
            </div>
          </section>
          <section className="lg-card">
            <div className="lg-card-head">
              <h2>
                {i18n(lang, "Upcoming activities", "வரவிருக்கும் செயல்பாடுகள்")}
              </h2>
            </div>
            <div className="lg-shortcuts">
              {data.activities
                .filter((a) => a.end_date >= today)
                .slice(0, 3)
                .map((a) => (
                  <button key={a.id} onClick={() => go("readiness")}>
                    <CalendarDays size={16} />
                    <span>{a.name}</span>
                    <small>{dateLabel(a.start_date)}</small>
                  </button>
                ))}
              {!data.activities.some((a) => a.end_date >= today) && (
                <Empty title={tx("No upcoming activities")} />
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
