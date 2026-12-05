from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.admin.schemas import ActiveUpdate, PackageCreate, PackageUpdate
from app.catalog import (
    fill_package,
    package_payload,
    package_query,
    set_package_destinations,
    set_package_itinerary,
    slugify,
)
from app.database import get_db
from app.model import Destination, Package

# Mounted under /admin by app/admin/routers/__init__.py, so the admin check already applies.
router = APIRouter(prefix="/packages", tags=["Admin · Packages"])


def _get_or_404(package_id: str, db: Session) -> Package:
    package = package_query(db).filter(Package.id == package_id).first()
    if package is None:
        raise HTTPException(status_code=404, detail="Package not found")
    return package


def _check_destinations_exist(destination_ids: list, db: Session) -> None:
    if len(destination_ids) != len(set(destination_ids)):
        raise HTTPException(status_code=422, detail="A destination can only be listed once")
    found = {row[0] for row in db.query(Destination.id).filter(Destination.id.in_(destination_ids)).all()}
    missing = [i for i in destination_ids if i not in found]
    if missing:
        raise HTTPException(status_code=422, detail=f"Unknown destination: {', '.join(missing)}")


# ── GET /admin/packages ───────────────────────────
# Everything, including hidden (inactive) packages.
@router.get("")
def list_packages(db: Session = Depends(get_db)):
    rows = package_query(db).order_by(Package.sortOrder, Package.id).all()
    return {"count": len(rows), "packages": [package_payload(p, include_admin=True) for p in rows]}


# ── POST /admin/packages ──────────────────────────
@router.post("", status_code=201)
def create_package(body: PackageCreate, db: Session = Depends(get_db)):
    _check_destinations_exist(body.destinationIds, db)

    if body.id:
        new_id = body.id
        if db.get(Package, new_id):
            raise HTTPException(status_code=409, detail="A package with this id already exists")
    else:
        base = slugify(body.title)
        if not base:
            raise HTTPException(status_code=422, detail="Title must contain letters or numbers")
        new_id, n = base, 2
        while db.get(Package, new_id):
            new_id, n = f"{base}-{n}", n + 1

    data = body.model_dump()
    package = Package(
        id=new_id,
        isActive=True,
        sortOrder=(db.query(func.max(Package.sortOrder)).scalar() or 0) + 1,
    )
    fill_package(package, data)
    set_package_destinations(package, data["destinationIds"])
    set_package_itinerary(package, data["itinerary"])
    db.add(package)
    db.commit()
    return package_payload(_get_or_404(new_id, db), include_admin=True)


# ── PUT /admin/packages/{id} ──────────────────────
# Only the fields that are sent are changed. Old bookings are NOT affected: a booking keeps the title
# and total price it was made with.
@router.put("/{package_id}")
def update_package(package_id: str, body: PackageUpdate, db: Session = Depends(get_db)):
    package = _get_or_404(package_id, db)
    changes = {k: v for k, v in body.model_dump(exclude_unset=True).items() if v is not None}

    if "destinationIds" in changes:
        _check_destinations_exist(changes["destinationIds"], db)

    plain = {k: v for k, v in changes.items() if k not in ("destinationIds", "itinerary")}
    for field, value in plain.items():
        setattr(package, field, value)
    if "destinationIds" in changes:
        set_package_destinations(package, changes["destinationIds"])
    if "itinerary" in changes:
        set_package_itinerary(package, changes["itinerary"])

    db.commit()
    return package_payload(_get_or_404(package_id, db), include_admin=True)


# ── PATCH /admin/packages/{id}/active ─────────────
# Hide or show a package on the customer site. Nothing is deleted, and existing bookings keep working.
@router.patch("/{package_id}/active")
def set_package_active(package_id: str, body: ActiveUpdate, db: Session = Depends(get_db)):
    package = _get_or_404(package_id, db)
    package.isActive = body.isActive
    db.commit()
    return package_payload(_get_or_404(package_id, db), include_admin=True)
