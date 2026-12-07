"use client";
import { Bell } from "lucide-react";
import { api } from "@/lib/api";
import {
  DataState,
  Panel,
  formValues,
  json,
  useAction,
  useData,
  useT,
  val,
} from "./shared";

type Preferences = {
  hour: number;
  quiet_start: number;
  quiet_end: number;
  email_enabled: boolean;
  push_enabled: boolean;
  receive_assignments: boolean;
  escalate_assignments: boolean;
  email_available: boolean;
  push_available: boolean;
  push_public_key: string | null;
};
function publicKey(key: string) {
  const base64 = key.replaceAll("-", "+").replaceAll("_", "/");
  return Uint8Array.from(
    atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4)),
    (char) => char.charCodeAt(0),
  );
}
function Hours({
  name,
  label,
  value,
}: {
  name: string;
  label: string;
  value: number;
}) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={value}>
        {Array.from({ length: 24 }, (_, hour) => (
          <option value={hour} key={hour}>
            {String(hour).padStart(2, "0")}:00
          </option>
        ))}
      </select>
    </label>
  );
}
export default function ReminderSettings() {
  const t = useT();
  const prefs = useData<Preferences>("/notification-preferences");
  const general = useData<{ timezone: string }>("/preferences");
  const { run, busy, notice } = useAction();
  const settings = prefs.data;
  async function enablePush(p: Preferences) {
    if (
      !p.push_public_key ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    )
      throw Error(
        t(
          "This browser cannot receive push reminders.",
          "இந்த உலாவியால் உந்துதல் நினைவூட்டல்களைப் பெற இயலாது.",
        ),
      );
    const permission = await Notification.requestPermission();
    if (permission !== "granted")
      throw Error(
        t(
          "Allow notifications in the browser to receive push reminders.",
          "உந்துதல் நினைவூட்டல்களுக்கு உலாவியில் அறிவிப்புகளை அனுமதிக்கவும்.",
        ),
      );
    await navigator.serviceWorker.register("/sw.js");
    const worker = await navigator.serviceWorker.ready;
    const current = await worker.pushManager.getSubscription();
    const device =
      current ??
      (await worker.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: publicKey(p.push_public_key),
      }));
    await api("/push-devices", json("POST", device.toJSON()));
    await api("/notification-preferences", json("PUT", { push_enabled: true }));
  }
  return (
    <Panel
      title={t("Reminders and delivery", "நினைவூட்டல்களும் அனுப்புதலும்")}
      icon={<Bell size={19} />}
    >
      {notice}
      <DataState {...general} />
      {general.data && (
        <form
          className="sf-form"
          onSubmit={(e) => {
            const f = formValues(e);
            void run(
              async () => {
                await api(
                  "/preferences",
                  json("PATCH", { timezone: val(f, "timezone") }),
                );
                general.reload();
              },
              t("Time zone saved.", "நேர மண்டலம் சேமிக்கப்பட்டது."),
            );
          }}
        >
          <label>
            {t("Time zone", "நேர மண்டலம்")}
            <input
              name="timezone"
              list="sf-zones"
              required
              maxLength={80}
              defaultValue={general.data.timezone}
            />
            <datalist id="sf-zones">
              {[
                "Asia/Kolkata",
                "Asia/Dubai",
                "Asia/Singapore",
                "Europe/London",
                "America/New_York",
                "America/Los_Angeles",
                "Australia/Sydney",
                "UTC",
              ].map((zone) => (
                <option value={zone} key={zone} />
              ))}
            </datalist>
          </label>
          <button className="sf-btn" disabled={busy}>
            {t("Save time zone", "நேர மண்டலத்தைச் சேமி")}
          </button>
        </form>
      )}
      <DataState {...prefs} />
      {settings && (
        <>
          <form
            className="sf-form sf-subpanel"
            onSubmit={(e) => {
              const f = formValues(e);
              void run(
                async () => {
                  await api(
                    "/notification-preferences",
                    json("PUT", {
                      hour: Number(val(f, "hour")),
                      quiet_start: Number(val(f, "quiet_start")),
                      quiet_end: Number(val(f, "quiet_end")),
                      email_enabled: f.has("email_enabled"),
                      receive_assignments: f.has("receive_assignments"),
                      escalate_assignments: f.has("escalate_assignments"),
                    }),
                  );
                  prefs.reload();
                },
                t(
                  "Reminder preferences saved.",
                  "நினைவூட்டல் விருப்பங்கள் சேமிக்கப்பட்டன.",
                ),
              );
            }}
          >
            <div className="sf-fields">
              <Hours
                name="hour"
                value={settings.hour}
                label={t("Preferred delivery hour", "விருப்பமான அறிவிப்பு நேரம்")}
              />
              <Hours
                name="quiet_start"
                value={settings.quiet_start}
                label={t("Quiet hours begin", "அமைதி நேரம் தொடக்கம்")}
              />
              <Hours
                name="quiet_end"
                value={settings.quiet_end}
                label={t("Quiet hours end", "அமைதி நேரம் முடிவு")}
              />
            </div>
            <label className="sf-check">
              <input
                type="checkbox"
                name="email_enabled"
                defaultChecked={settings.email_enabled}
                disabled={!settings.email_available}
              />
              {settings.email_available
                ? t("Email me reminders", "நினைவூட்டல்களை மின்னஞ்சலில் அனுப்பு")
                : t(
                    "Email reminders require a configured mail provider.",
                    "மின்னஞ்சல் நினைவூட்டல்களுக்கு மின்னஞ்சல் வழங்குநர் தேவை.",
                  )}
            </label>
            <label className="sf-check">
              <input
                type="checkbox"
                name="receive_assignments"
                defaultChecked={settings.receive_assignments}
              />
              {t(
                "Receive reminders for shared responsibilities assigned to me",
                "எனக்கு ஒதுக்கப்பட்ட பகிரப்பட்ட பொறுப்புகளுக்கு நினைவூட்டல்களைப் பெறுக",
              )}
            </label>
            <label className="sf-check">
              <input
                type="checkbox"
                name="escalate_assignments"
                defaultChecked={settings.escalate_assignments}
              />
              {t(
                "Allow reminders to reach the family member assigned to my shared responsibility",
                "எனது பகிரப்பட்ட பொறுப்புக்கு ஒதுக்கப்பட்ட உறுப்பினருக்கு நினைவூட்டல்களை அனுப்ப அனுமதி",
              )}
            </label>
            <button disabled={busy} className="sf-primary">
              {t("Save reminder preferences", "நினைவூட்டல் விருப்பங்களைச் சேமி")}
            </button>
          </form>
          <div className="sf-subpanel">
            <h3>{t("Browser push", "உலாவி அறிவிப்புகள்")}</h3>
            <p>
              {settings.push_enabled
                ? t(
                    "Push reminders are enabled for this account.",
                    "இந்தக் கணக்கில் உந்துதல் நினைவூட்டல்கள் செயல்படுத்தப்பட்டுள்ளன.",
                  )
                : settings.push_available
                  ? t(
                      "Enable this browser to receive reminder notifications.",
                      "நினைவூட்டல் அறிவிப்புகளைப் பெற இந்த உலாவியை இயக்கவும்.",
                    )
                  : t(
                      "Push reminders require a configured delivery provider.",
                      "உந்துதல் நினைவூட்டல்களுக்கு அனுப்புதல் வழங்குநர் தேவை.",
                    )}
            </p>
            {settings.push_available && (
              <button
                className="sf-btn"
                disabled={busy}
                onClick={() =>
                  void run(
                    async () => {
                      await enablePush(settings);
                      prefs.reload();
                    },
                    t(
                      "This browser is registered for reminders.",
                      "இந்த உலாவி நினைவூட்டல்களுக்குப் பதிவு செய்யப்பட்டது.",
                    ),
                  )
                }
              >
                {t("Enable this browser", "இந்த உலாவியில் இயக்கு")}
              </button>
            )}{" "}
            {settings.push_enabled && (
              <button
                className="sf-btn"
                disabled={busy}
                onClick={() =>
                  void run(
                    async () => {
                      await api(
                        "/notification-preferences",
                        json("PUT", { push_enabled: false }),
                      );
                      prefs.reload();
                    },
                    t(
                      "Push reminders disabled.",
                      "உந்துதல் நினைவூட்டல்கள் முடக்கப்பட்டன.",
                    ),
                  )
                }
              >
                {t("Disable push reminders", "உந்துதல் நினைவூட்டல்களை முடக்கு")}
              </button>
            )}
          </div>
        </>
      )}
    </Panel>
  );
}
