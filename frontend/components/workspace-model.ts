import {
  Bell,
  BookOpenCheck,
  CalendarDays,
  CarFront,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  FileClock,
  Files,
  FolderHeart,
  Gauge,
  HeartPulse,
  House,
  Landmark,
  Layers3,
  ListChecks,
  Network,
  NotebookPen,
  PackageCheck,
  Plane,
  Repeat2,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";

export const modules = [
  {
    id: "dashboard",
    label: "Overview",
    ta: "கண்ணோட்டம்",
    icon: House,
    group: "Workspace",
  },
  {
    id: "actions",
    label: "Action center",
    ta: "செயல் மையம்",
    icon: ListChecks,
    group: "Workspace",
  },
  {
    id: "calendar",
    label: "Calendar",
    ta: "நாட்காட்டி",
    icon: CalendarDays,
    group: "Workspace",
  },
  {
    id: "assistant",
    label: "Life assistant",
    ta: "உதவியாளர்",
    icon: Sparkles,
    group: "Workspace",
  },
  {
    id: "expiries",
    label: "Expiries & renewals",
    ta: "புதுப்பித்தல்கள்",
    icon: FileClock,
    group: "Manage",
  },
  {
    id: "vault",
    label: "Document vault",
    ta: "ஆவணப் பெட்டகம்",
    icon: Files,
    group: "Manage",
  },
  {
    id: "assets",
    label: "Assets & maintenance",
    ta: "சொத்துகள்",
    icon: CarFront,
    group: "Manage",
  },
  {
    id: "finance",
    label: "Bills & payments",
    ta: "கட்டணங்கள்",
    icon: Wallet,
    group: "Manage",
  },
  {
    id: "subscriptions",
    label: "Subscriptions",
    ta: "சந்தாக்கள்",
    icon: Repeat2,
    group: "Manage",
  },
  {
    id: "warranties",
    label: "Warranties & claims",
    ta: "உத்தரவாதங்கள்",
    icon: PackageCheck,
    group: "Manage",
  },
  {
    id: "recoveries",
    label: "Money recovery",
    ta: "பணம் மீட்பு",
    icon: CircleDollarSign,
    group: "Manage",
  },
  {
    id: "opportunities",
    label: "Opportunities",
    ta: "வாய்ப்புகள்",
    icon: BookOpenCheck,
    group: "Manage",
  },
  {
    id: "health",
    label: "Health administration",
    ta: "உடல்நலம்",
    icon: HeartPulse,
    group: "Manage",
  },
  {
    id: "readiness",
    label: "Activity readiness",
    ta: "செயல்பாட்டுத் தயார்நிலை",
    icon: Plane,
    group: "Manage",
  },
  {
    id: "graph",
    label: "Connections",
    ta: "இணைப்புகள்",
    icon: Network,
    group: "Tools",
  },
  {
    id: "family",
    label: "Family workspace",
    ta: "குடும்பம்",
    icon: Users,
    group: "Tools",
  },
  {
    id: "emergency",
    label: "Emergency information",
    ta: "அவசரத் தகவல்",
    icon: FolderHeart,
    group: "Tools",
  },
  {
    id: "reports",
    label: "Reports",
    ta: "அறிக்கைகள்",
    icon: Gauge,
    group: "Tools",
  },
  {
    id: "notifications",
    label: "Notifications",
    ta: "அறிவிப்புகள்",
    icon: Bell,
    group: "Tools",
  },
  {
    id: "account",
    label: "Settings",
    ta: "அமைப்புகள்",
    icon: Settings2,
    group: "Tools",
  },
] as const;
export type View = (typeof modules)[number]["id"];
export type Lang = "en" | "ta";
export const kindInfo = {
  expiry: { label: "Expiry", icon: FileClock, color: "amber" },
  bill: { label: "Payment", icon: CreditCard, color: "blue" },
  income: { label: "Income", icon: Landmark, color: "green" },
  maintenance: { label: "Maintenance", icon: CarFront, color: "slate" },
  warranty: { label: "Warranty", icon: ShieldCheck, color: "amber" },
  subscription: { label: "Subscription", icon: Repeat2, color: "purple" },
  recovery: { label: "Recovery", icon: CircleDollarSign, color: "green" },
  opportunity: { label: "Opportunity", icon: BookOpenCheck, color: "blue" },
  health: { label: "Health", icon: HeartPulse, color: "rose" },
  preparation: { label: "Preparation", icon: ClipboardList, color: "slate" },
  custom: { label: "Responsibility", icon: NotebookPen, color: "slate" },
} as const;
export type Kind = keyof typeof kindInfo;
export const kindOf = (s: string) => kindInfo[s as Kind] || kindInfo.custom;
export type Member = {
  id: string;
  name: string;
  email: string;
  workspace_id: string;
  role: string;
  workspaces: { id: string; name: string; role: string; kind: string }[];
};
export type Obligation = {
  id: string;
  lifecycle?: string;
  start_date?: string | null;
  risk?: string;
  activity_id?: string | null;
  income_confirmed?: boolean;
  document_ids?: string[];
  dependency_ids?: string[];
  title: string;
  kind: Kind;
  category: string;
  description: string;
  due_date: string | null;
  expiry_date: string | null;
  preparation_date: string | null;
  status: string;
  priority: string;
  amount: string | number | null;
  confirmed_amount?: string | number | null;
  received?: string | number;
  asset_id: string | null;
  recurrence: string;
  visibility: string;
  owner_id?: string;
  assignee_id?: string;
  checklist: unknown[];
  reminder_days: number[];
};
export type Asset = {
  id: string;
  visibility?: string;
  name: string;
  category: string;
  manufacturer?: string;
  model?: string;
  purchase_date?: string;
  purchase_price?: string;
  owner_id?: string;
};
export type Trip = {
  id: string;
  document_ids?: string[];
  visibility?: string;
  name: string;
  category: string;
  start_date: string;
  end_date: string;
  asset_id?: string;
  estimated_expense?: string;
  requirements: string[];
  owner_id?: string;
};
export type Finding = {
  id: string;
  type: string;
  severity: string;
  explanation: string;
  action: string;
  activity_id: string;
  obligation_id: string | null;
  evidence: unknown;
  resolution_status: string;
};
export type Notice = {
  id: string;
  title?: string;
  message?: string;
  body?: string;
  created_at?: string;
  dismissed?: boolean;
  obligation_id?: string;
};
export type Finance = {
  month: string;
  commitments: string;
  confirmed_income: string;
  expected_income: string;
  received: string;
  outstanding_recoveries: string;
  subscription_spend: string;
  projected_balance: string;
  shortfall: string;
};
export type WorkspaceData = {
  obligations: Obligation[];
  assets: Asset[];
  activities: Trip[];
  findings: Finding[];
  notifications: Notice[];
  finance: Finance;
};
export const dayKey = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const localToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function dateLabel(
  date: string | null | undefined,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
  lang: Lang = "en",
) {
  if (!date) return "Unscheduled";
  const value = new Date(date.length === 10 ? date + "T12:00:00Z" : date);
  return Number.isNaN(value.getTime())
    ? date
    : new Intl.DateTimeFormat(lang === "ta" ? "ta-IN" : "en-IN", {
        ...options,
        timeZone: "Asia/Kolkata",
      }).format(value);
}
export const money = (v: unknown) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Number(v) || 0);
export const due = (o: Obligation) => o.due_date || o.expiry_date || "";
export const isOpen = (o: Obligation) =>
  !["completed", "renewed", "archived", "cancelled"].includes(
    o.status.toLowerCase(),
  );
export const ordered = (records: Obligation[]) =>
  [...records].sort(
    (a, b) =>
      (due(a) || "9999").localeCompare(due(b) || "9999") ||
      a.title.localeCompare(b.title),
  );
export const fmt = (s: string) =>
  (s || "").replaceAll("_", " ").replace(/^./, (m) => m.toUpperCase());
export const afterDays = (date: string, n: number) =>
  new Date(Date.parse(date + "T12:00:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
export const kindForView: Partial<Record<View, Kind[]>> = {
  expiries: ["expiry"],
  finance: ["bill", "income"],
  subscriptions: ["subscription"],
  warranties: ["warranty"],
  recoveries: ["recovery"],
  opportunities: ["opportunity"],
  health: ["health"],
  assets: ["maintenance"],
};
export const sectionIcon = (v: View) =>
  modules.find((m) => m.id === v)?.icon || Layers3;
export const asMessage = (err: unknown) =>
  err instanceof Error
    ? err.message
    : "Something went wrong. Please try again.";
export const i18n = (l: Lang, en: string, ta: string) => (l === "ta" ? ta : en);
