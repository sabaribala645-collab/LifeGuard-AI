"""Create an isolated, fictional household suitable for the demo walkthrough."""

from datetime import timedelta
from decimal import Decimal
from sqlalchemy import select
from .engine import insert_obligation, today
from .engine_models import Activity, Asset, Emergency, Obligation
from .engine_schema import ObligationInput


def seed_demo(db, ctx):
    if db.scalar(select(Obligation.id).where(Obligation.workspace_id == ctx.workspace_id).limit(1)):
        return
    current = today()
    owned = dict(workspace_id=ctx.workspace_id, owner_id=ctx.user_id, visibility="private")
    bike = Asset(
        **owned,
        name="Royal Enfield Classic 350",
        category="Bike",
        manufacturer="Royal Enfield",
        model="Classic 350",
    )
    car = Asset(**owned, name="Honda City", category="Car", manufacturer="Honda", model="City")
    laptop = Asset(
        **owned, name="Everyday laptop", category="Laptop", manufacturer="Lenovo", model="IdeaPad"
    )
    db.add_all([bike, car, laptop])
    db.flush()
    trip = Activity(
        **owned,
        name="Weekend ride to Coorg",
        category="Bike trip",
        asset_id=bike.id,
        start_date=current + timedelta(days=12),
        end_date=current + timedelta(days=15),
        estimated_expense=Decimal("4200"),
        requirements=["Insurance", "PUC"],
    )
    db.add(trip)
    db.add(
        Emergency(
            **owned,
            name="Ananya Rao",
            phone="+91 00000 00000",
            relationship="Sister",
            notes="Fictional demo contact",
        )
    )
    entries = [
        ("Bike insurance renewal", "expiry", "Insurance", 7, 2450, bike.id, "annual"),
        ("Driving licence", "expiry", "Driving licence", 82, None, None, "none"),
        ("Bike PUC certificate", "expiry", "PUC", 120, 120, bike.id, "none"),
        ("Car insurance renewal", "expiry", "Insurance", 65, 8100, car.id, "annual"),
        ("Health insurance premium", "expiry", "Insurance", 31, 7400, None, "annual"),
        ("Laptop warranty", "warranty", "Warranty", 45, None, laptop.id, "none"),
        ("Vehicle EMI", "bill", "EMI", 5, 4850, bike.id, "monthly"),
        ("Credit card bill", "bill", "Credit card", 3, 3260, None, "monthly"),
        ("Apartment rent", "bill", "Rent", 21, 18500, None, "monthly"),
        ("Music subscription", "subscription", "Streaming", 10, 119, None, "monthly"),
        ("Cloud storage", "subscription", "Software", 19, 1300, None, "annual"),
        ("Travel booking refund", "recovery", "Travel", -3, 1850, None, "none"),
        ("Bike service", "maintenance", "Service", 24, 1650, bike.id, "none"),
        ("Monthly salary", "income", "Salary", 1, 65000, None, "monthly"),
    ]
    for title, kind, category, days, amount, asset_id, recurrence in entries:
        due = current + timedelta(days=days)
        data = ObligationInput(
            title=title,
            kind=kind,
            category=category,
            asset_id=asset_id,
            amount=amount,
            recurrence=recurrence,
            due_date=due,
            expiry_date=due if kind in {"warranty", "expiry"} else None,
            income_confirmed=kind == "income",
            priority="high" if 0 <= days <= 7 else "normal",
        )
        insert_obligation(db, ctx, dict(data.model_dump(), source="fictional demo"))
    db.flush()
