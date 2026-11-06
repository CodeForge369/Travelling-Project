#Table Structure for Users and Bookings in The Travel-Recommendation-System

from sqlalchemy import Boolean, Column, String, Integer, Float, DateTime, ForeignKey, Enum, false
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base
import uuid
import enum

from app.rules import ROLE_USER

# ── Enums ─────────────────────────────────────────
class BookingStatus(str, enum.Enum):
    pending   = "pending"
    confirmed = "confirmed"
    cancelled = "cancelled"
    completed = "completed"

# ── User Table ────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id           = Column(String, primary_key=True, default=lambda: f"usr_{uuid.uuid4().hex[:10]}")
    fullName     = Column(String, nullable=False)
    email        = Column(String, unique=True, nullable=False, index=True)
    password     = Column(String, nullable=False)  # hashed
    phone        = Column(String, nullable=True)
    country      = Column(String, nullable=True)
    avatarColor  = Column(String, nullable=True)
    role         = Column(String, nullable=False, default=ROLE_USER, server_default=ROLE_USER)  # "user" or "admin"
    createdAt    = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship — one user has many bookings
    bookings = relationship("Booking", back_populates="user")

# ── Booking Table ─────────────────────────────────
class Booking(Base):
    __tablename__ = "bookings"

    id            = Column(String, primary_key=True, default=lambda: f"bk_{uuid.uuid4().hex[:10]}")
    userId        = Column(String, ForeignKey("users.id"), nullable=False)
    packageId     = Column(String, nullable=False)
    packageTitle  = Column(String, nullable=False)
    travelers     = Column(Integer, nullable=False)
    startDate     = Column(String, nullable=False)
    totalPriceNPR = Column(Float, nullable=False)
    fullName      = Column(String, nullable=False)
    email         = Column(String, nullable=False)
    phone         = Column(String, nullable=False)
    notes         = Column(String, nullable=True)
    status        = Column(String, default="pending")
    cancelledAt   = Column(String, nullable=True)
    cancelReason  = Column(String, nullable=True)
    createdAt     = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship — booking belongs to one user
    user = relationship("User", back_populates="bookings")

# ── Notification Table ────────────────────────────
# A short message shown to a customer (for example "Your booking was confirmed").
class Notification(Base):
    __tablename__ = "notifications"

    id        = Column(String, primary_key=True, default=lambda: f"ntf_{uuid.uuid4().hex[:10]}")
    userId    = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    type      = Column(String, nullable=False)        # booking_confirmed / booking_cancelled / booking_completed
    title     = Column(String, nullable=False)
    message   = Column(String, nullable=False)
    bookingId = Column(String, nullable=True)
    isRead    = Column(Boolean, nullable=False, default=False, server_default=false())
    createdAt = Column(DateTime(timezone=True), server_default=func.now())
