#Table Structure for Users, Bookings, Notifications and the Catalog (Destinations / Packages)

from sqlalchemy import Boolean, Column, String, Integer, Float, DateTime, ForeignKey, Enum, JSON, Text, false, true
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


# ══════════════════════════════════════════════════
# CATALOG TABLES  (edited by admins, read by customers)
# ══════════════════════════════════════════════════
# `isActive = False` hides an item from the customer site without deleting it, so old bookings that
# point to it keep working. List-like fields (tags, seasons, highlights ...) are stored as JSON.

# ── Destination Table ─────────────────────────────
class Destination(Base):
    __tablename__ = "destinations"

    id            = Column(String, primary_key=True)             # slug, e.g. "pokhara"
    name          = Column(String, nullable=False)
    region        = Column(String, nullable=False, default="", server_default="")
    tagline       = Column(String, nullable=False, default="", server_default="")
    description   = Column(Text, nullable=False, default="", server_default="")
    image         = Column(String, nullable=False, default="", server_default="")
    tags          = Column(JSON, nullable=False, default=list)          # travel styles
    bestSeasons   = Column(JSON, nullable=False, default=list)
    altitude      = Column(String, nullable=False, default="", server_default="")
    activityLevel = Column(String, nullable=False, default="easy", server_default="easy")
    highlights    = Column(JSON, nullable=False, default=list)
    averageTempC  = Column(JSON, nullable=False, default=list)          # [{season, low, high}]
    rating        = Column(Float, nullable=False, default=0, server_default="0")
    isActive      = Column(Boolean, nullable=False, default=True, server_default=true())
    sortOrder     = Column(Integer, nullable=False, default=0, server_default="0")
    createdAt     = Column(DateTime(timezone=True), server_default=func.now())
    updatedAt     = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

# ── Package Table ─────────────────────────────────
class Package(Base):
    __tablename__ = "packages"

    id            = Column(String, primary_key=True)             # slug, e.g. "pokhara-bliss"
    title         = Column(String, nullable=False)
    durationDays  = Column(Integer, nullable=False)
    priceNPR      = Column(Float, nullable=False)
    budgetLevel   = Column(String, nullable=False, default="moderate", server_default="moderate")
    travelStyles  = Column(JSON, nullable=False, default=list)
    activityLevel = Column(String, nullable=False, default="easy", server_default="easy")
    bestSeasons   = Column(JSON, nullable=False, default=list)
    image         = Column(String, nullable=False, default="", server_default="")
    summary       = Column(Text, nullable=False, default="", server_default="")
    inclusions    = Column(JSON, nullable=False, default=list)
    exclusions    = Column(JSON, nullable=False, default=list)
    groupSize     = Column(String, nullable=False, default="", server_default="")
    rating        = Column(Float, nullable=False, default=0, server_default="0")
    reviewCount   = Column(Integer, nullable=False, default=0, server_default="0")
    isActive      = Column(Boolean, nullable=False, default=True, server_default=true())
    sortOrder     = Column(Integer, nullable=False, default=0, server_default="0")
    createdAt     = Column(DateTime(timezone=True), server_default=func.now())
    updatedAt     = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # destinations this package visits (in order) and its day-by-day plan
    destinationLinks = relationship(
        "PackageDestination",
        order_by="PackageDestination.position",
        cascade="all, delete-orphan",
        back_populates="package",
    )
    itineraryDays = relationship(
        "PackageItineraryDay",
        order_by="PackageItineraryDay.day",
        cascade="all, delete-orphan",
        back_populates="package",
    )

# ── Package <-> Destination link ──────────────────
class PackageDestination(Base):
    __tablename__ = "package_destinations"

    packageId     = Column(String, ForeignKey("packages.id"), primary_key=True)
    destinationId = Column(String, ForeignKey("destinations.id"), primary_key=True)
    position      = Column(Integer, nullable=False, default=0, server_default="0")

    package = relationship("Package", back_populates="destinationLinks")

# ── Package itinerary (one row per day) ───────────
class PackageItineraryDay(Base):
    __tablename__ = "package_itinerary_days"

    id          = Column(Integer, primary_key=True, autoincrement=True)
    packageId   = Column(String, ForeignKey("packages.id"), nullable=False, index=True)
    day         = Column(Integer, nullable=False)
    title       = Column(String, nullable=False)
    description = Column(Text, nullable=False, default="", server_default="")

    package = relationship("Package", back_populates="itineraryDays")
