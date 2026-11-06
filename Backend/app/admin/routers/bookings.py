from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.admin.schemas import BookingStatusUpdate
from app.database import get_db
from app.dependencies import get_current_admin
from app.model import Booking, User
from app.notify import notify_booking_status
from app.rules import BOOKING_STATUSES, can_transition
from app.serializers import booking_payload

# Mounted under /admin by app/admin/routers/__init__.py, so the admin check already applies.
router = APIRouter(prefix="/bookings", tags=["Admin · Bookings"])


def _get_booking_or_404(booking_id: str, db: Session) -> Booking:
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.user))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking


# ── GET /admin/bookings ───────────────────────────
# Every customer's bookings, newest first, with the customer's real details.
@router.get("")
def list_bookings(db: Session = Depends(get_db)):
    rows = (
        db.query(Booking)
        .options(joinedload(Booking.user))
        .order_by(Booking.createdAt.desc())
        .all()
    )
    return {"count": len(rows), "bookings": [booking_payload(b) for b in rows]}


# ── GET /admin/bookings/{id} ──────────────────────
@router.get("/{booking_id}")
def get_booking(booking_id: str, db: Session = Depends(get_db)):
    return booking_payload(_get_booking_or_404(booking_id, db))


# ── PATCH /admin/bookings/{id}/status ─────────────
# pending -> confirmed | cancelled,  confirmed -> completed | cancelled.  cancelled / completed are final.
# Cancelling needs a reason. The customer is notified of the change.
@router.patch("/{booking_id}/status")
def update_booking_status(
    booking_id: str,
    body: BookingStatusUpdate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    new_status = (body.status or "").strip().lower()
    if new_status not in BOOKING_STATUSES:
        raise HTTPException(status_code=400, detail="Unknown booking status")

    booking = _get_booking_or_404(booking_id, db)
    current = booking.status or "pending"

    if not can_transition(current, new_status):
        raise HTTPException(
            status_code=400,
            detail=f"A {current} booking cannot be changed to {new_status}",
        )

    reason = (body.reason or "").strip()
    if new_status == "cancelled" and not reason:
        raise HTTPException(status_code=400, detail="A reason is required to cancel a booking")

    booking.status = new_status
    if new_status == "cancelled":
        booking.cancelledAt  = datetime.utcnow().isoformat()
        booking.cancelReason = reason

    notify_booking_status(db, booking, new_status, reason)

    db.commit()
    db.refresh(booking)
    return booking_payload(booking)