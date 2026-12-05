"""Everything about the catalog (destinations + packages) that is shared by the customer and admin routes.

- payload functions turn database rows into the exact JSON shapes the React app already expects
- loaders read active items for customers
- seed_catalog() copies the original 7 destinations / 7 packages into an empty database, once
"""
import re
from typing import Optional

from sqlalchemy.orm import Session, selectinload

from app.model import Destination, Package, PackageDestination, PackageItineraryDay
from app.seed_data import DESTINATIONS as SEED_DESTINATIONS, PACKAGES as SEED_PACKAGES

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", (value or "").lower()).strip("-")


# ── Row -> JSON ───────────────────────────────────
def destination_payload(d: Destination, include_admin: bool = False) -> dict:
    data = {
        "id":            d.id,
        "name":          d.name,
        "region":        d.region,
        "tagline":       d.tagline,
        "description":   d.description,
        "image":         d.image,
        "tags":          list(d.tags or []),
        "bestSeasons":   list(d.bestSeasons or []),
        "altitude":      d.altitude,
        "activityLevel": d.activityLevel,
        "highlights":    list(d.highlights or []),
        "averageTempC":  list(d.averageTempC or []),
        "rating":        d.rating,
    }
    if include_admin:
        data["isActive"] = bool(d.isActive)
    return data


def package_payload(p: Package, include_admin: bool = False, active_destination_ids: Optional[set] = None) -> dict:
    """`active_destination_ids`: when given (customer view), destinations that were hidden by an admin are left out
    of `destinationIds`, so the customer site never links to a destination page that no longer exists."""
    destination_ids = [link.destinationId for link in p.destinationLinks]
    if active_destination_ids is not None:
        destination_ids = [i for i in destination_ids if i in active_destination_ids]
    data = {
        "id":             p.id,
        "title":          p.title,
        "destinationIds": destination_ids,
        "durationDays":   p.durationDays,
        "priceNPR":       p.priceNPR,
        "budgetLevel":    p.budgetLevel,
        "travelStyles":   list(p.travelStyles or []),
        "activityLevel":  p.activityLevel,
        "bestSeasons":    list(p.bestSeasons or []),
        "image":          p.image,
        "summary":        p.summary,
        "inclusions":     list(p.inclusions or []),
        "exclusions":     list(p.exclusions or []),
        "itinerary":      [{"day": i.day, "title": i.title, "description": i.description} for i in p.itineraryDays],
        "groupSize":      p.groupSize,
        "rating":         p.rating,
        "reviewCount":    p.reviewCount,
    }
    if include_admin:
        data["isActive"] = bool(p.isActive)
    return data


# ── Loaders ───────────────────────────────────────
def package_query(db: Session):
    return db.query(Package).options(selectinload(Package.destinationLinks), selectinload(Package.itineraryDays))


def active_destination_id_set(db: Session) -> set:
    return {row[0] for row in db.query(Destination.id).filter(Destination.isActive.is_(True)).all()}


def list_active_destinations(db: Session) -> list:
    rows = (
        db.query(Destination)
        .filter(Destination.isActive.is_(True))
        .order_by(Destination.sortOrder, Destination.id)
        .all()
    )
    return [destination_payload(d) for d in rows]


def list_active_packages(db: Session) -> list:
    """Active packages as customer-facing dicts (same shape the old hard-coded list had)."""
    visible = active_destination_id_set(db)
    rows = (
        package_query(db)
        .filter(Package.isActive.is_(True))
        .order_by(Package.sortOrder, Package.id)
        .all()
    )
    return [package_payload(p, active_destination_ids=visible) for p in rows]


# ── One-time copy of the original data ────────────
def _fill_destination(d: Destination, data: dict) -> None:
    d.name          = data["name"]
    d.region        = data.get("region", "")
    d.tagline       = data.get("tagline", "")
    d.description   = data.get("description", "")
    d.image         = data.get("image", "")
    d.tags          = list(data.get("tags", []))
    d.bestSeasons   = list(data.get("bestSeasons", []))
    d.altitude      = data.get("altitude", "")
    d.activityLevel = data.get("activityLevel", "easy")
    d.highlights    = list(data.get("highlights", []))
    d.averageTempC  = list(data.get("averageTempC", []))
    d.rating        = data.get("rating", 0)


def fill_package(p: Package, data: dict) -> None:
    """Copy plain fields plus the destination links and itinerary rows (used by seed and by the admin routes)."""
    p.title         = data["title"]
    p.durationDays  = data["durationDays"]
    p.priceNPR      = data["priceNPR"]
    p.budgetLevel   = data.get("budgetLevel", "moderate")
    p.travelStyles  = list(data.get("travelStyles", []))
    p.activityLevel = data.get("activityLevel", "easy")
    p.bestSeasons   = list(data.get("bestSeasons", []))
    p.image         = data.get("image", "")
    p.summary       = data.get("summary", "")
    p.inclusions    = list(data.get("inclusions", []))
    p.exclusions    = list(data.get("exclusions", []))
    p.groupSize     = data.get("groupSize", "")
    p.rating        = data.get("rating", 0)
    p.reviewCount   = data.get("reviewCount", 0)


def set_package_destinations(p: Package, destination_ids: list) -> None:
    p.destinationLinks = [
        PackageDestination(destinationId=dest_id, position=index)
        for index, dest_id in enumerate(destination_ids)
    ]


def set_package_itinerary(p: Package, itinerary: list) -> None:
    ordered = sorted(itinerary, key=lambda item: item["day"])
    p.itineraryDays = [
        PackageItineraryDay(day=item["day"], title=item["title"], description=item.get("description", ""))
        for item in ordered
    ]


def seed_catalog(db: Session) -> dict:
    """Copy the original destinations and packages into EMPTY tables. Does nothing if data already exists,
    so it is safe to run on every start and never overwrites an admin's edits."""
    added = {"destinations": 0, "packages": 0}

    if db.query(Destination.id).first() is None:
        for index, data in enumerate(SEED_DESTINATIONS):
            d = Destination(id=data["id"], sortOrder=index, isActive=True)
            _fill_destination(d, data)
            db.add(d)
            added["destinations"] += 1
        db.flush()

    if db.query(Package.id).first() is None:
        for index, data in enumerate(SEED_PACKAGES):
            p = Package(id=data["id"], sortOrder=index, isActive=True)
            fill_package(p, data)
            set_package_destinations(p, data.get("destinationIds", []))
            set_package_itinerary(p, data.get("itinerary", []))
            db.add(p)
            added["packages"] += 1

    db.commit()
    return added
