from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.admin.schemas import ActiveUpdate, DestinationCreate, DestinationUpdate
from app.catalog import destination_payload, slugify
from app.database import get_db
from app.model import Destination

# Mounted under /admin by app/admin/routers/__init__.py, so the admin check already applies.
router = APIRouter(prefix="/destinations", tags=["Admin · Destinations"])


def _get_or_404(destination_id: str, db: Session) -> Destination:
    destination = db.get(Destination, destination_id)
    if destination is None:
        raise HTTPException(status_code=404, detail="Destination not found")
    return destination


# ── GET /admin/destinations ───────────────────────
# Everything, including hidden (inactive) destinations.
@router.get("")
def list_destinations(db: Session = Depends(get_db)):
    rows = db.query(Destination).order_by(Destination.sortOrder, Destination.id).all()
    return {"count": len(rows), "destinations": [destination_payload(d, include_admin=True) for d in rows]}


# ── POST /admin/destinations ──────────────────────
@router.post("", status_code=201)
def create_destination(body: DestinationCreate, db: Session = Depends(get_db)):
    if body.id:
        new_id = body.id
        if db.get(Destination, new_id):
            raise HTTPException(status_code=409, detail="A destination with this id already exists")
    else:
        base = slugify(body.name)
        if not base:
            raise HTTPException(status_code=422, detail="Name must contain letters or numbers")
        new_id, n = base, 2
        while db.get(Destination, new_id):
            new_id, n = f"{base}-{n}", n + 1

    next_order = (db.query(func.max(Destination.sortOrder)).scalar() or 0) + 1
    data = body.model_dump(exclude={"id"})
    destination = Destination(id=new_id, isActive=True, sortOrder=next_order, **data)
    db.add(destination)
    db.commit()
    db.refresh(destination)
    return destination_payload(destination, include_admin=True)


# ── PUT /admin/destinations/{id} ──────────────────
# Only the fields that are sent are changed.
@router.put("/{destination_id}")
def update_destination(destination_id: str, body: DestinationUpdate, db: Session = Depends(get_db)):
    destination = _get_or_404(destination_id, db)
    for field, value in body.model_dump(exclude_unset=True).items():
        if value is None:
            continue  # a null never wipes a required field
        setattr(destination, field, value)
    db.commit()
    db.refresh(destination)
    return destination_payload(destination, include_admin=True)


# ── PATCH /admin/destinations/{id}/active ─────────
# Hide or show a destination on the customer site. Nothing is deleted.
@router.patch("/{destination_id}/active")
def set_destination_active(destination_id: str, body: ActiveUpdate, db: Session = Depends(get_db)):
    destination = _get_or_404(destination_id, db)
    destination.isActive = body.isActive
    db.commit()
    db.refresh(destination)
    return destination_payload(destination, include_admin=True)
