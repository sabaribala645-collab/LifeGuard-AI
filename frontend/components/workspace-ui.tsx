"use client";
import {useTranslate} from "./workspace-language";
import { useEffect, useRef, type ReactNode } from "react";
import { ChevronRight, Inbox, Loader2, X } from "lucide-react";
import {
  dateLabel,
  due,
  fmt,
  isOpen,
  kindOf,
  localToday,
  money,
  type Obligation,
} from "./workspace-model";

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
 const tx=useTranslate();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => {
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="lg-dialog"
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="lg-modal">
        <header>
          <h2>{tx(title)}</h2>
          <button
            className="lg-icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={19} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
 const tx=useTranslate();
  return (
    <div className="lg-empty">
      <Inbox size={25} />
      <strong>{tx(title)}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}
export function Loading() {
 const tx=useTranslate();
  return (
    <div className="lg-loading" role="status">
      <Loader2 className="lg-spin" size={20} /> {tx("Loading workspace…")}
    </div>
  );
}
export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="lg-error">
      {children}
    </p>
  );
}
export function KindIcon({ kind }: { kind: string }) {
  const info = kindOf(kind);
  const Icon = info.icon;
  return (
    <span className={"lg-record-icon " + info.color}>
      <Icon size={19} strokeWidth={1.7} />
    </span>
  );
}
export function StateTag({ item }: { item: Obligation }) {
 const tx=useTranslate();
  const today = localToday(),
    day = due(item);
  const label =
    isOpen(item) && day && day < today
      ? "Overdue"
      : isOpen(item) && day === today
        ? "Due today"
        : fmt(item.lifecycle || item.status);
  const color =
    label === "Overdue"
      ? "rose"
      : ["Due soon", "Due today", "Preparation required"].includes(label)
        ? "amber"
        : isOpen(item)
          ? "slate"
          : "green";
  return <span className={"lg-tag " + color}>{tx(label)}</span>;
}
export function Records({
  records,
  onOpen,
  empty = "No responsibilities yet",
  compact = false,
}: {
  records: Obligation[];
  onOpen: (o: Obligation) => void;
  empty?: string;
  compact?: boolean;
}) {
  if (!records.length) return <Empty title={empty} />;
  return (
    <div className="lg-records">
      {records.map((o) => (
        <button key={o.id} className="lg-record" onClick={() => onOpen(o)}>
          <KindIcon kind={o.kind} />
          <span className="lg-record-title">
            <strong>{o.title}</strong>
            <small>
              {o.category || kindOf(o.kind).label}
              {compact
                ? " · " + dateLabel(due(o))
                : o.amount != null
                  ? " · " + money(o.amount)
                  : ""}
            </small>
          </span>
          {!compact && (
            <span className="lg-record-date">{dateLabel(due(o))}</span>
          )}
          <StateTag item={o} />
          <ChevronRight size={15} />
        </button>
      ))}
    </div>
  );
}
