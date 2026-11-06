from typing import Optional

from sqlalchemy.orm import Session

from app.messages import build_status_notification
from app.model import Booking, Notification


def notify_booking_status(db: Session, booking: Booking, new_status: str, reason: Optional[str] = None) -> None:
    """Queue a notification for the customer who owns `booking`. The caller commits."""
    built = build_status_notification(new_status, booking.packageTitle, reason)
    if built is None:
        return
    title, message = built
    db.add(Notification(
        userId    = booking.userId,
        type      = f"booking_{new_status}",
        title     = title,
        message   = message,
        bookingId = booking.id,
    ))
