"""Populate a demo vault with reviewed, metadata-only fictional documents."""
import hashlib

import pymupdf

from .core import uid
from .document_reader import inspect_bytes
from .vault import Document, Version


def seed_demo_documents(db, ctx, rows):
    for row in rows:
        if row.kind not in {"expiry", "warranty"} or not row.expiry_date:
            continue
        synthetic_title = row.title.replace(" renewal", "").replace(" premium", "")
        text = ["LifeGuard fictional demonstration document", synthetic_title,
                f"Expiry date: {row.expiry_date.isoformat()}"]
        if row.asset_id and "insurance" in synthetic_title.lower():
            text.append("Vehicle insurance")
        if row.amount is not None:
            text.append(f"Total amount: INR {row.amount:.2f}")
        with pymupdf.open() as pdf:
            pdf.new_page().insert_text((55, 95), "\n".join(text), fontsize=13)
            content = pdf.tobytes()
        extracted = inspect_bytes(content)["extraction"]
        extracted.pop("candidates", None)
        document = Document(id=uid(), owner_id=ctx.user_id, workspace_id=ctx.workspace_id,
                            title=synthetic_title, category=extracted["category"], tags=["Fictional demo"],
                            asset_id=row.asset_id, obligation_id=row.id, expiry_date=row.expiry_date, revision=1)
        db.add(document)
        db.flush()
        db.add(Version(owner_id=ctx.user_id, workspace_id=ctx.workspace_id, document_id=document.id, number=1,
                       filename=synthetic_title + ".pdf", mime="application/pdf", size=len(content),
                       digest=hashlib.sha256(content).hexdigest(), backend="local", blob_key=None,
                       extraction=extracted, confirmed=True,
                       reviewed_data={"title": synthetic_title, "issue_date": None, "expiry_date": row.expiry_date.isoformat()}))
        row.document_id = document.id
