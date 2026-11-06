from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.model import User, Booking
from app.schemas import UpdateProfileRequest
from app.dependencies import get_current_user
from app.rules import can_access_owned, is_admin
from app.serializers import user_payload

router = APIRouter(prefix="/users", tags=["Users"])


def _load_user_or_403(user_id: str, current_user: User, db: Session) -> User:
    """Only the account owner (or an admin) may touch a user record."""
    if not can_access_owned(current_user.id, current_user.role, user_id):
        raise HTTPException(status_code=403, detail="You can only access your own account")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ── GET /users/{id} ───────────────────────────────
@router.get("/{user_id}")
def get_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return user_payload(_load_user_or_403(user_id, current_user, db))


# ── PATCH /users/{id} ─────────────────────────────
@router.patch("/{user_id}")
def update_user(
    user_id: str,
    body: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = _load_user_or_403(user_id, current_user, db)

    # Only these three fields can be changed here. The role can never be changed through this endpoint.
    if body.fullName is not None:
        user.fullName = body.fullName
    if body.phone is not None:
        user.phone = body.phone
    if body.country is not None:
        user.country = body.country

    db.commit()
    db.refresh(user)

    return {
        "message": "Profile updated successfully",
        "user": user_payload(user),
    }


# ── DELETE /users/{id} ────────────────────────────
@router.delete("/{user_id}")
def delete_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = _load_user_or_403(user_id, current_user, db)

    if is_admin(user.role):
        raise HTTPException(status_code=400, detail="Admin accounts cannot be deleted here")

    has_bookings = db.query(Booking).filter(Booking.userId == user.id).first() is not None
    if has_bookings:
        raise HTTPException(
            status_code=400,
            detail="This account has bookings and cannot be deleted. Please contact support.",
        )

    db.delete(user)
    db.commit()

    return {"message": "Account deleted successfully"}