from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime

from app.database import get_db
from app.model import Booking, Package, User
from app.schemas import BookingRequest, CancelRequest
from app.dependencies import get_current_user, get_current_admin
from app.rules import can_access_owned, can_transition, calculate_total

router = APIRouter(prefix="/bookings", tags=["Bookings"])


def _get_booking_or_404(booking_id: str, db: Session) -> Booking:
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking


def _require_owner_or_admin(booking: Booking, current_user: User) -> None:
    if not can_access_owned(current_user.id, current_user.role, booking.userId):
        raise HTTPException(status_code=403, detail="You can only access your own bookings")


# ── POST /bookings/ ───────────────────────────────
# Login required. The booking always belongs to the logged-in user, and the package title and
# total price are worked out here on the server, so they can't be changed from the browser.
@router.post("/", status_code=201)
def create_booking(
    body: BookingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.userId != current_user.id:
        raise HTTPException(status_code=403, detail="You can only create bookings for your own account")

    # The package must exist AND be visible to customers (an admin may have hidden it).
    package = db.get(Package, body.packageId)
    if package is None or not package.isActive:
        raise HTTPException(status_code=404, detail="Package not found")

    # Check if same user already booked same package
    existing = db.query(Booking).filter(
        Booking.userId == current_user.id,
        Booking.packageId == body.packageId,
        ~Booking.status.in_(["cancelled", "completed"])
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="You have already booked this package"
        )

    total = calculate_total(package.priceNPR, body.travelers)

    new_booking = Booking(
        userId        = current_user.id,
        packageId     = package.id,
        packageTitle  = package.title,
        travelers     = body.travelers,
        startDate     = body.startDate,
        totalPriceNPR = total,
        fullName      = body.fullName,
        email         = body.email,
        phone         = body.phone,
        notes         = body.notes,
        status        = "pending",
    )
    db.add(new_booking)
    db.commit()
    db.refresh(new_booking)
    return new_booking


# ── GET /bookings/ ────────────────────────────────
# Admin only: lists every customer's bookings.
@router.get("/")
def get_all_bookings(
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    bookings = db.query(Booking).order_by(Booking.createdAt.desc()).all()
    return {"count": len(bookings), "bookings": bookings}


# ── GET /bookings/user/{userId} ───────────────────
@router.get("/user/{userId}")
def get_user_bookings(
    userId: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not can_access_owned(current_user.id, current_user.role, userId):
        raise HTTPException(status_code=403, detail="You can only access your own bookings")

    bookings = (
        db.query(Booking)
        .filter(Booking.userId == userId)
        .order_by(Booking.createdAt.desc())
        .all()
    )
    return {"count": len(bookings), "bookings": bookings}


# ── GET /bookings/{id} ────────────────────────────
@router.get("/{booking_id}")
def get_booking(
    booking_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = _get_booking_or_404(booking_id, db)
    _require_owner_or_admin(booking, current_user)
    return booking


# ── PATCH /bookings/{id}/cancel ───────────────────
@router.patch("/{booking_id}/cancel")
def cancel_booking(
    booking_id: str,
    body: CancelRequest = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = _get_booking_or_404(booking_id, db)
    _require_owner_or_admin(booking, current_user)

    if booking.status == "cancelled":
        raise HTTPException(status_code=400, detail="Booking already cancelled")

    if not can_transition(booking.status, "cancelled"):
        raise HTTPException(
            status_code=400,
            detail=f"A {booking.status} booking cannot be cancelled",
        )

    booking.status       = "cancelled"
    booking.cancelledAt  = datetime.utcnow().isoformat()
    booking.cancelReason = body.reason if body else None

    db.commit()
    db.refresh(booking)

    return {
        "message": "Booking cancelled successfully",
        "booking": booking
    }
