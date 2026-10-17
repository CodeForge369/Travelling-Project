#Table Structure for Users and Bookings in The Travel-Recommendation-System

from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base
import uuid
import enum

# ── Enums ─────────────────────────────────────────
class BookingStatus(str, enum.Enum):
    pending   = "pending"
    confirmed = "confirmed"
    cancelled = "cancelled"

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