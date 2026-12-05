from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.catalog import destination_payload, list_active_destinations
from app.database import get_db
from app.model import Destination

# Customer-facing. Reads the database, and only shows destinations an admin has not hidden.
router = APIRouter(
    prefix="/destinations",
    tags=["Destinations"]
)


@router.get("/")
def get_destinations(db: Session = Depends(get_db)):
    items = list_active_destinations(db)
    return {"count": len(items), "destinations": items}


@router.get("/{destination_id}")
def get_destination(destination_id: str, db: Session = Depends(get_db)):
    destination = db.get(Destination, destination_id)
    if destination is None or not destination.isActive:
        raise HTTPException(status_code=404, detail="Destination not found")
    return destination_payload(destination)
