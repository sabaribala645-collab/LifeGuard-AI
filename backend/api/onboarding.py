"""Save confirmed onboarding choices and reminders in a single transaction."""
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from .core import Context, Preference, User, Workspace, get_db, require_write
from .engine import insert_obligation
from .engine_schema import ObligationInput

router = APIRouter(tags=["onboarding"])
TOPICS = {
    "Documents": ("Review driving licence expiry", "expiry"),
    "Vehicles": ("Schedule vehicle maintenance", "maintenance"),
    "Insurance": ("Review insurance renewal", "expiry"),
    "Financial commitments": ("Check monthly payment", "bill"),
    "Subscriptions": ("Review subscription renewal", "subscription"),
    "Family responsibilities": ("Review household responsibilities", "custom"),
    "Upcoming travel": ("Prepare travel documents", "preparation"),
}

TAMIL_TITLES = {
    "Documents": "ஓட்டுநர் உரிமக் காலாவதியைச் சரிபார்",
    "Vehicles": "வாகனப் பராமரிப்பைத் திட்டமிடு",
    "Insurance": "காப்பீட்டுப் புதுப்பிப்பைச் சரிபார்",
    "Financial commitments": "மாதக் கட்டணத்தைச் சரிபார்",
    "Subscriptions": "சந்தாப் புதுப்பிப்பைச் சரிபார்",
    "Family responsibilities": "குடும்பப் பொறுப்புகளைச் சரிபார்",
    "Upcoming travel": "பயண ஆவணங்களைத் தயார் செய்",
}


class Choices(BaseModel):
    model_config = ConfigDict(extra="forbid")
    topics: list[str] = Field(max_length=len(TOPICS))
    reminders: dict[str, date] = Field(max_length=len(TOPICS))


@router.post("/onboarding")
def onboard(body: Choices, db: Session = Depends(get_db), ctx: Context = Depends(require_write)):
    workspace = db.get(Workspace, ctx.workspace_id)
    if workspace.kind != "personal" or workspace.owner_id != ctx.user_id:
        raise HTTPException(403, "Open your personal workspace to complete onboarding")
    topics = set(body.topics)
    if topics - TOPICS.keys() or body.reminders.keys() - topics:
        raise HTTPException(422, "Choose a listed topic before confirming a reminder")
    db.scalar(select(User).where(User.id == ctx.user_id).with_for_update())
    pref = db.get(Preference, ctx.user_id)
    if pref and pref.onboarding_complete:
        return {"complete": True}
    if not pref:
        pref = Preference(user_id=ctx.user_id)
        db.add(pref)
    for topic, due_date in body.reminders.items():
        title, kind = TOPICS[topic]
        if pref.language == "ta":
            title = TAMIL_TITLES[topic]
        fields = ObligationInput(title=title, kind=kind, due_date=due_date, category=topic)
        insert_obligation(db, ctx, {**fields.model_dump(), "source": "confirmed onboarding suggestion"})
    pref.onboarding_topics = list(dict.fromkeys(body.topics))
    pref.onboarding_complete = True
    db.commit()
    return {"complete": True}
