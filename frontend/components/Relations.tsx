"use client";
import {useTranslate} from "./workspace-language";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { asMessage } from "./workspace-model";
import { ErrorNote } from "./workspace-ui";
type Option = { id: string; title: string };
export function ChecklistSelect({
  name,
  label,
  options,
  selected,
}: {
  name: string;
  label: string;
  options: Option[];
  selected: string[];
}) {
 const tx=useTranslate();
  if (!options.length) return null;
  return (
    <details className="lg-details lg-multi">
      <summary>{tx(label)}</summary>
      <div>
        {options.map((o) => (
          <label key={o.id}>
            <input
              name={name}
              value={o.id}
              type="checkbox"
              defaultChecked={selected.includes(o.id)}
            />
            {o.title}
          </label>
        ))}
      </div>
    </details>
  );
}
export function DocumentPicker({ selected = [] }: { selected?: string[] }) {
 const tx=useTranslate();
  const [items, setItems] = useState<Option[] | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    api<Option[]>("/documents")
      .then((v) => {
        if (live) setItems(v);
      })
      .catch((e) => {
        if (live) setError(asMessage(e));
      });
    return () => {
      live = false;
    };
  }, []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!items) return <small>{tx("Loading document links…")}</small>;
  return (
    <>
      <input type="hidden" name="document_links_loaded" value="yes" />
      <ChecklistSelect
        name="document_ids"
        label={tx("Link documents")}
        options={items}
        selected={selected}
      />
    </>
  );
}
export function Assignee({ selected }: { selected?: string }) {
 const tx=useTranslate();
  const [members, setMembers] = useState<{ id: string; name: string }[] | null>(
      null,
    ),
    [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    api<{ id: string; name: string }[]>("/family/members")
      .then((v) => {
        if (live) setMembers(v);
      })
      .catch((e) => {
        if (live) setErr(asMessage(e));
      });
    return () => {
      live = false;
    };
  }, []);
  if (err) return <ErrorNote>{err}</ErrorNote>;
  if (!members) return <small>{tx("Loading family members…")}</small>;
  return (
    <label>
      {tx("Assigned to")}
      <select name="assignee_id" defaultValue={selected || ""}>
        <option value="">{tx("Unassigned")}</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
    </label>
  );
}
