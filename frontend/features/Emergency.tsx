"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  HeartPulse,
  Phone,
  Plus,
  Pencil,
  LockKeyhole,
  UserRound,
  ShieldCheck,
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

type Card = {
  id: string;
  owner_id: string;
  name: string;
  phone: string;
  relationship: string;
  medical_info?: string;
  insurance_info?: string;
  notes?: string;
};
function CardForm({
  card,
  finish,
  cancel,
}: {
  card?: Card;
  finish: () => void;
  cancel: () => void;
}) {
  const t = useT();
  const { busy, run, notice } = useAction();
  function save(e: FormEvent<HTMLFormElement>) {
    const f = formValues(e);
    const data = Object.fromEntries(
      [
        "name",
        "phone",
        "relationship",
        "medical_info",
        "insurance_info",
        "notes",
      ].map((k) => [k, val(f, k)]),
    );
    void run(async () => {
      await api(
        "/emergency" + (card ? "/" + card.id : ""),
        json(card ? "PATCH" : "POST", data),
      );
      finish();
    });
  }
  return (
    <form className="sf-form" onSubmit={save}>
      {notice}
      <div className="sf-fields">
        <label>
          {t("Contact name", "தொடர்பு பெயர்")}
          <input
            name="name"
            required
            defaultValue={card?.name}
            maxLength={120}
          />
        </label>
        <label>
          {t("Phone number", "தொலைபேசி எண்")}
          <input
            name="phone"
            required
            type="tel"
            defaultValue={card?.phone}
            maxLength={40}
          />
        </label>
        <label>
          {t("Relationship", "உறவுமுறை")}
          <input
            name="relationship"
            defaultValue={card?.relationship}
            placeholder={t("e.g. Parent", "எ.கா. பெற்றோர்")}
          />
        </label>
      </div>
      <label>
        {t("Insurance details (optional)", "காப்பீட்டு விவரங்கள் (விரும்பினால்)")}
        <textarea
          name="insurance_info"
          defaultValue={card?.insurance_info}
          rows={2}
        />
      </label>
      <label>
        {t(
          "Emergency medical information (optional)",
          "அவசர மருத்துவத் தகவல் (விரும்பினால்)",
        )}
        <textarea
          name="medical_info"
          defaultValue={card?.medical_info}
          rows={2}
        />
      </label>
      <label>
        {t("Other notes (optional)", "பிற குறிப்புகள் (விரும்பினால்)")}
        <textarea name="notes" defaultValue={card?.notes} rows={2} />
      </label>
      <div className="sf-inline">
        <button disabled={busy} className="sf-primary">
          {t("Save card", "அட்டையைச் சேமி")}
        </button>
        <button type="button" className="sf-btn" onClick={cancel}>
          {t("Cancel", "ரத்து")}
        </button>
      </div>
    </form>
  );
}
function EmergencyAccess({ card, me }: { card: Card; me: Me }) {
  const t = useT();
  const members = useData<Member[]>("/family/members"),
    base = "/emergency/" + card.id;
  const shares = useData<{ user_id: string }[]>(base + "/shares");
  const { busy, run, notice } = useAction();
  const others = (members.data ?? []).filter((m) => m.id !== me.id);
  return (
    <div className="sf-subpanel">
      <h3>
        <ShieldCheck size={17} />
        {t("Card access", "அட்டை அணுகல்")}
      </h3>
      {notice}
      <DataState {...members} />
      <DataState {...shares} />
      {members.data &&
        shares.data &&
        (others.length > 0 ? (
          others.map((m) => {
            const granted = shares.data?.some((s) => s.user_id === m.id);
            return (
              <div key={m.id} className="sf-listrow">
                <UserRound size={17} />
                <div>
                  <strong>{m.name}</strong>
                  <small>{m.email}</small>
                </div>
                <button
                  className="sf-btn"
                  disabled={busy}
                  onClick={() =>
                    void run(
                      async () => {
                        await api(
                          base + "/share" + (granted ? "/" + m.id : ""),
                          granted
                            ? { method: "DELETE" }
                            : json("POST", { user_id: m.id }),
                        );
                        shares.reload();
                      },
                      granted
                        ? t("Access revoked.", "அணுகல் ரத்து செய்யப்பட்டது.")
                        : t("Access granted.", "அணுகல் வழங்கப்பட்டது."),
                    )
                  }
                >
                  {granted
                    ? t("Revoke access", "அணுகலை ரத்து செய்")
                    : t("Grant access", "அணுகலை வழங்கு")}
                </button>
              </div>
            );
          })
        ) : (
          <p>
            {t(
              "There are no other members in this workspace.",
              "இந்தப் பணியிடத்தில் வேறு உறுப்பினர்கள் இல்லை.",
            )}
          </p>
        ))}
    </div>
  );
}
export default function Emergency({ me }: { me: Me }) {
  const t = useT();
  const cards = useData<Card[]>("/emergency");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(""),
    [removing, setRemoving] = useState(""),
    [sharing, setSharing] = useState("");
  const { busy, run, notice } = useAction();
  const family =
    me.workspaces.find((w) => w.id === me.workspace_id)?.kind === "family";
  return (
    <>
      <PageTitle
        title={t("Emergency information", "அவசரத் தகவல்")}
        desc={t(
          "Keep important contacts, insurance details, and emergency notes together.",
          "முக்கிய தொடர்புகள், காப்பீட்டு விவரங்கள் மற்றும் அவசரக் குறிப்புகளை ஒன்றாக வைத்திருங்கள்.",
        )}
        action={
          me.role !== "viewer" && (
            <button className="sf-primary" onClick={() => setAdding(true)}>
              <Plus size={16} />
              {t("Add emergency card", "அவசர அட்டையைச் சேர்")}
            </button>
          )
        }
      />
      {notice}
      {adding && (
        <Panel
          title={t("New emergency card", "புதிய அவசர அட்டை")}
          icon={<HeartPulse size={20} />}
        >
          <CardForm
            cancel={() => setAdding(false)}
            finish={() => {
              setAdding(false);
              cards.reload();
            }}
          />
        </Panel>
      )}
      <DataState {...cards} />
      {cards.data?.length === 0 && (
        <Panel title={t("Emergency cards", "அவசர அட்டைகள்")}>
          <Empty title={t("No emergency cards yet", "இன்னும் அவசர அட்டைகள் இல்லை")}>
            {t(
              "Add a contact you would want to reach in an emergency.",
              "அவசர நேரத்தில் நீங்கள் தொடர்புகொள்ள விரும்பும் நபரைச் சேர்க்கவும்.",
            )}
          </Empty>
        </Panel>
      )}
      {cards.data?.map((card) => {
        const owner = card.owner_id === me.id && me.role !== "viewer";
        return (
          <Panel
            key={card.id}
            title={card.name}
            icon={<HeartPulse size={20} />}
          >
            {editing === card.id ? (
              <CardForm
                card={card}
                finish={() => {
                  setEditing("");
                  cards.reload();
                }}
                cancel={() => setEditing("")}
              />
            ) : (
              <>
                <div className="sf-row">
                  <p>{card.relationship}</p>
                  <a
                    className="sf-textbtn"
                    href={"tel:" + card.phone.replace(/[^\d+*#,;]/g, "")}
                  >
                    <Phone size={15} />
                    {card.phone}
                  </a>
                </div>
                <dl className="sf-dl">
                  {[
                    [t("Insurance", "காப்பீடு"), card.insurance_info],
                    [
                      t("Emergency medical information", "அவசர மருத்துவத் தகவல்"),
                      card.medical_info,
                    ],
                    [t("Notes", "குறிப்புகள்"), card.notes],
                  ].map(
                    ([key, v]) =>
                      v && (
                        <div key={key}>
                          <dt>{key}</dt>
                          <dd>{v}</dd>
                        </div>
                      ),
                  )}
                </dl>
                {owner && (
                  <div className="sf-inline">
                    <button
                      className="sf-btn"
                      onClick={() => setEditing(card.id)}
                    >
                      <Pencil size={14} />
                      {t("Edit", "திருத்து")}
                    </button>
                    {family && (
                      <button
                        className="sf-btn"
                        onClick={() =>
                          setSharing(sharing === card.id ? "" : card.id)
                        }
                      >
                        <LockKeyhole size={14} />
                        {t("Manage access", "அணுகலை நிர்வகி")}
                      </button>
                    )}
                    <button
                      className="sf-danger"
                      onClick={() => setRemoving(card.id)}
                    >
                      {t("Delete", "நீக்கு")}
                    </button>
                  </div>
                )}
                {owner && sharing === card.id && (
                  <EmergencyAccess me={me} card={card} />
                )}
                {owner && removing === card.id && (
                  <div className="sf-warning">
                    <p>
                      {t(
                        "Permanently delete this emergency card?",
                        "இந்த அவசர அட்டையை நிரந்தரமாக நீக்கவா?",
                      )}
                    </p>
                    <div className="sf-inline">
                      <button
                        className="sf-danger"
                        disabled={busy}
                        onClick={() =>
                          void run(
                            async () => {
                              await api("/emergency/" + card.id, {
                                method: "DELETE",
                              });
                              setRemoving("");
                              cards.reload();
                            },
                            t("Card deleted.", "அட்டை நீக்கப்பட்டது."),
                          )
                        }
                      >
                        {t("Confirm deletion", "நீக்குவதை உறுதிப்படுத்து")}
                      </button>
                      <button
                        className="sf-btn"
                        onClick={() => setRemoving("")}
                      >
                        {t("Cancel", "ரத்து")}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </Panel>
        );
      })}
    </>
  );
}
