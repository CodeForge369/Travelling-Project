from app.model import Booking, Notification, User


def user_payload(user: User) -> dict:
    """The only shape in which a user is ever sent to the browser.

    Never includes the password or its hash.
    """
    return {
        "id":          user.id,
        "fullName":    user.fullName,
        "email":       user.email,
        "phone":       user.phone,
        "country":     user.country,
        "avatarColor": user.avatarColor,
        "role":        user.role or "user",
        "createdAt":   user.createdAt.isoformat() if user.createdAt else None,
    }


def booking_payload(booking: Booking) -> dict:
    """A booking exactly as the admin screens expect it, with the customer's real details."""
    account = booking.user
    return {
        "id":            booking.id,
        "userId":        booking.userId,
        "packageId":     booking.packageId,
        "packageTitle":  booking.packageTitle,
        "travelers":     booking.travelers,
        "startDate":     booking.startDate,
        "totalPriceNPR": booking.totalPriceNPR,
        "status":        booking.status or "pending",
        "fullName":      booking.fullName,
        "email":         booking.email,
        "phone":         booking.phone,
        "notes":         booking.notes,
        "cancelledAt":   booking.cancelledAt,
        "cancelReason":  booking.cancelReason,
        "createdAt":     booking.createdAt.isoformat() if booking.createdAt else None,
        # the registered account that made the booking (can differ from the contact name typed on the form)
        "accountName":   account.fullName if account else None,
        "accountEmail":  account.email if account else None,
    }


def notification_payload(note: Notification) -> dict:
    return {
        "id":        note.id,
        "type":      note.type,
        "title":     note.title,
        "message":   note.message,
        "bookingId": note.bookingId,
        "isRead":    bool(note.isRead),
        "createdAt": note.createdAt.isoformat() if note.createdAt else None,
    }
