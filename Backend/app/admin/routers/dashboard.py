from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_admin
from app.model import Booking, Destination, Package, User
from app.rules import ROLE_ADMIN
from app.serializers import user_payload

router = APIRouter()


@router.get("/me")
def admin_me(admin: User = Depends(get_current_admin)):
    return user_payload(admin)


@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db)):
    rows = db.query(Booking.status, func.count(Booking.id)).group_by(Booking.status).all()
    by_status = {(status or "pending"): count for status, count in rows}

    customers = db.query(func.count(User.id)).filter(User.role != ROLE_ADMIN).scalar() or 0

    active_destinations = db.query(func.count(Destination.id)).filter(Destination.isActive.is_(True)).scalar() or 0
    active_packages     = db.query(func.count(Package.id)).filter(Package.isActive.is_(True)).scalar() or 0

    recent = db.query(Booking).order_by(Booking.createdAt.desc()).limit(8).all()

    return {
        "totals": {
            "users":             customers,
            "destinations":      active_destinations,
            "packages":          active_packages,
            "bookings":          sum(by_status.values()),
            "pendingBookings":   by_status.get("pending", 0),
            "confirmedBookings": by_status.get("confirmed", 0),
            "cancelledBookings": by_status.get("cancelled", 0),
            "completedBookings": by_status.get("completed", 0),
        },
        "recentBookings": [
            {
                "id":            b.id,
                "packageId":     b.packageId,
                "packageTitle":  b.packageTitle,
                "fullName":      b.fullName,
                "email":         b.email,
                "travelers":     b.travelers,
                "totalPriceNPR": b.totalPriceNPR,
                "status":        b.status,
                "startDate":     b.startDate,
                "createdAt":     b.createdAt.isoformat() if b.createdAt else None,
            }
            for b in recent
        ],
    }