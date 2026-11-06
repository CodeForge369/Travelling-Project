"""Small, framework-free helpers for permissions and booking rules.

Kept free of FastAPI/SQLAlchemy imports on purpose so they are easy to read and to unit-test.
"""

ROLE_USER = "user"
ROLE_ADMIN = "admin"

# Booking lifecycle. A status may only move to the statuses listed for it.
BOOKING_STATUSES = ("pending", "confirmed", "cancelled", "completed")

ALLOWED_TRANSITIONS = {
    "pending": ("confirmed", "cancelled"),
    "confirmed": ("completed", "cancelled"),
    "cancelled": (),   # final
    "completed": (),   # final
}

MAX_TRAVELERS = 50


def can_transition(current: str, new: str) -> bool:
    """True if a booking in `current` status is allowed to move to `new`."""
    return new in ALLOWED_TRANSITIONS.get(current, ())


def is_admin(role) -> bool:
    return role == ROLE_ADMIN


def can_access_owned(current_user_id: str, current_role, owner_id: str) -> bool:
    """A resource owned by `owner_id` may be used by its owner or by an admin."""
    return is_admin(current_role) or current_user_id == owner_id


def calculate_total(price_per_person: float, travelers: int) -> float:
    """Server-side booking total. The price per person always comes from the server, never the browser."""
    if not isinstance(travelers, int) or travelers < 1 or travelers > MAX_TRAVELERS:
        raise ValueError(f"travelers must be between 1 and {MAX_TRAVELERS}")
    return float(price_per_person) * travelers
