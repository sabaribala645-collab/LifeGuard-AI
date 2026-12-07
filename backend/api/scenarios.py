"""Read-only comparisons over the current user's visible records."""
from datetime import date
from decimal import Decimal
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from .core import Context, get_context, get_db
from .engine import INACTIVE, financial_summary, list_visible, lookup, month_bounds
from .engine_models import Asset, Obligation

router = APIRouter(prefix="/scenarios", tags=["scenarios"])


class Travel(BaseModel):
    model_config = ConfigDict(extra="forbid")
    asset_id: str
    start_date: date
    end_date: date


class Cashflow(BaseModel):
    model_config = ConfigDict(extra="forbid")
    scenario: Literal["new_emi", "delayed_refund"]
    month: str = Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    opening_balance: Decimal = Field(default=0, max_digits=14, decimal_places=2)
    instalment: Decimal = Field(default=0, ge=0, max_digits=14, decimal_places=2)
    recovery_id: str | None = None
    proposed_receipt: date | None = None


@router.post("/travel")
def travel(body: Travel, db: Session = Depends(get_db), ctx: Context = Depends(get_context)):
    if body.end_date < body.start_date:
        raise HTTPException(422, "The trip must end on or after the start date")
    asset = lookup(db, ctx, Asset, body.asset_id)
    items = []
    for row in list_visible(db, ctx, Obligation):
        if row.asset_id != asset.id or row.status in INACTIVE or row.kind not in {"expiry", "maintenance", "warranty"}:
            continue
        outcome = "unknown"
        when = row.due_date if row.kind == "maintenance" else row.expiry_date
        if when is not None:
            if row.kind == "maintenance":
                outcome = "service_due" if when <= body.end_date else "after_trip"
            elif when < body.start_date:
                outcome = "expires_before"
            elif when < body.end_date:
                outcome = "expires_during"
            else:
                outcome = "covers_dates"
        items.append({"id": row.id, "title": row.title, "date": when, "outcome": outcome})
    return {"asset": asset.name, "start_date": body.start_date, "end_date": body.end_date,
            "items": items, "assumption": "Compares recorded dates for this asset. An expiry date is treated as valid through that day."}


@router.post("/cashflow")
def cashflow(body: Cashflow, db: Session = Depends(get_db), ctx: Context = Depends(get_context)):
    start, end = month_bounds(body.month)
    baseline = financial_summary(db, ctx, body.month, opening=body.opening_balance)["projected_balance"]
    if body.scenario == "new_emi":
        if body.instalment <= 0:
            raise HTTPException(422, "Enter a positive monthly instalment")
        return {"baseline": baseline, "original_plan": baseline, "proposed_plan": baseline - body.instalment,
                "difference": -body.instalment, "currency": "INR",
                "assumption": "One additional instalment falls in the selected month. The recorded budget remains unchanged."}
    if not body.recovery_id or not body.proposed_receipt:
        raise HTTPException(422, "Choose a pending recovery and a proposed receipt date")
    row = lookup(db, ctx, Obligation, body.recovery_id)
    if row.kind != "recovery" or row.status in INACTIVE or row.amount is None or not row.due_date:
        raise HTTPException(422, "This recovery needs an open balance and a recorded expected receipt date")
    if body.proposed_receipt < row.due_date:
        raise HTTPException(422, "The delayed date must be on or after the expected date")
    balance = row.amount - (row.confirmed_amount or Decimal(0))
    original = baseline + (balance if start <= row.due_date <= end else 0)
    proposed = baseline + (balance if start <= body.proposed_receipt <= end else 0)
    return {"baseline": baseline, "original_plan": original, "proposed_plan": proposed,
            "difference": proposed - original, "currency": "INR", "recovery": row.title,
            "assumption": "Both scenarios assume the remaining balance is received in full on the specified date. The recorded projection excludes pending money."}
