"use client";
import { useState } from "react";
import { FamilyProfiles } from "@/components/CareRecords";
import ReminderSettings from "./ReminderSettings";
import { useRouter } from "next/navigation";
import {
  Users,
  UserRoundPlus,
  Plus,
  KeyRound,
  Shield,
  History,
  Mail,
  Download,
  Settings,
  LogOut,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  DataState,
  Empty,
  PageTitle,
  Panel,
  useT,
  formValues,
  json,
  val,
  useData,
  useAction,
  Me,
  Member,
} from "./shared";

type Invitation = { id: string; email: string; role: string; expires?: number };
type Event = { id: string; action: string; created?: number };
const roles = ["admin", "member", "viewer"];
function RoleSelect({
  role,
  allowAdmin,
}: {
  role: string;
  allowAdmin: boolean;
}) {
  const t = useT();
  return (
    <select
      name="role"
      defaultValue={role}
      aria-label={t("Workspace role", "பணியிடப் பங்கு")}
    >
      {roles.map(
        (r, i) =>
          (r !== "admin" || allowAdmin) && (
            <option key={r} value={r}>
              {
                [
                  t("Administrator", "நிர்வாகி"),
                  t("Member", "உறுப்பினர்"),
                  t("Viewer", "பார்வையாளர்"),
                ][i]
              }
            </option>
          ),
      )}
    </select>
  );
}
export default function Family({ me }: { me: Me }) {
  const t = useT();
  const current = me.workspaces.find((w) => w.id === me.workspace_id);
  const family = current?.kind === "family",
    manage = family && ["owner", "admin"].includes(me.role);
  const members = useData<Member[]>(family ? "/family/members" : null);
  const invitations = useData<Invitation[]>(
    manage ? "/family/invitations" : null,
  );
  const history = useData<Event[]>(family ? "/family/history" : null);
  const [token, setToken] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [removing, setRemoving] = useState("");
  const { busy, run, notice } = useAction();
  function reload() {
    members.reload();
    invitations.reload();
    history.reload();
  }
  async function change(path: string, data?: unknown) {
    await run(async () => {
      await api(path, json("POST", data));
      window.location.reload();
    });
  }
  return (
    <>
      <PageTitle
        title={t("Family workspace", "குடும்பப் பணியிடம்")}
        desc={t(
          "Manage household members, invitations, and shared responsibilities.",
          "குடும்ப உறுப்பினர்கள், அழைப்புகள் மற்றும் பகிரப்பட்ட பொறுப்புகளை நிர்வகிக்கவும்.",
        )}
      />
      {notice}
      <Panel
        title={t("Your workspaces", "உங்கள் பணியிடங்கள்")}
        icon={<Users size={20} />}
      >
        <div className="sf-stack">
          {me.workspaces.map((w) => (
            <div className="sf-listrow" key={w.id}>
              <span className="sf-avatar">{w.name.trim().slice(0, 1)}</span>
              <div>
                <strong>{w.name}</strong>
                <small>
                  {w.kind} · {w.role}
                </small>
              </div>
              {w.id === me.workspace_id ? (
                <span className="sf-pill">{t("Current", "தற்போதையது")}</span>
              ) : (
                <button
                  disabled={busy}
                  className="sf-btn"
                  onClick={() => void change("/workspaces/" + w.id + "/switch")}
                >
                  {t("Switch", "மாற்று")}
                </button>
              )}
            </div>
          ))}
        </div>
      </Panel>
      {family && (
        <Panel title={t("Members", "உறுப்பினர்கள்")} icon={<Users size={20} />}>
          <DataState {...members} />
          {members.data?.map((m) => (
            <div key={m.id} className="sf-member">
              <div className="sf-listrow">
                <span className="sf-avatar">
                  {(m.name || m.email).slice(0, 1)}
                </span>
                <div>
                  <strong>{m.name}</strong>
                  <small>
                    {m.email} · {m.role}
                  </small>
                </div>
              </div>
              {manage &&
                m.id !== me.id &&
                m.role !== "owner" &&
                (me.role === "owner" || m.role !== "admin") && (
                  <>
                    <form
                      className="sf-inline"
                      onSubmit={(e) => {
                        const f = formValues(e);
                        void run(
                          async () => {
                            await api(
                              "/family/members/" + m.id,
                              json("PATCH", { role: val(f, "role") }),
                            );
                            reload();
                          },
                          t("Role updated.", "பங்கு மாற்றப்பட்டது."),
                        );
                      }}
                    >
                      <RoleSelect
                        role={m.role}
                        allowAdmin={me.role === "owner"}
                      />
                      <button className="sf-btn" disabled={busy}>
                        {t("Save role", "பங்கைச் சேமி")}
                      </button>
                      <button
                        type="button"
                        className="sf-danger"
                        onClick={() => setRemoving(m.id)}
                      >
                        {t("Remove", "நீக்கு")}
                      </button>
                    </form>
                    {removing === m.id && (
                      <div className="sf-warning">
                        <p>
                          {t(
                            "Remove this member’s access to the workspace?",
                            "இந்த உறுப்பினரின் பணியிட அணுகலை நீக்க வேண்டுமா?",
                          )}
                        </p>
                        <button
                          className="sf-danger"
                          disabled={busy}
                          onClick={() =>
                            void run(
                              async () => {
                                await api("/family/members/" + m.id, {
                                  method: "DELETE",
                                });
                                setRemoving("");
                                reload();
                              },
                              t(
                                "Member access removed.",
                                "உறுப்பினர் அணுகல் நீக்கப்பட்டது.",
                              ),
                            )
                          }
                        >
                          {t("Confirm removal", "நீக்குவதை உறுதிப்படுத்து")}
                        </button>{" "}
                        <button
                          className="sf-btn"
                          onClick={() => setRemoving("")}
                        >
                          {t("Cancel", "ரத்து")}
                        </button>
                      </div>
                    )}
                  </>
                )}
            </div>
          ))}
        </Panel>
      )}
      {manage && (
        <Panel
          title={t("Invite a member", "உறுப்பினரை அழை")}
          icon={<UserRoundPlus size={20} />}
        >
          <form
            className="sf-form"
            onSubmit={(e) => {
              const f = formValues(e);
              setToken("");
              void run(async () => {
                const inv = await api<{ token: string }>(
                  "/family/invitations",
                  json("POST", {
                    email: val(f, "email"),
                    role: val(f, "role"),
                  }),
                );
                setToken(inv.token);
                reload();
              });
            }}
          >
            <div className="sf-fields">
              <label>
                {t("Email address", "மின்னஞ்சல் முகவரி")}
                <input required type="email" name="email" />
              </label>
              <label>
                {t("Role", "பங்கு")}
                <RoleSelect role="member" allowAdmin={me.role === "owner"} />
              </label>
            </div>
            <button className="sf-primary" disabled={busy}>
              {t("Create invitation", "அழைப்பை உருவாக்கு")}
            </button>
          </form>
          {token && (
            <div className="sf-subpanel" role="status">
              <label>
                {t(
                  "Share this invitation code privately with the invited person.",
                  "அழைக்கப்பட்ட நபருக்கு இந்தக் குறியீட்டைத் தனிப்பட்ட முறையில் பகிரவும்.",
                )}
                <input
                  readOnly
                  value={token}
                  onFocus={(e) => e.target.select()}
                />
              </label>
            </div>
          )}
          <h3>{t("Invitations", "அழைப்புகள்")}</h3>
          <DataState {...invitations} />
          {invitations.data?.length === 0 && (
            <p>{t("No pending invitations.", "நிலுவையில் அழைப்புகள் இல்லை.")}</p>
          )}
          {invitations.data?.map((inv) => (
            <div className="sf-listrow" key={inv.id}>
              <Mail size={17} />
              <div>
                <strong>{inv.email}</strong>
                <small>
                  {inv.role}
                  {inv.expires &&
                    " · " +
                      t("Expires", "காலாவதி") +
                      " " +
                      new Date(inv.expires * 1000).toLocaleString()}
                </small>
              </div>
              <button
                disabled={busy || (inv.role === "admin" && me.role !== "owner")}
                className="sf-btn"
                onClick={() =>
                  void run(
                    async () => {
                      await api("/family/invitations/" + inv.id, {
                        method: "DELETE",
                      });
                      setToken("");
                      reload();
                    },
                    t("Invitation revoked.", "அழைப்பு ரத்து செய்யப்பட்டது."),
                  )
                }
              >
                {t("Revoke", "ரத்து செய்")}
              </button>
            </div>
          ))}
        </Panel>
      )}
      {family && <FamilyProfiles key={me.workspace_id} />}
      {family && me.role !== "owner" && (
        <Panel
          title={t("Leave this workspace", "இந்தப் பணியிடத்திலிருந்து வெளியேறு")}
        >
          {leaving ? (
            <>
              <p>
                {t(
                  "Leaving removes your membership and access to shared records. You will return to your personal workspace.",
                  "வெளியேறினால் உறுப்பினர் நிலையும் பகிரப்பட்ட பதிவுகளின் அணுகலும் நீக்கப்படும். உங்கள் தனிப்பட்ட பணியிடத்திற்குத் திரும்புவீர்கள்.",
                )}
              </p>
              <div className="sf-inline">
                <button
                  disabled={busy}
                  className="sf-danger"
                  onClick={() =>
                    void run(async () => {
                      await api("/family/members/" + me.id, {
                        method: "DELETE",
                      });
                      window.location.reload();
                    })
                  }
                >
                  {t("Confirm leaving", "வெளியேறுவதை உறுதிப்படுத்து")}
                </button>
                <button className="sf-btn" onClick={() => setLeaving(false)}>
                  {t("Cancel", "ரத்து")}
                </button>
              </div>
            </>
          ) : (
            <button className="sf-btn" onClick={() => setLeaving(true)}>
              {t("Leave workspace", "பணியிடத்திலிருந்து வெளியேறு")}
            </button>
          )}
        </Panel>
      )}
      <div className="sf-columns">
        <Panel
          title={t("Create family workspace", "குடும்பப் பணியிடத்தை உருவாக்கு")}
          icon={<Plus size={18} />}
        >
          <form
            className="sf-form"
            onSubmit={(e) => {
              const f = formValues(e);
              void change("/workspaces", { name: val(f, "name") });
            }}
          >
            <label>
              {t("Workspace name", "பணியிடப் பெயர்")}
              <input
                name="name"
                required
                maxLength={100}
                placeholder={t("e.g. Our household", "எ.கா. எங்கள் குடும்பம்")}
              />
            </label>
            <button disabled={busy} className="sf-btn">
              {t("Create workspace", "பணியிடத்தை உருவாக்கு")}
            </button>
          </form>
        </Panel>
        <Panel
          title={t("Join with an invitation", "அழைப்புடன் சேர்")}
          icon={<KeyRound size={18} />}
        >
          <form
            className="sf-form"
            onSubmit={(e) => {
              const f = formValues(e);
              void change("/family/join", { token: val(f, "token") });
            }}
          >
            <label>
              {t("Invitation code", "அழைப்புக் குறியீடு")}
              <input autoComplete="off" required name="token" />
            </label>
            <button disabled={busy} className="sf-btn">
              {t("Join workspace", "பணியிடத்தில் சேர்")}
            </button>
          </form>
        </Panel>
      </div>
      {family && (
        <Panel
          title={t("Activity history", "செயல்பாட்டு வரலாறு")}
          icon={<History size={18} />}
        >
          <DataState {...history} />
          {history.data?.length === 0 && (
            <Empty title={t("No activity yet", "இதுவரை செயல்பாடுகள் இல்லை")} />
          )}
          <ul className="sf-source">
            {history.data?.map((ev, i) => (
              <li key={ev.id ?? i}>
                {ev.action}
                <small>
                  {ev.created && new Date(ev.created * 1000).toLocaleString()}
                </small>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
export function Account({ me }: { me: Me }) {
  const router = useRouter();
  const { run, busy, notice } = useAction();
  const t = useT();
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <PageTitle
        title={t("Account settings", "கணக்கு அமைப்புகள்")}
        desc={t(
          "Manage your sign-in, data export, and account.",
          "உங்கள் உள்நுழைவு, தரவு ஏற்றுமதி மற்றும் கணக்கை நிர்வகிக்கவும்.",
        )}
      />
      {notice}
      <Panel title={t("Profile", "சுயவிவரம்")} icon={<Settings size={19} />}>
        <div className="sf-listrow">
          <span className="sf-avatar">{me.name.slice(0, 1)}</span>
          <div>
            <strong>{me.name}</strong>
            <small>{me.email}</small>
          </div>
        </div>
        <button
          className="sf-btn"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await api("/auth/logout", { method: "POST" });
              router.replace("/");
              router.refresh();
            })
          }
        >
          <LogOut size={16} />
          {t("Sign out", "வெளியேறு")}
        </button>
      </Panel>
      <ReminderSettings />
      <Panel title={t("Your data", "உங்கள் தரவு")} icon={<Shield size={19} />}>
        <p>
          {t(
            "Download a JSON copy of your account records.",
            "உங்கள் கணக்குப் பதிவுகளின் JSON நகலைப் பதிவிறக்கவும்.",
          )}
        </p>
        <a
          className="sf-btn"
          href="/api/account/export"
          download="lifeguard-export.json"
        >
          <Download size={16} />
          {t("Export account data", "கணக்குத் தரவை ஏற்றுமதி செய்")}
        </a>
      </Panel>
      <Panel title={t("Delete account", "கணக்கை நீக்கு")}>
        <p>
          {t(
            "Deleting your account also deletes the family workspaces you own and their shared records. Access ends immediately. Stored originals awaiting removal are retried by the background worker. Export any records you want to keep first.",
            "உங்கள் கணக்கை நீக்கும்போது உங்களுக்குச் சொந்தமான குடும்பப் பணியிடங்களும் அவற்றின் பகிரப்பட்ட பதிவுகளும் நீக்கப்படும். அணுகல் உடனடியாக நிறுத்தப்படும். மீதமுள்ள அசல் கோப்புகளை நீக்கப் பின்னணி சேவை மீண்டும் முயலும். தேவைப்படும் பதிவுகளை முதலில் ஏற்றுமதி செய்யவும்.",
          )}
        </p>
        {!deleting ? (
          <button className="sf-danger" onClick={() => setDeleting(true)}>
            {t("Delete my account", "எனது கணக்கை நீக்கு")}
          </button>
        ) : (
          <form
            className="sf-form"
            onSubmit={(e) => {
              const f = formValues(e);
              void run(async () => {
                await api(
                  "/account",
                  json("DELETE", { password: String(f.get("password") ?? "") }),
                );
                router.replace("/");
                router.refresh();
              });
            }}
          >
            <label>
              {t(
                "Confirm your password (leave blank for a demo account)",
                "கடவுச்சொல்லை உறுதிப்படுத்தவும் (மாதிரிக் கணக்கிற்கு காலியாக விடவும்)",
              )}
              <input
                name="password"
                autoComplete="current-password"
                type="password"
              />
            </label>
            <label className="sf-check">
              <input required type="checkbox" />
              {t(
                "I understand this deletion is permanent.",
                "இந்த நீக்கம் நிரந்தரமானது என்பதைப் புரிந்துகொள்கிறேன்.",
              )}
            </label>
            <div className="sf-inline">
              <button className="sf-danger" disabled={busy}>
                {t("Permanently delete account", "கணக்கை நிரந்தரமாக நீக்கு")}
              </button>
              <button
                type="button"
                className="sf-btn"
                onClick={() => setDeleting(false)}
              >
                {t("Cancel", "ரத்து")}
              </button>
            </div>
          </form>
        )}
      </Panel>
    </>
  );
}
