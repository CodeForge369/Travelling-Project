from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.model import Notification, User
from app.serializers import notification_payload

router = APIRouter(prefix="/notifications", tags=["Notifications"])


# ── GET /notifications ────────────────────────────
# The logged-in customer's own latest notifications and how many are unread.
@router.get("")
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Notification)
        .filter(Notification.userId == current_user.id)
        .order_by(Notification.createdAt.desc(), Notification.id.desc())
        .limit(30)
        .all()
    )
    unread = (
        db.query(func.count(Notification.id))
        .filter(Notification.userId == current_user.id, Notification.isRead == False)  # noqa: E712
        .scalar()
        or 0
    )
    return {"unreadCount": unread, "notifications": [notification_payload(n) for n in rows]}


# ── POST /notifications/read-all ──────────────────
@router.post("/read-all")
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    (
        db.query(Notification)
        .filter(Notification.userId == current_user.id, Notification.isRead == False)  # noqa: E712
        .update({"isRead": True})
    )
    db.commit()
    return {"message": "All notifications marked as read"}


# ── PATCH /notifications/{id}/read ────────────────
@router.patch("/{notification_id}/read")
def mark_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = db.query(Notification).filter(Notification.id == notification_id).first()
    if not note or note.userId != current_user.id:
        # same answer for "does not exist" and "belongs to someone else", so ids can't be probed
        raise HTTPException(status_code=404, detail="Notification not found")
    note.isRead = True
    db.commit()
    return notification_payload(note)
