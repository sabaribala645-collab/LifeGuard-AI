"use client";

import { useData, DataState, Language, Me } from "./shared";
import Assistant from "./Assistant";
import Vault from "./Vault";
import Family, { Account } from "./Family";
import Emergency from "./Emergency";
import "./features.css";

type Section = "vault" | "assistant" | "family" | "account" | "emergency";
export default function SupportFeature({
  section,
  lang = "en",
}: {
  section: Section;
  lang?: string;
}) {
  const session = useData<Me>("/me");
  return (
    <Language.Provider value={lang}>
      <div className="sf-root" lang={lang}>
        <DataState {...session} />
        {session.data && (
          <div key={session.data.workspace_id}>
            {section === "vault" ? (
              <Vault me={session.data} />
            ) : section === "family" ? (
              <Family me={session.data} />
            ) : section === "account" ? (
              <Account me={session.data} />
            ) : section === "emergency" ? (
              <Emergency me={session.data} />
            ) : (
              <Assistant />
            )}
          </div>
        )}
      </div>
    </Language.Provider>
  );
}
