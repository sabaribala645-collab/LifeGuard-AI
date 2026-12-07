"""Read-only assistant. The model can select an intent; all answers come from authorized records."""
import calendar
import re
from datetime import date, timedelta
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from .ai_providers import structured
from .core import Context, get_context, get_db
from .engine import Activity, EXPENSE, INACTIVE, Obligation, deadline, list_visible, today
from .vault import visible_docs
from sqlalchemy.orm import Session

router = APIRouter(tags=["Personal assistant"])
Intent = Literal["agenda", "expiry", "finance", "readiness", "subscription", "recovery", "follow_up", "maintenance", "family", "unknown"]


class Choice(BaseModel):
    intent: Intent


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=500, pattern=r"\S")
    allow_provider: bool = False
    locale: Literal["en", "ta"] | None = None


def classify(q):
    patterns = [
        ("follow_up", r"வரைவு|மின்னஞ்சல்|draft|follow[ -]?up|email"),
        ("recovery", r"திரும்பப் பெற|திரும்ப பெற|திரும்ப வர|திரும்பக் கிடைக்க|திருப்பித்தர|ரீஃபண்ட்|refund|recover|reimburse|cashback"),
        ("readiness", r"பயண|தயார்நிலை|trip|travel|read(y|iness)|journey"),
        ("subscription", r"சந்தா|subscri|free trial"),
        ("maintenance", r"பராமரிப்பு|சர்வீஸ்|maintenan|servic"),
        ("finance", r"எவ்வளவு|செலவு|பணம்|நிதி|கட்டணம்|தவணை|money|commitment|how much|spend|budget|expense|cash ?flow|bill|payment"),
        ("expiry", r"காலாவதி|ஆவண|புதுப்பி|expir|document|renew"),
        ("family", r"குடும்ப|family|household|assigned"),
        ("agenda", r"இன்ற|நாளை|வாரம்|பொறுப்பு|கவனிக்க|today|tomorrow|week|priorit|take care|responsibilit|upcoming|due|attention"),
    ]
    return next((intent for intent, pattern in patterns if re.search(pattern, q, re.I)), "unknown")


def date_window(q, current, intent):
    month_end = date(current.year, current.month, calendar.monthrange(current.year, current.month)[1])
    if "next month" in q or "அடுத்த மாத" in q:
        start = month_end + timedelta(days=1)
        return start, start.replace(day=calendar.monthrange(start.year, start.month)[1]), "next month"
    if "this month" in q or "இந்த மாத" in q or intent == "finance":
        return current.replace(day=1), month_end, "this month"
    if "tomorrow" in q or "நாளை" in q:
        return current + timedelta(days=1), current + timedelta(days=1), "tomorrow"
    if "today" in q or "இன்ற" in q:
        return date.min, current, "due today or overdue"
    if "overdue" in q or "late" in q or "delay" in q or "தாமத" in q or "கடந்த" in q:
        return date.min, current - timedelta(days=1), "overdue"
    return date.min, current + timedelta(days=30), "overdue or due within 30 days"


def source(row, kind=None):
    return {"id": row.id, "title": getattr(row, "title", None) or row.name, "kind": kind or "obligation"}


def answer(db, ctx, question, intent, provider, locale=None):
    tamil = locale == "ta" or (not locale and bool(re.search(r"[஀-௿]", question)))
    current = today()
    q = question.casefold()
    start, end, label = date_window(q, current, intent)
    periods = {"next month": "அடுத்த மாதம்", "this month": "இந்த மாதம்", "tomorrow": "நாளை",
               "due today or overdue": "இன்றைக்குள்", "overdue": "கெடு கடந்தவை",
               "overdue or due within 30 days": "கெடு கடந்தவை அல்லது அடுத்த 30 நாட்களுக்குள் வருபவை"}
    sources, notes = [], []
    rows = [r for r in list_visible(db, ctx, Obligation) if r.status not in INACTIVE]
    if intent == "unknown":
        message = "I can check your agenda, expiry dates, monthly commitments, subscriptions, refunds or activity readiness. Which would you like to review?"
        if tamil:
            message = "இன்றைய பொறுப்புகள், காலாவதியாகும் ஆவணங்கள், மாதச் செலவுகள், சந்தாக்கள், திரும்பப் பெற வேண்டிய பணம் அல்லது பயணத் தயார்நிலை பற்றி கேளுங்கள்."
    elif intent == "readiness":
        from .engine import findings
        activities = [a for a in list_visible(db, ctx, Activity) if a.end_date >= current]
        activities.sort(key=lambda a: a.start_date)
        preferred = [a for a in activities if a.name.casefold() in q or a.category.casefold() in q]
        selected = (preferred or activities)[:1]
        if selected:
            activity = selected[0]
            relevant = [f for f in findings(db, ctx) if activity.id in f.get("affected_records", []) or f.get("activity_id") == activity.id]
            sources = [source(activity, "activity")]
            if relevant:
                message = f"{activity.name} has {len(relevant)} recorded finding(s). " + " ".join(f["explanation"] for f in relevant[:3])
            else:
                message = f"No conflicts were found in the records linked to {activity.name}."
            if tamil:
                message = f"{activity.name} — பதிவுகளில் {len(relevant)} கவனிக்க வேண்டிய விஷயங்கள் உள்ளன."
                types = {"expiry_conflict": "ஆவணத்தின் காலாவதி தேதி பயணத்துடன் முரண்படுகிறது",
                         "maintenance_due": "பயணத்திற்கு முன் பராமரிப்பு செய்ய வேண்டும்",
                         "missing_expiry": "காலாவதி தேதியை உறுதிப்படுத்த வேண்டும்",
                         "unconfirmed_requirement": "ஒரு தேவை இன்னும் உறுதிப்படுத்தப்படவில்லை",
                         "activity_budget": "பதிவான நிதி போதாமல் இருக்கலாம்",
                         "missing_information": "தயாரிப்பு பதிவுகள் தேவை"}
                message += " " + " · ".join(types.get(f["type"], "விவரங்களைச் சரிபார்க்கவும்") for f in relevant[:3])
            notes = ["Readiness covers recorded dates and requirements only. Check the applicable official requirements."]
        else:
            message = "தேதிகள் மற்றும் தொடர்புடைய சொத்துகளுடன் புதிய நிகழ்வைப் பதிவிடுங்கள்." if tamil else "Add an upcoming activity with dates and related assets to check readiness."
        if tamil:
            notes = ["பதிவிடப்பட்ட தேதிகள் மற்றும் தேவைகளின் அடிப்படையில் கணக்கிடப்பட்டது. அதிகாரப்பூர்வ விதிகளைச் சரிபார்க்கவும்."]
    elif intent == "expiry":
        documents = [d for d in db.scalars(visible_docs(ctx)) if d.expiry_date and start <= d.expiry_date <= end]
        records = [(d.expiry_date, d, "document") for d in documents]
        linked = {d.obligation_id for d in documents}
        records += [(r.expiry_date or deadline(r), r, "obligation") for r in rows if r.kind in {"expiry", "warranty"} and r.id not in linked
                    and (r.expiry_date or deadline(r)) and start <= (r.expiry_date or deadline(r)) <= end]
        records.sort(key=lambda x: (x[0], x[1].title))
        sources = [source(row, kind) for _, row, kind in records[:12]]
        message = f"{len(records)} recorded expiry date(s) {label}."
        if tamil:
            message = f"{periods[label]}: பதிவான காலாவதி தேதிகள் {len(records)}."
        if records:
            message += (" முதலில்: " if tamil else " First up: ") + ", ".join(f"{r.title} ({d.isoformat()})" for d, r, _ in records[:4]) + "."
        notes = ["உறுதிசெய்த ஆவணத் தேதிகளும் செயலில் உள்ள பொறுப்புகளும் சேர்க்கப்பட்டுள்ளன." if tamil else "Only confirmed document dates and active responsibilities are included."]
    else:
        group = {"recovery": {"recovery"}, "follow_up": {"recovery"}, "subscription": {"subscription"}, "maintenance": {"maintenance"}, "finance": EXPENSE}.get(intent)
        if intent == "family":
            rows = [r for r in rows if r.visibility == "shared"]
        if group:
            rows = [r for r in rows if r.kind in group]
        selected = sorted((r for r in rows if deadline(r) and start <= deadline(r) <= end), key=lambda r: (deadline(r), r.title))
        sources = [source(r) for r in selected[:12]]
        if intent == "finance":
            from .engine import financial_summary
            month = end.strftime("%Y-%m")
            report = financial_summary(db, ctx, month)
            message = f"Your recorded commitments for {month} total ₹{report['commitments']:,.2f}."
            sources = [{"id": item["id"], "title": item["title"], "kind": "obligation"}
                       for item in report["items"] if item["kind"] in EXPENSE][:12]
            notes = report["assumptions"]
            if tamil:
                message = f"{month} மாதத்திற்கான பதிவுசெய்யப்பட்ட செலவுகள் ₹{report['commitments']:,.2f}."
                notes = ["மாதத் தொடக்க இருப்பு பயன்படுத்தப்படுகிறது.", "எதிர்பார்க்கும் வருமானமும் நிலுவையில் உள்ள மீட்புத் தொகைகளும் சேர்க்கப்படவில்லை.", "தொடர்ச்சியான செலவுகளுக்கு தற்போதைய தொகை பயன்படுத்தப்படுகிறது."]
        elif intent == "follow_up" and selected:
            r = selected[0]
            sources = [source(r)]
            message = f"Draft: Hello, I’m following up on {r.title}, expected on {deadline(r).isoformat()}. Could you confirm the current status and expected payment date? Thank you."
            notes = ["This draft is available to copy and edit."]
            if tamil:
                message = f"வரைவு: வணக்கம், {r.title} தொடர்பான தொகை {deadline(r).isoformat()} அன்று எதிர்பார்க்கப்பட்டது. தற்போதைய நிலை மற்றும் பணம் கிடைக்கும் தேதியைத் தெரிவிக்க முடியுமா? நன்றி."
                notes = ["இந்த வரைவை நகலெடுத்து மாற்றலாம்."]
        else:
            noun = {"subscription": "subscription(s)", "recovery": "pending recovery item(s)", "maintenance": "maintenance task(s)", "follow_up": "pending recovery item(s)"}.get(intent, "responsibility item(s)")
            message = f"You have {len(selected)} {noun} {label}."
            if tamil:
                noun = {"subscription": "சந்தாக்கள்", "recovery": "நிலுவையில் உள்ள மீட்புகள்", "follow_up": "நிலுவையில் உள்ள மீட்புகள்",
                        "maintenance": "பராமரிப்பு வேலைகள்"}.get(intent, "பொறுப்புகள்")
                message = f"{periods[label]}: {len(selected)} {noun}."
            if selected:
                message += " " + " · ".join(f"{r.title} ({deadline(r).isoformat()})" for r in selected[:4]) + "."
            notes = ["இந்த பணியிடத்தின் பதிவுகள் இந்திய நேரத்தின்படி கணக்கிடப்பட்டுள்ளன." if tamil else "Uses the dates recorded in this workspace, in Asia/Kolkata."]
    return {"answer": message, "sources": sources, "assumptions": notes, "provider": provider}


@router.post("/assistant")
def assistant(payload: Question, db: Session = Depends(get_db), ctx: Context = Depends(get_context)):
    result, provider = structured(db, ctx, payload.allow_provider, Choice, "Choose the intent of the personal administration question. Use unknown for other requests.", payload.question)
    return answer(db, ctx, payload.question, result.intent if result else classify(payload.question), provider, payload.locale)
