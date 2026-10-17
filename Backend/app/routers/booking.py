from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime

from app.database import get_db
from app.model import Booking
from app.schemas import BookingRequest, CancelRequest

router = APIRouter(prefix="/bookings", tags=["Bookings"])

# ── POST /bookings/ ───────────────────────────────

@router.post("/", status_code=201)
def create_booking(body: BookingRequest, db: Session = Depends(get_db)):

    # Check if same user already booked same package
    existing = db.query(Booking).filter(
        Booking.userId == body.userId,
        Booking.packageId == body.packageId,
        Booking.status != "cancelled"
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="You have already booked this package"
        )

    new_booking = Booking(
        userId        = body.userId,
        packageId     = body.packageId,
        packageTitle  = body.packageTitle,
        travelers     = body.travelers,
        startDate     = body.startDate,
        totalPriceNPR = body.totalPriceNPR,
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
@router.get("/")
def get_all_bookings(db: Session = Depends(get_db)):
    bookings = db.query(Booking).all()
    return {"count": len(bookings), "bookings": bookings}

# ── GET /bookings/user/{userId} ───────────────────
@router.get("/user/{userId}")
def get_user_bookings(userId: str, db: Session = Depends(get_db)):

    bookings = (
        db.query(Booking)
        .filter(Booking.userId == userId)
        .order_by(Booking.createdAt.desc())
        .all()
    )
    return {"count": len(bookings), "bookings": bookings}

# ── GET /bookings/{id} ────────────────────────────
@router.get("/{booking_id}")
def get_booking(booking_id: str, db: Session = Depends(get_db)):

    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    return booking

# ── PATCH /bookings/{id}/cancel ───────────────────
@router.patch("/{booking_id}/cancel")
def cancel_booking(
    booking_id: str,
    body: CancelRequest = None,
    db: Session = Depends(get_db)
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking.status == "cancelled":
        raise HTTPException(status_code=400, detail="Booking already cancelled")

    booking.status       = "cancelled"
    booking.cancelledAt  = datetime.utcnow().isoformat()
    booking.cancelReason = body.reason if body else None

    db.commit()
    db.refresh(booking)

    return {
        "message": "Booking cancelled successfully",
        "booking": booking
    }