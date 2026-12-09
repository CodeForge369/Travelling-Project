"""Tests for the database-backed catalog (destinations + packages).

Run from the Backend folder:   pytest tests/test_catalog.py -v
They use a temporary SQLite file by default, never your real PostgreSQL database.
"""
import os
import sys
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{_tmp}/test.db"
os.environ["SECRET_KEY"] = "test-secret"
os.environ["ALGORITHM"] = "HS256"
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient

from app.catalog import seed_catalog
from app.database import SessionLocal
from app.main import app
from app.model import Destination, Package, User
from app.routers.auth import create_token, hash_password
from app.seed_data import DESTINATIONS, PACKAGES

client = TestClient(app)


def _make_user(email: str, role: str) -> str:
    with SessionLocal() as db:
        user = User(fullName=email.split("@")[0], email=email, password=hash_password("password123"), role=role)
        db.add(user)
        db.commit()
        return user.id


ADMIN_ID = _make_user("admin@test.com", "admin")
USER_ID = _make_user("user@test.com", "user")
ADMIN = {"Authorization": f"Bearer {create_token(ADMIN_ID)}"}
USER = {"Authorization": f"Bearer {create_token(USER_ID)}"}


# ── Seed ─────────────────────────────────────────
def test_seed_copied_everything_once():
    with SessionLocal() as db:
        assert db.query(Destination).count() == 7
        assert db.query(Package).count() == 7
        assert seed_catalog(db) == {"destinations": 0, "packages": 0}  # second run adds nothing
        assert db.query(Destination).count() == 7
        assert db.query(Package).count() == 7


def test_public_data_is_identical_to_the_old_hardcoded_data():
    dests = client.get("/destinations/").json()
    assert dests["count"] == 7
    assert dests["destinations"] == DESTINATIONS  # same fields, same values, same order

    pkgs = client.get("/packages/").json()
    assert pkgs["count"] == 7
    assert pkgs["packages"] == PACKAGES


def test_single_item_and_404():
    assert client.get("/destinations/pokhara").json() == next(d for d in DESTINATIONS if d["id"] == "pokhara")
    assert client.get("/packages/lumbini-pilgrimage").json()["destinationIds"] == ["lumbini", "kathmandu"]
    assert client.get("/destinations/nope").status_code == 404
    assert client.get("/packages/nope").status_code == 404


# ── Admin access ─────────────────────────────────
def test_admin_routes_need_an_admin():
    assert client.get("/admin/destinations").status_code == 401
    assert client.get("/admin/destinations", headers=USER).status_code == 403
    assert client.post("/admin/packages", headers=USER, json={}).status_code == 403
    assert client.get("/admin/packages", headers=ADMIN).status_code == 200


def test_admin_list_has_isactive():
    body = client.get("/admin/destinations", headers=ADMIN).json()
    assert body["count"] == 7 and all(d["isActive"] is True for d in body["destinations"])


# ── Destinations: create / validate / update ─────
def test_create_update_destination():
    payload = {"name": "Bandipur", "region": "Central Nepal", "tagline": "Hill town", "tags": ["culture"],
               "bestSeasons": ["autumn"], "activityLevel": "easy", "rating": 4.4, "highlights": [" Tundikhel ", ""]}
    r = client.post("/admin/destinations", headers=ADMIN, json=payload)
    assert r.status_code == 201
    created = r.json()
    assert created["id"] == "bandipur" and created["isActive"] is True and created["highlights"] == ["Tundikhel"]

    # same name again -> automatic new id
    again = client.post("/admin/destinations", headers=ADMIN, json=payload).json()
    assert again["id"] == "bandipur-2"
    # explicit duplicate id -> 409
    assert client.post("/admin/destinations", headers=ADMIN, json={**payload, "id": "bandipur"}).status_code == 409

    # bad values are rejected
    assert client.post("/admin/destinations", headers=ADMIN, json={**payload, "activityLevel": "extreme"}).status_code == 422
    assert client.post("/admin/destinations", headers=ADMIN, json={**payload, "rating": 9}).status_code == 422
    assert client.post("/admin/destinations", headers=ADMIN, json={**payload, "name": "   "}).status_code == 422
    assert client.post("/admin/destinations", headers=ADMIN, json={**payload, "id": "Bad Id!"}).status_code == 422

    # partial update: only sent fields change, id never changes
    u = client.put("/admin/destinations/bandipur", headers=ADMIN, json={"tagline": "Hilltop bazaar", "name": None, "id": "hacked"})
    assert u.status_code == 200
    body = u.json()
    assert body["tagline"] == "Hilltop bazaar" and body["name"] == "Bandipur" and body["id"] == "bandipur"
    assert client.put("/admin/destinations/missing", headers=ADMIN, json={"tagline": "x"}).status_code == 404

    # customers see it immediately
    assert client.get("/destinations/bandipur").json()["tagline"] == "Hilltop bazaar"


# ── Hide / show a destination ────────────────────
def test_deactivate_destination_hides_it_from_customers_only():
    r = client.patch("/admin/destinations/mustang/active", headers=ADMIN, json={"isActive": False})
    assert r.status_code == 200 and r.json()["isActive"] is False
    assert client.get("/destinations/mustang").status_code == 404
    assert "mustang" not in [d["id"] for d in client.get("/destinations/").json()["destinations"]]
    admin_ids = [d["id"] for d in client.get("/admin/destinations", headers=ADMIN).json()["destinations"]]
    assert "mustang" in admin_ids  # admin still sees it

    # the package that visits it no longer links to the hidden destination for customers...
    assert client.get("/packages/mustang-expedition").json()["destinationIds"] == []
    # ...but the admin still sees the real link
    admin_pkg = next(p for p in client.get("/admin/packages", headers=ADMIN).json()["packages"] if p["id"] == "mustang-expedition")
    assert admin_pkg["destinationIds"] == ["mustang"]

    client.patch("/admin/destinations/mustang/active", headers=ADMIN, json={"isActive": True})
    assert client.get("/destinations/mustang").status_code == 200
    assert client.get("/packages/mustang-expedition").json()["destinationIds"] == ["mustang"]


# ── Packages: create / validate / update ─────────
NEW_PKG = {
    "title": "Pokhara Weekend", "destinationIds": ["pokhara"], "durationDays": 2, "priceNPR": 20000,
    "budgetLevel": "budget", "travelStyles": ["relaxation"], "activityLevel": "easy", "bestSeasons": ["autumn"],
    "summary": "Quick lake getaway", "inclusions": ["Hotel"], "exclusions": ["Flights"],
    "itinerary": [{"day": 2, "title": "Depart", "description": "Go home"}, {"day": 1, "title": "Arrive", "description": "Lake"}],
    "groupSize": "2-6 people", "rating": 4.5, "reviewCount": 3,
}


def test_create_and_validate_package():
    r = client.post("/admin/packages", headers=ADMIN, json=NEW_PKG)
    assert r.status_code == 201
    pkg = r.json()
    assert pkg["id"] == "pokhara-weekend" and pkg["isActive"] is True
    assert [d["day"] for d in pkg["itinerary"]] == [1, 2]  # sorted by day

    assert client.post("/admin/packages", headers=ADMIN, json={**NEW_PKG, "destinationIds": ["atlantis"]}).status_code == 422
    assert client.post("/admin/packages", headers=ADMIN, json={**NEW_PKG, "destinationIds": []}).status_code == 422
    assert client.post("/admin/packages", headers=ADMIN, json={**NEW_PKG, "destinationIds": ["pokhara", "pokhara"]}).status_code == 422
    assert client.post("/admin/packages", headers=ADMIN, json={**NEW_PKG, "priceNPR": 0}).status_code == 422
    assert client.post("/admin/packages", headers=ADMIN, json={**NEW_PKG, "priceNPR": -5}).status_code == 422
    assert client.post("/admin/packages", headers=ADMIN, json={**NEW_PKG, "durationDays": 0}).status_code == 422
    dup_days = [{"day": 1, "title": "A"}, {"day": 1, "title": "B"}]
    assert client.post("/admin/packages", headers=ADMIN, json={**NEW_PKG, "itinerary": dup_days}).status_code == 422
    assert client.post("/admin/packages", headers=ADMIN, json={**NEW_PKG, "id": "pokhara-weekend"}).status_code == 409

    # appears for customers, and in the dashboard count
    assert client.get("/packages/pokhara-weekend").status_code == 200
    assert client.get("/packages/").json()["count"] == 8
    assert client.get("/admin/dashboard", headers=ADMIN).json()["totals"]["packages"] == 8


def test_update_package_changes_price_destinations_and_itinerary():
    r = client.put("/admin/packages/pokhara-weekend", headers=ADMIN, json={
        "priceNPR": 25000, "destinationIds": ["pokhara", "kathmandu"],
        "itinerary": [{"day": 1, "title": "Only day", "description": "x"}],
    })
    assert r.status_code == 200
    body = r.json()
    assert body["priceNPR"] == 25000 and body["destinationIds"] == ["pokhara", "kathmandu"]
    assert [d["title"] for d in body["itinerary"]] == ["Only day"]
    assert body["title"] == "Pokhara Weekend"  # untouched
    assert client.put("/admin/packages/pokhara-weekend", headers=ADMIN, json={"priceNPR": -1}).status_code == 422
    assert client.put("/admin/packages/pokhara-weekend", headers=ADMIN, json={"destinationIds": ["x"]}).status_code == 422
    assert client.get("/packages/pokhara-weekend").json()["priceNPR"] == 25000


# ── Booking uses the database price ──────────────
def _book(package_id: str, headers=USER, travelers=2):
    return client.post("/bookings/", headers=headers, json={
        "userId": USER_ID, "packageId": package_id, "travelers": travelers, "startDate": "2027-03-01",
        "fullName": "Test User", "email": "user@test.com", "phone": "9800000000",
        "totalPriceNPR": 1,  # a tampered price from the browser must be ignored
    })


def test_booking_uses_current_database_price_and_old_bookings_keep_theirs():
    r = _book("pokhara-weekend")
    assert r.status_code == 201
    first = r.json()
    assert first["totalPriceNPR"] == 25000 * 2 and first["packageTitle"] == "Pokhara Weekend"

    # admin raises the price: the old booking must not change
    client.put("/admin/packages/pokhara-weekend", headers=ADMIN, json={"priceNPR": 40000})
    again = client.get(f"/bookings/{first['id']}", headers=USER).json()
    assert again["totalPriceNPR"] == 50000

    # the same user cannot double-book it (existing rule still works)
    assert _book("pokhara-weekend").status_code == 400


def test_hidden_package_cannot_be_booked_but_old_booking_survives():
    booking_id = client.get(f"/bookings/user/{USER_ID}", headers=USER).json()["bookings"][0]["id"]

    r = client.patch("/admin/packages/pokhara-weekend/active", headers=ADMIN, json={"isActive": False})
    assert r.status_code == 200 and r.json()["isActive"] is False
    assert client.get("/packages/pokhara-weekend").status_code == 404
    assert "pokhara-weekend" not in [p["id"] for p in client.get("/packages/").json()["packages"]]
    assert client.get(f"/bookings/{booking_id}", headers=USER).status_code == 200  # old booking still there

    other_user = _make_user("other@test.com", "user")
    other_headers = {"Authorization": f"Bearer {create_token(other_user)}"}
    r = client.post("/bookings/", headers=other_headers, json={
        "userId": other_user, "packageId": "pokhara-weekend", "travelers": 1, "startDate": "2027-03-01",
        "fullName": "Other", "email": "other@test.com", "phone": "9800000001"})
    assert r.status_code == 404

    client.patch("/admin/packages/pokhara-weekend/active", headers=ADMIN, json={"isActive": True})
    assert client.get("/packages/pokhara-weekend").status_code == 200


# ── Recommendations read the database ────────────
PREFS = {"travelStyles": ["adventure"], "budgetLevel": "moderate", "activityLevel": "challenging",
         "season": "autumn", "durationDays": 12, "travelers": 2, "interests": []}


def test_recommendations_use_only_active_packages():
    r = client.post("/recommendations/", json=PREFS)
    assert r.status_code == 200
    items = r.json()["recommendations"]
    assert 1 <= len(items) <= 5 and all("matchScore" in i and "reasons" in i for i in items)
    assert items[0]["id"] in {"annapurna-circuit", "everest-base-camp"}

    client.patch("/admin/packages/annapurna-circuit/active", headers=ADMIN, json={"isActive": False})
    ids = [i["id"] for i in client.post("/recommendations/", json=PREFS).json()["recommendations"]]
    assert "annapurna-circuit" not in ids
    assert "annapurna-circuit" not in [p["id"] for p in client.get("/recommendations/popular").json()["packages"]]
    assert client.get("/recommendations/similar/annapurna-circuit").status_code == 404
    client.patch("/admin/packages/annapurna-circuit/active", headers=ADMIN, json={"isActive": True})

    sim = client.get("/recommendations/similar/everest-base-camp").json()
    assert sim["basedOn"] == "Everest Base Camp Trek" and sim["count"] >= 1


def test_dashboard_counts_active_items():
    totals = client.get("/admin/dashboard", headers=ADMIN).json()["totals"]
    assert totals["destinations"] == 9   # 7 seeded + 2 created in the tests above
    assert totals["packages"] == 8
    client.patch("/admin/destinations/bandipur-2/active", headers=ADMIN, json={"isActive": False})
    assert client.get("/admin/dashboard", headers=ADMIN).json()["totals"]["destinations"] == 8


# ── What the real admin screens send ─────────────
def test_blank_id_is_treated_as_no_id():
    # a name with no latin letters slugifies to "" in the browser
    r = client.post("/admin/destinations", headers=ADMIN, json={"id": "", "name": "Ilam", "activityLevel": "easy"})
    assert r.status_code == 201 and r.json()["id"] == "ilam"
    r = client.post("/admin/destinations", headers=ADMIN, json={"id": "", "name": "!!!"})
    assert r.status_code == 422  # cannot make an id from this name


def test_payload_exactly_as_the_admin_destination_form_sends_it():
    payload = {
        "name": "Rara Lake", "region": "Karnali", "tagline": "Nepal's largest lake", "description": "Quiet alpine lake.",
        "image": "/images/destinations/rara.jpg", "altitude": "2,990 m", "activityLevel": "moderate",
        "tags": ["adventure", "relaxation"], "bestSeasons": ["spring", "autumn"], "highlights": ["Boating", "Murma Top"],
        "averageTempC": [{"season": s, "low": 1, "high": 14} for s in ("spring", "summer", "autumn", "winter")],
        "rating": 4.5, "id": "rara-lake",
    }
    r = client.post("/admin/destinations", headers=ADMIN, json=payload)
    assert r.status_code == 201 and r.json()["id"] == "rara-lake"
    edit = {k: v for k, v in payload.items() if k != "id"}
    edit["tagline"] = "Edited"
    r = client.put("/admin/destinations/rara-lake", headers=ADMIN, json=edit)
    assert r.status_code == 200 and r.json()["tagline"] == "Edited"
    assert client.get("/destinations/rara-lake").json()["averageTempC"][0] == {"season": "spring", "low": 1, "high": 14}


def test_payload_exactly_as_the_admin_package_form_sends_it():
    payload = {
        "title": "Rara Lake Escape", "destinationIds": ["rara-lake"], "durationDays": 5, "priceNPR": 61000,
        "budgetLevel": "moderate", "travelStyles": ["adventure"], "activityLevel": "moderate", "bestSeasons": ["autumn"],
        "image": "/images/packages/rara.jpg", "summary": "A quiet lake trek.", "groupSize": "2-8 people",
        "inclusions": ["Guide", ""], "exclusions": ["Flights"],
        "itinerary": [{"day": i, "title": f"Day {i}", "description": ""} for i in range(1, 6)],
        "rating": 4.5, "reviewCount": 0, "id": "rara-lake-escape",
    }
    r = client.post("/admin/packages", headers=ADMIN, json=payload)
    assert r.status_code == 201
    assert r.json()["inclusions"] == ["Guide"] and len(r.json()["itinerary"]) == 5
    # an empty day title is rejected with a readable list of problems (the browser turns it into one sentence)
    bad = {**payload, "id": "x-1", "title": "Another", "itinerary": [{"day": 1, "title": "", "description": ""}]}
    r = client.post("/admin/packages", headers=ADMIN, json=bad)
    assert r.status_code == 422 and isinstance(r.json()["detail"], list)
