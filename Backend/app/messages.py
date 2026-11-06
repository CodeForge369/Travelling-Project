"""The wording of customer notifications. Plain Python, no framework, easy to test."""
from typing import Optional, Tuple

NOTIFIABLE_STATUSES = ("confirmed", "cancelled", "completed")


def build_status_notification(status: str, package_title: str, reason: Optional[str] = None) -> Optional[Tuple[str, str]]:
    """Return (title, message) for a booking status change, or None if the customer needs no message."""
    if status == "confirmed":
        return (
            "Booking confirmed",
            f"Good news! Your booking for {package_title} has been confirmed.",
        )
    if status == "cancelled":
        text = f"Your booking for {package_title} was cancelled by our team."
        if reason and reason.strip():
            text += f" Reason: {reason.strip()}"
        return ("Booking cancelled", text)
    if status == "completed":
        return (
            "Trip completed",
            f"Your trip {package_title} is marked as completed. Thank you for travelling with GhumGham!",
        )
    return None
