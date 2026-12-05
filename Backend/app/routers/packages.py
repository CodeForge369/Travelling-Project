from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.catalog import active_destination_id_set, list_active_packages, package_payload, package_query
from app.database import get_db
from app.model import Package

# Customer-facing. Reads the database, and only shows packages an admin has not hidden.
router = APIRouter(prefix="/packages", tags=["Packages"])


@router.get("/")
def get_packages(db: Session = Depends(get_db)):
    items = list_active_packages(db)
    return {"count": len(items), "packages": items}


@router.get("/{package_id}")
def get_package(package_id: str, db: Session = Depends(get_db)):
    package = package_query(db).filter(Package.id == package_id).first()
    if package is None or not package.isActive:
        raise HTTPException(status_code=404, detail="Package not found")
    return package_payload(package, active_destination_ids=active_destination_id_set(db))
