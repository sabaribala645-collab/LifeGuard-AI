"use client";
import { WorkspaceLanguage, translate } from "./workspace-language";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  CircleUserRound,
  FileText,
  House,
  ListChecks,
  LogOut,
  Menu,
  PanelLeftClose,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";
import { Brand } from "@/lib/brand";
import { api, ApiError } from "@/lib/api";
import Dashboard from "./Dashboard";
import { Collections, Reports } from "./Collections";
import { Planning } from "./Planning";
import { RecordDetail, RecordEditor, type Draft } from "./RecordEditor";
import { Dialog, Empty, ErrorNote, Loading } from "./workspace-ui";
import {
  asMessage,
  dateLabel,
  fmt,
  i18n,
  modules,
  type Asset,
  type Finance,
  type Finding,
  type Lang,
  type Member,
  type Notice,
  type Obligation,
  type Trip,
  type View,
  type WorkspaceData,
} from "./workspace-model";
import "./workspace.css";
const Calendar = dynamic(() => import("./Calendar"), {
  loading: Loading,
  ssr: false,
});
const Connections = dynamic(() => import("./Connections"), {
  loading: Loading,
  ssr: false,
});
const SupportFeature = dynamic(() => import("@/features/SupportFeature"), {
  loading: Loading,
  ssr: false,
});
type Prefs = { language: Lang; theme: "system" | "light" | "dark" };
const readView = (): View => {
  const v = new URLSearchParams(location.search).get("view");
  return modules.find((m) => m.id === v)?.id || "dashboard";
};
async function fetchRecords() {
  const result: Obligation[] = [];
  for (let offset = 0; ; offset += 500) {
    const batch = await api<Obligation[]>(
      "/obligations?limit=500&offset=" + offset,
    );
    result.push(...batch);
    if (batch.length < 500) return result;
  }
}
async function loadData(): Promise<WorkspaceData> {
  const [obligations, assets, activities, findings, notifications, finance] =
    await Promise.all([
      fetchRecords(),
      api<Asset[]>("/assets"),
      api<Trip[]>("/activities"),
      api<Finding[]>("/readiness"),
      api<Notice[]>("/notifications"),
      api<Finance>("/finance"),
    ]);
  return { obligations, assets, activities, findings, notifications, finance };
}
function subscribeView(cb: () => void) {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
}
const serverView = (): View => "dashboard";
export default function Workspace() {
  const view = useSyncExternalStore(subscribeView, readView, serverView),
    router = useRouter();
  const [member, setMember] = useState<Member | null>(null),
    [data, setData] = useState<WorkspaceData | null>(null),
    [prefs, setPrefs] = useState<Prefs>({ language: "en", theme: "system" }),
    [error, setError] = useState(""),
    [refreshing, setRefreshing] = useState(false),
    [mobile, setMobile] = useState(false),
    [search, setSearch] = useState(false),
    [term, setTerm] = useState(""),
    [capture, setCapture] = useState(false),
    [prefOpen, setPrefOpen] = useState(false),
    [editor, setEditor] = useState<Draft | null>(null),
    [detail, setDetail] = useState<Obligation | null>(null),
    [toast, setToast] = useState(""),
    [busy, setBusy] = useState(false),
    [retry, setRetry] = useState(0);
  const revision = useRef(0),
    main = useRef<HTMLElement>(null),
    lang = prefs.language;
  const tx = (v: string) => translate(lang, v);
  const go = useCallback((v: View) => {
    setMobile(false);
    setPrefOpen(false);
    setSearch(false);
    setCapture(false);
    setDetail(null);
    setEditor(null);
    const u = new URL(location.href);
    u.searchParams.set("view", v);
    history.pushState(null, "", u);
    window.dispatchEvent(new Event("popstate"));
    window.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    const pop = () => {
      setMobile(false);
      setDetail(null);
      setEditor(null);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  const refresh = useCallback(
    async (message?: string) => {
      const id = ++revision.current;
      setRefreshing(true);
      setError("");
      try {
        const session = await api<Member>("/me");
        if (id !== revision.current) return;
        setMember(session);
        const [result, settings] = await Promise.all([
          loadData(),
          api<Prefs>("/preferences"),
        ]);
        if (id === revision.current) {
          setData(result);
          setPrefs(settings);
          if (message) setToast(message);
        }
      } catch (e) {
        if (id === revision.current) {
          if (e instanceof ApiError && e.status === 401)
            router.replace("/login");
          else setError(asMessage(e));
        }
      } finally {
        if (id === revision.current) setRefreshing(false);
      }
    },
    [router],
  );
  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh, retry, view]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3800);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((s) => !s);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function done(s: string) {
    setEditor(null);
    setDetail(null);
    void refresh(s);
  }
  async function changePrefs(p: Partial<Prefs>) {
    try {
      setPrefs(
        await api<Prefs>("/preferences", {
          method: "PATCH",
          body: JSON.stringify(p),
        }),
      );
      setToast("Preferences saved");
    } catch (e) {
      setError(asMessage(e));
    }
  }
  async function switchWs(id: string) {
    if (!id || id === member?.workspace_id) return;
    setBusy(true);
    setError("");
    try {
      await api("/workspaces/" + id + "/switch", {
        method: "POST",
        body: "{}",
      });
      revision.current++;
      setData(null);
      setEditor(null);
      setDetail(null);
      setMobile(false);
      await refresh();
    } catch (e) {
      setError(asMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await api("/auth/logout", { method: "POST", body: "{}" });
      router.replace("/");
    } catch (e) {
      setError(asMessage(e));
      setBusy(false);
    }
  }
  const label = modules.find((m) => m.id === view)!;
  const ws = member?.workspaces.find((w) => w.id === member.workspace_id);
  const searchData =
    data?.obligations
      .filter((o) =>
        (o.title + " " + o.category + " " + o.description)
          .toLowerCase()
          .includes(term.toLowerCase()),
      )
      .slice(0, 12) || [];
  const screen = () => {
    if (!member || !data)
      return (
        <div className="lg-skeletons" aria-busy="true">
          <Loading />
          <i />
          <i />
        </div>
      );
    if (["vault", "family", "assistant", "emergency", "account"].includes(view))
      return (
        <SupportFeature
          section={
            view as "vault" | "family" | "assistant" | "emergency" | "account"
          }
          lang={lang}
        />
      );
    switch (view) {
      case "dashboard":
        return (
          <Dashboard
            data={data}
            member={member}
            lang={lang}
            go={go}
            add={() => setCapture(true)}
            open={setDetail}
          />
        );
      case "calendar":
        return (
          <Calendar
            records={data.obligations}
            open={setDetail}
            create={
              member.role === "viewer"
                ? undefined
                : (d) => setEditor({ due_date: d })
            }
          />
        );
      case "assets":
      case "readiness":
        return (
          <Planning
            key={view}
            mode={view}
            data={data}
            member={member}
            open={setDetail}
            add={setEditor}
            refresh={refresh}
          />
        );
      case "graph":
        return <Connections />;
      case "reports":
        return <Reports data={data} open={setDetail} />;
      case "notifications":
        return (
          <div className="lg-stack">
            <header className="lg-page-head">
              <div>
                <h1>{tx("Notifications")}</h1>
                <p>{tx("Reminders from your scheduled responsibilities.")}</p>
              </div>
            </header>
            <section className="lg-card">
              {data.notifications.length ? (
                data.notifications.map((n) => (
                  <article className="lg-notice" key={n.id}>
                    <span className="lg-record-icon green">
                      <Bell size={17} />
                    </span>
                    <div>
                      <strong>{n.title}</strong>
                      <p>{n.body}</p>
                      <small>{dateLabel(n.created_at)}</small>
                      <div className="lg-action-wrap">
                        {["snooze", "dismiss"].map((action) => (
                          <button
                            className="lg-text-button"
                            disabled={busy}
                            key={action}
                            onClick={async () => {
                              setBusy(true);
                              try {
                                await api(
                                  "/notifications/" + n.id + "/" + action,
                                  { method: "POST", body: "{}" },
                                );
                                await refresh(
                                  action === "snooze"
                                    ? "Snoozed for one day"
                                    : "Dismissed",
                                );
                              } catch (e) {
                                setError(asMessage(e));
                              } finally {
                                setBusy(false);
                              }
                            }}
                          >
                            {action === "snooze" ? "Snooze one day" : "Dismiss"}
                          </button>
                        ))}
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <Empty title="You’re all caught up">
                  {tx("Scheduled reminders appear here when they are due.")}
                </Empty>
              )}
            </section>
          </div>
        );
      default:
        return (
          <Collections
            key={view}
            view={view}
            data={data}
            member={member}
            add={setEditor}
            open={setDetail}
          />
        );
    }
  };
  return (
    <WorkspaceLanguage.Provider value={lang}>
      <div className="lg-work" data-theme={prefs.theme} lang={lang}>
        <a href="#workspace-main" className="lg-skip">
          {tx("Skip to content")}
        </a>
        {mobile && (
          <button
            aria-label="Close navigation"
            className="lg-backdrop"
            onClick={() => setMobile(false)}
          />
        )}
        <aside className={"lg-sidebar " + (mobile ? "shown" : "")}>
          <div className="lg-side-brand">
            <Brand />
            <button
              className="lg-mobile-close lg-icon-button"
              aria-label="Close menu"
              onClick={() => setMobile(false)}
            >
              <PanelLeftClose size={17} />
            </button>
          </div>
          <div className="lg-workspace-select">
            <span className="lg-workspace-avatar">
              <ShieldCheck size={19} />
            </span>
            <span>
              <small>{i18n(lang, "Workspace", "பணியிடம்")}</small>
              <strong>{ws?.name || "My workspace"}</strong>
            </span>
            <ChevronsUpDown size={13} />
            <select
              aria-label="Switch workspace"
              disabled={!member || busy}
              value={member?.workspace_id || ""}
              onChange={(e) => void switchWs(e.target.value)}
            >
              {member?.workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <nav aria-label="Workspace navigation" className="lg-side-nav">
            {["Workspace", "Manage", "Tools"].map((group, i) => (
              <section key={group}>
                <p>{i18n(lang, group, ["பணியிடம்", "நிர்வகி", "கருவிகள்"][i])}</p>
                {modules
                  .filter((m) => m.group === group)
                  .map((m) => (
                    <button
                      key={m.id}
                      aria-current={view === m.id ? "page" : undefined}
                      className={view === m.id ? "selected" : ""}
                      onClick={() => go(m.id)}
                    >
                      <m.icon size={17} />
                      <span>{lang === "ta" ? m.ta : m.label}</span>
                      {view === m.id && <i />}
                    </button>
                  ))}
              </section>
            ))}
          </nav>
          <button className="lg-side-user" onClick={() => setPrefOpen(true)}>
            <span className="lg-avatar">
              {member?.name
                .split(" ")
                .map((w) => w[0])
                .slice(0, 2)
                .join("") || "L"}
            </span>
            <span>
              <strong>{member?.name || "My profile"}</strong>
              <small>{tx(fmt(member?.role || "Member"))}</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </aside>
        <div className="lg-main-column">
          <header className="lg-top-bar">
            <button
              className="lg-mobile-menu lg-icon-button"
              aria-label="Open menu"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </button>
            <div className="lg-crumb">
              <span>{i18n(lang, "Workspace", "பணியிடம்")}</span>
              <ChevronRight size={13} />
              <b>{lang === "ta" ? label.ta : label.label}</b>
            </div>
            <div className="lg-tools">
              <button
                className="lg-search-trigger"
                aria-label={tx("Search workspace")}
                onClick={() => {
                  setTerm("");
                  setSearch(true);
                }}
              >
                <Search size={16} />
                <span>{i18n(lang, "Search workspace", "பணியிடத்தைத் தேடு")}</span>
                <kbd>⌘ K</kbd>
              </button>
              <button
                className="lg-icon-button lg-bell"
                aria-label={tx("Notifications")}
                onClick={() => go("notifications")}
              >
                <Bell size={19} />
                {Boolean(data?.notifications.length) && <i />}
              </button>
              <button
                className="lg-avatar sm"
                aria-label="Profile and preferences"
                onClick={() => setPrefOpen(true)}
              >
                {member?.name[0] || "L"}
              </button>
            </div>
          </header>
          <main
            id="workspace-main"
            ref={main}
            className="lg-work-main"
            tabIndex={-1}
          >
            {error && (
              <div className="lg-error-banner">
                <ErrorNote>{error}</ErrorNote>
                <button
                  className="lg-text-button"
                  onClick={() => setRetry((r) => r + 1)}
                >
                  {tx("Retry")}
                </button>
              </div>
            )}
            {screen()}
          </main>
        </div>
        <nav className="lg-bottom-nav" aria-label="Mobile navigation">
          {[
            { id: "dashboard", label: "Home", icon: House },
            { id: "calendar", label: "Calendar", icon: CalendarDays },
            { id: "capture", label: "Capture", icon: Plus },
            { id: "actions", label: "Actions", icon: ListChecks },
            { id: "profile", label: "Profile", icon: CircleUserRound },
          ].map((m) => (
            <button
              key={m.id}
              className={m.id === view ? "selected" : ""}
              disabled={m.id === "capture" && member?.role === "viewer"}
              onClick={() => {
                if (m.id === "capture") setCapture(true);
                else if (m.id === "profile") setPrefOpen(true);
                else go(m.id as View);
              }}
            >
              <m.icon size={19} />
              {m.label}
            </button>
          ))}
        </nav>
        {editor && member && data && (
          <RecordEditor
            initial={editor}
            records={data.obligations}
            activities={data.activities}
            member={member}
            assets={data.assets}
            close={() => setEditor(null)}
            done={done}
          />
        )}
        {detail && member && data && (
          <RecordDetail
            item={detail}
            assets={data.assets}
            member={member}
            close={() => setDetail(null)}
            edit={(o) => {
              setDetail(null);
              setEditor(o);
            }}
            done={done}
          />
        )}
        {capture && (
          <Dialog
            title={i18n(lang, "Quick capture", "விரைவாகச் சேர்")}
            onClose={() => setCapture(false)}
          >
            <div className="lg-form">
              <button
                className="lg-suggestion"
                onClick={() => {
                  setCapture(false);
                  setEditor({});
                }}
              >
                <Plus size={21} />
                <span>
                  <strong>{tx("New responsibility")}</strong>
                  <small>
                    {tx("Enter a deadline, payment or preparation task.")}
                  </small>
                </span>
                <ChevronRight size={15} />
              </button>
              <button className="lg-suggestion" onClick={() => go("vault")}>
                <FileText size={21} />
                <span>
                  <strong>{tx("Capture a document")}</strong>
                  <small>
                    {tx("Upload a PDF or photo and review extracted details.")}
                  </small>
                </span>
                <ChevronRight size={15} />
              </button>
            </div>
          </Dialog>
        )}
        {search && (
          <Dialog
            title={tx("Search workspace")}
            onClose={() => setSearch(false)}
          >
            <div className="lg-form">
              <label className="lg-input-icon">
                <Search size={16} />
                <input
                  aria-label="Search workspace records"
                  autoFocus
                  placeholder={tx("Search records or modules…")}
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                />
              </label>
              {modules
                .filter(
                  (m) =>
                    term && m.label.toLowerCase().includes(term.toLowerCase()),
                )
                .slice(0, 4)
                .map((m) => (
                  <button
                    key={m.id}
                    className="lg-link-row"
                    onClick={() => go(m.id)}
                  >
                    <m.icon size={16} />
                    {m.label}
                    <ChevronRight size={15} />
                  </button>
                ))}
              {searchData.map((o) => (
                <button
                  key={o.id}
                  className="lg-suggestion"
                  onClick={() => {
                    setSearch(false);
                    setDetail(o);
                  }}
                >
                  <span>
                    <strong>{o.title}</strong>
                    <small>{o.category}</small>
                  </span>
                  <ChevronRight size={15} />
                </button>
              ))}
              {!searchData.length && (
                <Empty title={tx("No matching responsibilities")} />
              )}
            </div>
          </Dialog>
        )}
        {prefOpen && (
          <Dialog
            title={tx("Profile & preferences")}
            onClose={() => setPrefOpen(false)}
          >
            <div className="lg-form">
              <div className="lg-profile-line">
                <span className="lg-avatar">{member?.name[0]}</span>
                <div>
                  <strong>{member?.name}</strong>
                  <small>{member?.email}</small>
                </div>
              </div>
              <div className="lg-form-grid">
                <label>
                  {tx("Language")}
                  <select
                    value={lang}
                    onChange={(e) =>
                      void changePrefs({ language: e.target.value as Lang })
                    }
                  >
                    <option value="en">English</option>
                    <option value="ta">தமிழ்</option>
                  </select>
                </label>
                <label>
                  {tx("Appearance")}
                  <select
                    value={prefs.theme}
                    onChange={(e) =>
                      void changePrefs({
                        theme: e.target.value as Prefs["theme"],
                      })
                    }
                  >
                    <option value="system">{tx("System")}</option>
                    <option value="light">{tx("Light")}</option>
                    <option value="dark">{tx("Dark")}</option>
                  </select>
                </label>
              </div>
              <button className="lg-suggestion" onClick={() => go("account")}>
                <Settings2 size={17} />
                {tx("Account settings")}
                <ChevronRight size={15} />
              </button>
              <button
                className="lg-suggestion"
                disabled={busy}
                onClick={logout}
              >
                <LogOut size={17} />
                {tx("Sign out")}
              </button>
            </div>
          </Dialog>
        )}
        {toast && (
          <div className="lg-toast" role="status">
            <Check size={17} />
            {toast}
            <button aria-label="Dismiss message" onClick={() => setToast("")}>
              <X size={14} />
            </button>
          </div>
        )}
        {refreshing && data && (
          <span className="lg-refresh" role="status">
            {tx("Updating…")}
          </span>
        )}
      </div>
    </WorkspaceLanguage.Provider>
  );
}
