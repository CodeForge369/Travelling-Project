from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.model import User
from app.schemas import UpdateProfileRequest
from app.dependencies import get_current_user

router = APIRouter(prefix="/users", tags=["Users"])

# ── GET /users/{id} ───────────────────────────────
@router.get("/{user_id}")
def get_user(user_id: str, db: Session = Depends(get_db)):

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "id":          user.id,
        "fullName":    user.fullName,
        "email":       user.email,
        "phone":       user.phone,
        "country":     user.country,
        "avatarColor": user.avatarColor,
        "createdAt":   user.createdAt.isoformat(),
    }

# ── PATCH /users/{id} ─────────────────────────────
@router.patch("/{user_id}")
def update_user(
    user_id: str,
    body: UpdateProfileRequest,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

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
        "user": {
            "id":          user.id,
            "fullName":    user.fullName,
            "email":       user.email,
            "phone":       user.phone,
            "country":     user.country,
            "avatarColor": user.avatarColor,
            "createdAt":   user.createdAt.isoformat(),
        }
    }

# ── DELETE /users/{id} ────────────────────────────
@router.delete("/{user_id}")
def delete_user(user_id: str, db: Session = Depends(get_db)):

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    db.delete(user)
    db.commit()

    return {"message": "Account deleted successfully"}