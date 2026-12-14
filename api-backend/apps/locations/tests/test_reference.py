import pytest
from rest_framework.test import APIClient

from apps.locations.models import Bank, BankAccountType, Country, District, Region, State, Township

pytestmark = pytest.mark.django_db


@pytest.fixture
def places(db):
    india = Country.objects.create(id=1, name="India", code="IN", default=True)
    other = Country.objects.create(id=2, name="Other", code="OT", default=True)  # a former marketplace
    Country.objects.create(id=3, name="Gone", is_deleted=True)
    kerala = State.objects.create(name="Kerala", country=india)
    State.objects.create(name="Assam", country=india)
    State.objects.create(name="Elsewhere", country=other)
    district = District.objects.create(name="Ernakulam", country=india, state=kerala)
    Township.objects.create(name="Kochi", country=india, district=district, updated_at="2026-01-01T00:00:00Z")
    Township.objects.create(
        name="Removed", country=india, district=district, is_deleted=1, updated_at="2026-01-01T00:00:00Z"
    )
    Region.objects.create(
        name="Centre",
        country=india,
        state=kerala,
        district=district,
        postal_code=682001,
        updated_at="2026-01-01T00:00:00Z",
    )
    return {"kerala": kerala}


def test_countries_are_public_and_hide_deleted_ones(places):
    client = APIClient()
    body = client.get("/api/v1/country/list").json()
    assert body["status"] is True
    assert [c["name"] for c in body["records"]] == ["India", "Other"]  # every country (citizenship, issuing country)
    assert body["records"][0] == {"id": 1, "name": "India", "code": "IN", "default": True}
    # the marketplaces: India is the only one, whatever the old default flags say
    assert [c["name"] for c in client.get("/api/v1/country/list", {"type": "default"}).json()["records"]] == ["India"]
    assert [c["name"] for c in client.get("/api/v1/country/list-all").json()["records"]] == ["India", "Other"]
    assert [c["name"] for c in client.get("/api/v1/country/list", {"keyword": "oth"}).json()["records"]] == ["Other"]


def test_states_are_indias_and_come_with_their_districts_townships_and_regions(places):
    client = APIClient()
    states = client.get("/api/v1/state_by_country/list").json()["records"]
    assert [s["name"] for s in states] == ["Assam", "Kerala"]
    kerala = states[1]
    assert kerala["state_name"] == "Kerala"
    assert kerala["districts"] == [
        {
            "id": kerala["districts"][0]["id"],
            "name": "Ernakulam",
            "townships": [{"id": kerala["districts"][0]["townships"][0]["id"], "name": "Kochi"}],
        }
    ]
    assert kerala["regions"][0]["postal_code"] == 682001
    # India is the only marketplace: another country id falls back to India
    for country in (2, "abc"):
        found = client.get("/api/v1/state_by_country/list", {"country_id": country}).json()["records"]
        assert [s["name"] for s in found] == ["Assam", "Kerala"]


def test_account_types_are_indias_and_the_name_of_a_stored_value(places):
    from apps.locations.reference_selectors import account_type_name

    one = BankAccountType.objects.create(country_id=1, type="SAVING BANK")
    BankAccountType.objects.create(country_id=2, type="SAVINGS ACCOUNT")
    BankAccountType.objects.create(country_id=2, type="OLD", is_deleted=True)
    client = APIClient()
    assert [r["type"] for r in client.get("/api/v1/account/type/list").json()["records"]] == ["SAVING BANK"]
    posted = client.post("/api/v1/account/type/list", {"country_id": 2}, format="json").json()["records"]
    assert [r["bank_account_type"] for r in posted] == ["SAVING BANK"]  # India only: the country id is not read
    # the old data holds the id in some rows and the name in others
    assert account_type_name(str(one.pk)) == "SAVING BANK"
    assert account_type_name("CHECKING ACCOUNT") == "CHECKING ACCOUNT"
    assert account_type_name("99") == "99" and account_type_name(None) == ""


def test_banks_are_indias_and_the_name_of_a_stored_bank(places):
    from apps.locations.reference_selectors import bank_name

    sbi = Bank.objects.create(country_id=1, name=" State Bank of India ")
    Bank.objects.create(country_id=2, name="Old Country Bank")
    Bank.objects.create(country_id=2, name="Gone", is_deleted=True)
    client = APIClient()
    assert client.get("/api/v1/bank/list").json()["records"] == [{"id": sbi.pk, "bank_name": "State Bank of India"}]
    # India is the only marketplace: another country id or header falls back to India
    assert [
        b["bank_name"] for b in client.post("/api/v1/bank/list", {"country_id": 2}, format="json").json()["records"]
    ] == ["State Bank of India"]
    assert [b["bank_name"] for b in client.get("/api/v1/bank/list", HTTP_COUNTRY_ID="2").json()["records"]] == [
        "State Bank of India"
    ]
    assert bank_name(str(sbi.pk)) == "State Bank of India"
    assert bank_name("Old Bank Ltd") == "Old Bank Ltd" and bank_name("999") == "999" and bank_name(None) == ""
