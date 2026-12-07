"""Budget and validity projections must leave the user's plans intact."""
from datetime import timedelta
from decimal import Decimal


def test_cash_and_travel_simulations_are_read_only(family):
    from backend.api.engine import today
    client, _, _ = family
    today_value = today()
    month = today_value.strftime("%Y-%m")
    snapshot = client.get("/api/obligations").json()
    trip = client.get("/api/activities").json()[0]
    result = client.post("/api/scenarios/travel", json={
        "asset_id": trip["asset_id"], "start_date": trip["start_date"], "end_date": trip["end_date"],
    })
    assert result.status_code == 200, result.text
    assert "expires_before" in {r["outcome"] for r in result.json()["items"]}
    emi = client.post("/api/scenarios/cashflow", json={
        "scenario": "new_emi", "month": month, "instalment": "1450.75",
    }).json()
    assert Decimal(str(emi["difference"])) == Decimal("-1450.75")
    recovery = next(r for r in snapshot if r["kind"] == "recovery")
    delayed = client.post("/api/scenarios/cashflow", json={
        "scenario": "delayed_refund", "month": recovery["due_date"][:7],
        "recovery_id": recovery["id"], "proposed_receipt": str(today_value + timedelta(days=62)),
    })
    assert delayed.status_code == 200
    assert Decimal(str(delayed.json()["difference"])) == -Decimal(str(recovery["amount"]))
    assert client.get("/api/obligations").json() == snapshot


def test_onboarding_retry_does_not_duplicate_records(family):
    client, _, _ = family
    choices = {"topics": ["Documents"], "reminders": {"Documents": "2031-06-05"}}
    for _ in range(2):
        result = client.post("/api/onboarding", json=choices)
        assert result.status_code == 200, result.text
    assert client.get("/api/preferences").json()["onboarding_complete"]
    assert len(client.get("/api/obligations?q=Review%20driving%20licence%20expiry").json()) == 1


from test_engine import family  # reuse the isolated demo database fixture
