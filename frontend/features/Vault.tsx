"use client";
import { useState } from "react";
import type { FormEvent } from "react";
import {
  FileText,
  FolderLock,
  HardDrive,
  Upload,
  CalendarDays,
  Search,
  Pencil,
  Download,
  ExternalLink,
  History,
  Users,
  X,
  ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  useT,
  formValues,
  val,
  useData,
  json,
  PageTitle,
  useAction,
  DataState,
  Empty,
  Panel,
  Me,
  Member,
  ShareControls,
} from "./shared";

type Extraction = {
  title?: string;
  issue_date?: string;
  expiry_date?: string;
  evidence?: string[];
  ambiguous_fields?: string[];
  amount?: string | number;
  currency?: string;
  confidence?: string;
};
type Version = {
  id: string;
  filename?: string;
  reviewed_data?: {
    title?: string;
    issue_date?: string;
    expiry_date?: string;
  } | null;
  retained: boolean;
  confirmed: boolean;
  extraction: Extraction;
  number?: number;
};
type Doc = {
  official_portal?: { url: string; label: string; checked_on: string } | null;
  id: string;
  owner_id: string;
  title: string;
  category: string;
  tags: string[];
  versions: Version[];
  asset_id: string | null;
  obligation_id: string | null;
  expiry_date: string | null;
  shared_with: string[];
};
type Asset = { id: string; name: string };
const money = (x: string | number | undefined) =>
  x === undefined || x === null ? "" : String(x);

function FileFields({
  assets,
  version,
}: {
  assets: Asset[];
  version: boolean;
}) {
  const t = useT();
  const [camera, setCamera] = useState(false);
  return (
    <>
      <label className="sf-check">
        <input
          type="checkbox"
          checked={camera}
          onChange={(event) => setCamera(event.target.checked)}
        />
        {t(
          "Use the camera on a supported device",
          "ஆதரிக்கும் சாதனத்தில் கேமராவைப் பயன்படுத்து",
        )}
      </label>
      <label>
        {t("PDF or image", "PDF அல்லது படம்")}
        <input
          type="file"
          required
          name="file"
          accept={
            camera
              ? "image/jpeg,image/png"
              : "application/pdf,image/png,image/jpeg"
          }
          capture={camera ? "environment" : undefined}
        />
      </label>
      {!version && (
        <>
          <label>
            {t("Document title", "ஆவணத்தின் தலைப்பு")}
            <input
              name="title"
              placeholder={t("e.g. Vehicle insurance", "எ.கா. வாகனக் காப்பீடு")}
              maxLength={160}
            />
          </label>
          <label>
            {t("Related asset", "தொடர்புடைய சொத்து")}
            <select name="asset_id" defaultValue="">
              <option value="">
                {t("No linked asset", "இணைக்கப்பட்ட சொத்து இல்லை")}
              </option>
              {assets.map((a) => (
                <option value={a.id} key={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label className="sf-check">
        <input name="allow_provider" type="checkbox" value="true" />
        {t(
          "Allow the configured AI provider to help interpret detected date labels.",
          "கண்டறியப்பட்ட தேதிகளின் பொருளை விளக்க கட்டமைக்கப்பட்ட AI வழங்குநருக்கு அனுமதி.",
        )}
      </label>
      <small>
        {t("PDF, PNG or JPEG up to 10 MiB.", "10 MiB வரை PDF, PNG அல்லது JPEG.")}
      </small>
      <label className="sf-check">
        <input type="checkbox" name="retain" defaultChecked />
        {t(
          "Keep the original file in my private vault",
          "அசல் கோப்பை எனது தனிப்பட்ட பெட்டகத்தில் சேமி",
        )}
      </label>
    </>
  );
}
export default function Vault({ me }: { me: Me }) {
  const t = useT();
  const documents = useData<Doc[]>("/documents");
  const assets = useData<Asset[]>("/assets");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const { busy, run, notice } = useAction();
  const items = documents.data ?? [];
  const selected = items.find((d) => d.id === selectedId);
  const visible = items.filter((d) =>
    [d.title, d.category, ...(d.tags ?? [])]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  function upload(e: FormEvent<HTMLFormElement>) {
    const f = formValues(e);
    f.set("retain", String(f.has("retain")));
    for (const field of ["title", "asset_id"])
      if (!val(f, field)) f.delete(field);
    void run(
      async () => {
        const doc = await api<Doc>("/documents", { method: "POST", body: f });
        setSelectedId(doc.id);
        setAdding(false);
        documents.reload();
      },
      t(
        "Document received. Review the extracted details below.",
        "ஆவணம் பெறப்பட்டது. பிரித்தெடுத்த விவரங்களை சரிபார்க்கவும்.",
      ),
    );
  }
  return (
    <>
      <PageTitle
        title={t("Document vault", "ஆவணப் பெட்டகம்")}
        desc={t(
          "Store documents, check extracted dates, and manage renewals.",
          "ஆவணங்களைச் சேமித்து, தேதிகளைச் சரிபார்த்து, புதுப்பிப்புகளை நிர்வகிக்கவும்.",
        )}
        action={
          me.role !== "viewer" && (
            <button className="sf-primary" onClick={() => setAdding(!adding)}>
              {adding ? <X size={17} /> : <Upload size={17} />}
              {adding
                ? t("Close", "மூடு")
                : t("Upload document", "ஆவணத்தைப் பதிவேற்று")}
            </button>
          )
        }
      />
      {notice}
      {adding && (
        <Panel
          icon={<Upload size={20} />}
          title={t("Upload a document", "ஆவணத்தைப் பதிவேற்று")}
        >
          <form className="sf-form" onSubmit={upload}>
            <FileFields assets={assets.data ?? []} version={false} />
            <button disabled={busy} className="sf-primary">
              {busy
                ? t("Processing…", "செயலாக்கப்படுகிறது…")
                : t("Upload and extract", "பதிவேற்றி விவரங்களைப் பிரித்தெடு")}
            </button>
          </form>
        </Panel>
      )}
      <div className="sf-panel">
        <div className="sf-row">
          <h2>
            <FolderLock size={20} />
            {t("Your documents", "உங்கள் ஆவணங்கள்")}
          </h2>
          <label className="sf-search">
            <Search size={16} />
            <input
              type="search"
              aria-label={t("Search documents", "ஆவணங்களைத் தேடு")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search documents", "ஆவணங்களைத் தேடு")}
            />
          </label>
        </div>
        <DataState {...documents} />
        {documents.data &&
          (visible.length ? (
            <div className="sf-docgrid">
              {visible.map((doc) => (
                <button
                  className={
                    "sf-doc " + (doc.id === selectedId ? "selected" : "")
                  }
                  key={doc.id}
                  onClick={() => setSelectedId(doc.id)}
                  aria-pressed={doc.id === selectedId}
                >
                  <span className="sf-file-icon">
                    <FileText size={24} />
                  </span>
                  <strong>{doc.title}</strong>
                  <small>{doc.category || t("Document", "ஆவணம்")}</small>
                  <span className="sf-meta">
                    <CalendarDays size={14} />
                    {doc.expiry_date ||
                      t(
                        "No confirmed expiry",
                        "காலாவதி தேதி உறுதிசெய்யப்படவில்லை",
                      )}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Empty
              title={
                search
                  ? t("No matching documents", "பொருந்தும் ஆவணங்கள் இல்லை")
                  : t("Your vault is empty", "உங்கள் பெட்டகம் காலியாக உள்ளது")
              }
            >
              {t(
                "PDFs and images you add appear here.",
                "நீங்கள் சேர்க்கும் PDF மற்றும் படங்கள் இங்கு தோன்றும்.",
              )}
            </Empty>
          ))}
      </div>
      {selected && (
        <DocumentDetails
          key={selected.id}
          doc={selected}
          me={me}
          assets={assets.data ?? []}
          refresh={documents.reload}
          close={() => setSelectedId(null)}
        />
      )}
    </>
  );
}
function DocumentDetails({
  doc,
  me,
  assets,
  refresh,
  close,
}: {
  doc: Doc;
  me: Me;
  assets: Asset[];
  refresh: () => void;
  close: () => void;
}) {
  const t = useT();
  const owner = doc.owner_id === me.id && me.role !== "viewer";
  const [tab, setTab] = useState<"versions" | "metadata" | "sharing">(
    "versions",
  );
  const members = useData<Member[]>(
    tab === "sharing" && owner ? "/family/members" : null,
  );
  const { busy, notice, run } = useAction();
  const [newVersion, setNewVersion] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const base = "/documents/" + doc.id;
  function saveMeta(e: FormEvent<HTMLFormElement>) {
    const f = formValues(e);
    void run(
      async () => {
        await api(
          base,
          json("PATCH", {
            title: val(f, "title"),
            category: val(f, "category"),
            tags: val(f, "tags")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          }),
        );
        refresh();
      },
      t("Details saved.", "விவரங்கள் சேமிக்கப்பட்டன."),
    );
  }
  return (
    <Panel title={doc.title} icon={<FileText size={20} />}>
      {owner && doc.official_portal?.url.startsWith("https://") && (
        <div className="sf-inline">
          <a
            href={doc.official_portal.url}
            target="_blank"
            rel="noreferrer"
            className="sf-textbtn"
          >
            <ExternalLink size={15} />
            {doc.official_portal.label}
          </a>
          <small>
            {t(
              "Official renewal portal checked",
              "அதிகாரப்பூர்வ புதுப்பித்தல் தளம் சரிபார்க்கப்பட்டது",
            )}{" "}
            · {doc.official_portal.checked_on}
          </small>
        </div>
      )}
      <div className="sf-tabs">
        {(
          [
            [
              "versions",
              t("Files and review", "கோப்புகளும் பரிசீலனையும்"),
              History,
            ],
            ["metadata", t("Details", "விவரங்கள்"), Pencil],
            ...(owner ? [["sharing", t("Sharing", "பகிர்வு"), Users]] : []),
          ] as const
        ).map(([id, label, Icon]) => {
          const I = Icon as typeof Users;
          return (
            <button
              key={id as string}
              aria-pressed={tab === id}
              onClick={() => setTab(id as typeof tab)}
            >
              <I size={15} />
              {label as string}
            </button>
          );
        })}
      </div>
      {notice}
      {tab === "versions" && (
        <>
          {owner && (
            <div className="sf-row">
              <p>
                {t(
                  "Review each new file before applying its dates.",
                  "தேதிகளைப் பயன்படுத்துவதற்கு முன் ஒவ்வொரு புதிய கோப்பையும் சரிபார்க்கவும்.",
                )}
              </p>
              <button
                className="sf-btn"
                onClick={() => setNewVersion(!newVersion)}
              >
                <Upload size={15} />
                {t("Add version", "பதிப்பைச் சேர்")}
              </button>
            </div>
          )}
          {newVersion && (
            <form
              className="sf-form sf-subpanel"
              onSubmit={(e) => {
                const f = formValues(e);
                f.set("retain", String(f.has("retain")));
                void run(
                  async () => {
                    await api(base + "/versions", { method: "POST", body: f });
                    setNewVersion(false);
                    refresh();
                  },
                  t("New version received.", "புதிய பதிப்பு பெறப்பட்டது."),
                );
              }}
            >
              <FileFields assets={[]} version />
              <button className="sf-primary" disabled={busy}>
                {t("Upload version", "பதிப்பைப் பதிவேற்று")}
              </button>
            </form>
          )}
          {doc.versions?.map((v, i) => (
            <div className="sf-version" key={v.id}>
              <div className="sf-row">
                <div>
                  <strong>
                    {t("Version", "பதிப்பு")}{" "}
                    {v.number ?? doc.versions.length - i}
                  </strong>
                  <p>{v.filename}</p>
                </div>
                <span className="sf-pill">
                  {v.confirmed
                    ? t("Confirmed", "உறுதிப்படுத்தப்பட்டது")
                    : t("Awaiting review", "பரிசீலனை தேவை")}
                </span>
              </div>
              {v.reviewed_data && (
                <dl className="sf-dl">
                  {[
                    [
                      t("Confirmed issue date", "உறுதிப்படுத்தப்பட்ட வழங்கிய தேதி"),
                      v.reviewed_data.issue_date,
                    ],
                    [
                      t(
                        "Confirmed expiry date",
                        "உறுதிப்படுத்தப்பட்ட காலாவதி தேதி",
                      ),
                      v.reviewed_data.expiry_date,
                    ],
                  ].map(
                    ([label, value]) =>
                      value && (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ),
                  )}
                </dl>
              )}
              {v.retained && (
                <div className="sf-inline">
                  <a
                    className="sf-textbtn"
                    target="_blank"
                    rel="noreferrer"
                    href={"/api" + base + "/versions/" + v.id + "/file"}
                  >
                    <ExternalLink size={14} />
                    {t("Preview", "முன்னோட்டம்")}
                  </a>
                  <a
                    className="sf-textbtn"
                    href={
                      "/api" +
                      base +
                      "/versions/" +
                      v.id +
                      "/file?download=true"
                    }
                  >
                    <Download size={14} />
                    {t("Download", "பதிவிறக்கு")}
                  </a>
                </div>
              )}
              {!v.retained && (
                <small>
                  <HardDrive size={14} />{" "}
                  {t("Original file discarded", "அசல் கோப்பு நீக்கப்பட்டது")}
                </small>
              )}
              {!v.confirmed && i === 0 && owner && (
                <Review
                  doc={doc}
                  version={v}
                  assets={assets}
                  refresh={refresh}
                />
              )}
            </div>
          ))}
        </>
      )}
      {tab === "metadata" &&
        (owner ? (
          <form className="sf-form" onSubmit={saveMeta}>
            <label>
              {t("Title", "தலைப்பு")}
              <input
                defaultValue={doc.title}
                name="title"
                required
                maxLength={160}
              />
            </label>
            <label>
              {t("Category", "வகை")}
              <input
                defaultValue={doc.category}
                name="category"
                required
                maxLength={40}
              />
            </label>
            <label>
              {t(
                "Tags, separated by commas",
                "குறிச்சொற்களை காற்புள்ளியால் பிரிக்கவும்",
              )}
              <input defaultValue={doc.tags?.join(", ")} name="tags" />
            </label>
            <div className="sf-inline">
              <button className="sf-primary" disabled={busy}>
                {t("Save details", "விவரங்களைச் சேமி")}
              </button>
              <button
                type="button"
                className="sf-danger"
                onClick={() => setConfirmDelete(!confirmDelete)}
              >
                {t("Delete document", "ஆவணத்தை நீக்கு")}
              </button>
            </div>
            {confirmDelete && (
              <div className="sf-warning">
                <p>
                  {t(
                    "Delete this document and its saved versions permanently?",
                    "இந்த ஆவணத்தையும் அதன் பதிப்புகளையும் நிரந்தரமாக நீக்க வேண்டுமா?",
                  )}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  className="sf-danger"
                  onClick={() =>
                    void run(async () => {
                      await api(base, { method: "DELETE" });
                      close();
                      refresh();
                    })
                  }
                >
                  {t("Confirm deletion", "நீக்குவதை உறுதிப்படுத்து")}
                </button>
              </div>
            )}
          </form>
        ) : (
          <p>
            {doc.category} · {doc.tags?.join(", ")}
          </p>
        ))}
      {tab === "sharing" && (
        <>
          <DataState {...members} />
          {members.data && (
            <ShareControls
              meId={me.id}
              ids={doc.shared_with ?? []}
              members={members.data}
              busy={busy}
              onSave={(ids) =>
                void run(
                  async () => {
                    await api(base + "/shares", json("PUT", { user_ids: ids }));
                    refresh();
                  },
                  t("Access updated.", "அணுகல் புதுப்பிக்கப்பட்டது."),
                )
              }
            />
          )}
        </>
      )}
    </Panel>
  );
}
function Review({
  doc,
  version,
  assets,
  refresh,
}: {
  doc: Doc;
  version: Version;
  assets: Asset[];
  refresh: () => void;
}) {
  const t = useT();
  const { busy, run, notice } = useAction();
  const [schedule, setSchedule] = useState(true);
  const x = version.extraction ?? {};
  function confirm(e: FormEvent<HTMLFormElement>) {
    const f = formValues(e);
    void run(
      async () => {
        await api(
          "/documents/" + doc.id + "/confirm",
          json("POST", {
            version_id: version.id,
            title: val(f, "title"),
            issue_date: val(f, "issue_date") || null,
            expiry_date: val(f, "expiry_date") || null,
            estimated_amount: val(f, "estimated_amount") || null,
            asset_id: val(f, "asset_id") || null,
            create_obligation: schedule,
          }),
        );
        refresh();
      },
      t("Review confirmed.", "பரிசீலனை உறுதிசெய்யப்பட்டது."),
    );
  }
  return (
    <form className="sf-form sf-subpanel" onSubmit={confirm}>
      <h3>
        <ShieldCheck size={17} />
        {t("Confirm extracted details", "பிரித்தெடுத்த விவரங்களை உறுதிப்படுத்து")}
      </h3>
      {doc.obligation_id && doc.expiry_date && (
        <p>
          {t(
            "Previous confirmed expiry",
            "முந்தைய உறுதிப்படுத்தப்பட்ட காலாவதி தேதி",
          )}{" "}
          · {doc.expiry_date}
        </p>
      )}
      {x.confidence && (
        <small>
          {t("Extraction confidence", "பிரித்தெடுப்பு நம்பிக்கை")} ·{" "}
          {x.confidence.replaceAll("_", " ")}
        </small>
      )}
      {x.evidence?.length ? (
        <details>
          <summary>{t("Source evidence", "மூல ஆதாரம்")}</summary>
          <ul>
            {x.evidence.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {x.ambiguous_fields?.length ? (
        <p className="sf-warning">
          {t("Check these fields", "இந்தப் புலங்களைச் சரிபார்க்கவும்")} ·{" "}
          {x.ambiguous_fields.join(", ")}
        </p>
      ) : null}
      <div className="sf-fields">
        <label>
          {t("Document title", "ஆவணத் தலைப்பு")}
          <input name="title" defaultValue={doc.title} required />
        </label>
        <label>
          {t("Related asset", "தொடர்புடைய சொத்து")}
          <select name="asset_id" defaultValue={doc.asset_id ?? ""}>
            <option value="">{t("None", "இல்லை")}</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Issue date", "வழங்கிய தேதி")}
          <input
            name="issue_date"
            type="date"
            defaultValue={x.issue_date ?? ""}
          />
        </label>
        <label>
          {t("Expiry date", "காலாவதி தேதி")}
          <input
            name="expiry_date"
            type="date"
            required={schedule}
            defaultValue={x.expiry_date ?? ""}
          />
        </label>
        <label>
          {t("Estimated renewal cost (₹)", "மதிப்பிடப்பட்ட புதுப்பித்தல் செலவு (₹)")}
          <input
            type="number"
            step="0.01"
            min="0"
            name="estimated_amount"
            defaultValue={money(x.amount)}
          />
        </label>
      </div>
      <label className="sf-check">
        <input
          type="checkbox"
          disabled={!!doc.obligation_id}
          checked={schedule}
          onChange={(e) => setSchedule(e.target.checked)}
        />
        {doc.obligation_id
          ? t(
              "Complete the previous renewal and schedule the next expiry",
              "முந்தைய புதுப்பிப்பை முடித்து அடுத்த காலாவதியைத் திட்டமிடு",
            )
          : t(
              "Create a renewal responsibility for this expiry",
              "இந்தத் தேதிக்கு புதுப்பிப்புப் பொறுப்பை உருவாக்கு",
            )}
      </label>
      {notice}
      <button className="sf-primary" disabled={busy}>
        {t("Confirm details", "விவரங்களை உறுதிப்படுத்து")}
      </button>
    </form>
  );
}
