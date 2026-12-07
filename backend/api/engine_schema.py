from datetime import date
from decimal import Decimal
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field

Title = Annotated[str, Field(min_length=1, max_length=160)]
Category = Annotated[str, Field(min_length=1, max_length=80)]
Note = Annotated[str, Field(max_length=4000)]
Money = Annotated[Decimal, Field(ge=0, max_digits=14, decimal_places=2)]
Visibility = Literal["private", "shared"]
Kind = Literal[
    "expiry",
    "bill",
    "income",
    "maintenance",
    "warranty",
    "subscription",
    "recovery",
    "opportunity",
    "health",
    "preparation",
    "custom",
]
Status = Literal["draft", "pending_confirmation", "active", "in_progress"]


class Data(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Check(Data):
    title: Title
    done: bool = False


class ObligationInput(Data):
    title: Title
    kind: Kind = "custom"
    description: Note = ""
    category: Category = "General"
    visibility: Visibility = "private"
    status: Status = "active"
    risk: Literal["low", "normal", "high"] = "normal"
    priority: Literal["low", "normal", "high", "urgent"] = "normal"
    start_date: date | None = None
    expiry_date: date | None = None
    preparation_date: date | None = None
    due_date: date | None = None
    amount: Money | None = None
    dependency_ids: list[str] = Field(default_factory=list, max_length=80)
    document_ids: list[str] = Field(default_factory=list, max_length=80)
    income_confirmed: bool = False
    asset_id: str | None = None
    activity_id: str | None = None
    assignee_id: str | None = None
    recurrence: Literal["none", "weekly", "monthly", "annual"] = "none"
    reminder_days: list[Annotated[int, Field(ge=0, le=730)]] = Field(
        default_factory=lambda: [7, 1, 0], max_length=16
    )
    checklist: list[Check] = Field(default_factory=list, max_length=80)


class AssetInput(Data):
    name: Title
    category: Category = "Custom"
    manufacturer: Annotated[str, Field(max_length=120)] = ""
    model: Annotated[str, Field(max_length=120)] = ""
    purchase_date: date | None = None
    purchase_price: Money | None = None
    visibility: Visibility = "private"


class ActivityInput(Data):
    name: Title
    category: Category = "Custom"
    start_date: date
    end_date: date
    asset_id: str | None = None
    requirements: list[Title] = Field(default_factory=list, max_length=80)
    document_ids: list[str] = Field(default_factory=list, max_length=80)
    estimated_expense: Money | None = None
    visibility: Visibility = "private"


class CardInput(Data):
    name: Title
    phone: Annotated[str, Field(min_length=1, max_length=80)]
    relationship: Annotated[str, Field(max_length=120)] = ""
    notes: Note = ""
    medical_info: Note = ""
    insurance_info: Note = ""


class Complete(Data):
    evidence: Note = ""
    confirmed_amount: Money | None = None


class Renewal(Data):
    expiry_date: date
    amount: Money | None = None
    evidence: Note = ""


class Receive(Data):
    amount: Annotated[Decimal, Field(gt=0, max_digits=14, decimal_places=2)]
    received_on: date | None = None


class Simulate(Data):
    month: Annotated[str, Field(pattern=r"^[0-9]{4}-(0[1-9]|1[0-2])$")]
    additional_expense: Money = Decimal(0)
    opening_balance: Money = Decimal(0)


class Share(Data):
    user_id: str


class ReversePlan(Data):
    deadline: date
    preparation_days: int = Field(0, ge=0, le=3650)
    processing_days: int = Field(0, ge=0, le=3650)
    dependency_days: int = Field(0, ge=0, le=3650)
    buffer_days: int = Field(0, ge=0, le=3650)
