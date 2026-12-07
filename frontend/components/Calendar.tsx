"use client";
import {useTranslate} from "./workspace-language";
import { useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import timeGrid from "@fullcalendar/timegrid";
import list from "@fullcalendar/list";
import interaction from "@fullcalendar/interaction";
import { Plus } from "lucide-react";
import {
  due,
  fmt,
  isOpen,
  kindInfo,
  localToday,
  type Obligation,
} from "./workspace-model";
export default function Calendar({
  records,
  open,
  create,
}: {
  records: Obligation[];
  open: (o: Obligation) => void;
  create?: (date: string) => void;
}) {
 const tx=useTranslate();
  const [kind, setKind] = useState("all"),
    [status, setStatus] = useState("open");
  const filtered = records.filter(
    (o) =>
      due(o) &&
      (kind === "all" || kind === o.kind) &&
      (status === "all" || isOpen(o) === (status === "open")),
  );
  return (
    <div className="lg-stack">
      <header className="lg-page-head">
        <div>
          <h1>{tx("Calendar")}</h1>
          <p>{tx("See your deadlines, payments and renewals by date.")}</p>
        </div>
        {create && (
          <button
            className="lg-btn primary"
            onClick={() => create(localToday())}
          >
            <Plus size={16} />
            {tx("Add responsibility")}
          </button>
        )}
      </header>
      <section className="lg-card lg-calendar-full">
        <div className="lg-filters">
          <select
            aria-label="Calendar category"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="all">{tx("All types")}</option>
            {Object.entries(kindInfo).map(([k, v]) => (
              <option value={k} key={k}>
                {tx(v.label)}
              </option>
            ))}
          </select>
          <select
            aria-label="Calendar status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["open", "closed", "all"].map((k) => (
              <option key={k} value={k}>
                {tx(fmt(k))}
              </option>
            ))}
          </select>
        </div>
        <FullCalendar
          plugins={[dayGrid, timeGrid, list, interaction]}
          initialDate={localToday()}
          initialView="dayGridMonth"
          firstDay={1}
          height="auto"
          dayMaxEvents={3}
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay,listMonth",
          }}
          buttonText={{
            today: "Today",
            month: "Month",
            week: "Week",
            day: "Day",
            list: "Agenda",
          }}
          events={filtered.map((o) => ({
            id: o.id,
            title: o.title,
            start: due(o),
            allDay: true,
          }))}
          eventClick={(e) => {
            const o = records.find((r) => r.id === e.event.id);
            if (o) open(o);
          }}
          dateClick={(e) => create?.(e.dateStr.slice(0, 10))}
        />
      </section>
    </div>
  );
}
