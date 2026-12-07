"""Authorized many-to-many relationships and acyclic preparation dependencies."""

from collections import defaultdict
from fastapi import HTTPException
from sqlalchemy import delete, or_, select
from .core import Workspace
from .engine_models import Activity, ActivityDocument, Dependency, Obligation, ObligationDocument
from .vault import Document, get_document, visible_docs

LINK_FIELDS = {"dependency_ids", "document_ids"}


def mapped_values(row, schema):
    return {key: getattr(row, key) for key in schema.model_fields if key not in LINK_FIELDS}


def extract_links(values):
    return {k: values.pop(k) for k in LINK_FIELDS if k in values}


def access_obligations(ctx):
    return select(Obligation.id).where(
        Obligation.workspace_id == ctx.workspace_id,
        or_(Obligation.owner_id == ctx.user_id, Obligation.visibility == "shared"),
    )


def docs_table(row):
    if isinstance(row, Activity):
        return ActivityDocument, ActivityDocument.activity_id
    return ObligationDocument, ObligationDocument.obligation_id


def maps(db, ctx, rows):
    output = defaultdict(lambda: dict(dependency_ids=[], document_ids=[]))
    if not rows:
        return output
    keys = [r.id for r in rows]
    table, column = docs_table(rows[0])
    docids = visible_docs(ctx).with_only_columns(Document.id)
    for parent, doc in db.execute(
        select(column, table.document_id).where(column.in_(keys), table.document_id.in_(docids))
    ):
        output[parent]["document_ids"].append(doc)
    if isinstance(rows[0], Obligation):
        for parent, child in db.execute(
            select(Dependency.obligation_id, Dependency.prerequisite_id).where(
                Dependency.obligation_id.in_(keys),
                Dependency.prerequisite_id.in_(access_obligations(ctx)),
            )
        ):
            output[parent]["dependency_ids"].append(child)
    return output


def replace(db, ctx, row, links):
    if not links:
        return
    if row.owner_id != ctx.user_id:
        raise HTTPException(403, "Only the owner can change linked records")
    table, column = docs_table(row)
    if "document_ids" in links:
        ids = set(links["document_ids"])
        if ids and row.visibility != "private":
            raise HTTPException(422, "Linked documents require a private record")
        for key in ids:
            get_document(db, ctx, key, True)
        db.execute(delete(table).where(column == row.id))
        db.add_all([table(**{column.key: row.id, "document_id": key}) for key in ids])
    if "dependency_ids" not in links:
        return
    # Serialize graph writes for this workspace so concurrent edge changes cannot introduce a cycle.
    db.scalar(select(Workspace.id).where(Workspace.id == ctx.workspace_id).with_for_update())
    ids = set(links["dependency_ids"])
    for key in ids:
        target = db.scalar(
            select(Obligation).where(Obligation.id == key, Obligation.id.in_(access_obligations(ctx)))
        )
        if not target:
            raise HTTPException(404, "Dependency unavailable")
        if row.visibility == "shared" and target.visibility != "shared":
            raise HTTPException(422, "Shared records require shared prerequisites")
    edges = defaultdict(set)
    for parent, child in db.execute(
        select(Dependency.obligation_id, Dependency.prerequisite_id)
        .join(Obligation, Obligation.id == Dependency.obligation_id)
        .where(Obligation.workspace_id == ctx.workspace_id)
    ):
        edges[parent].add(child)
    pending = list(ids)
    seen = set()
    while pending:
        key = pending.pop()
        if key == row.id:
            raise HTTPException(422, "Dependencies must be acyclic")
        if key not in seen:
            seen.add(key)
            pending.extend(edges[key] - seen)
    db.execute(delete(Dependency).where(Dependency.obligation_id == row.id))
    db.add_all([Dependency(obligation_id=row.id, prerequisite_id=key) for key in ids])
