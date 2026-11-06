from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

# ══════════════════════════════════════════════════
# AUTH SCHEMAS
# ══════════════════════════════════════════════════

class RegisterRequest(BaseModel):
    fullName: str
    email: EmailStr
    password: str
    phone: Optional[str] = None
    country: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"

# ══════════════════════════════════════════════════
# USER SCHEMAS
# ══════════════════════════════════════════════════

class UserResponse(BaseModel):
    id: str
    fullName: str
    email: str
    phone: Optional[str]
    country: Optional[str]
    avatarColor: Optional[str]
    role: str = "user"
    createdAt: datetime

    class Config:
        from_attributes = True

class UpdateProfileRequest(BaseModel):
    fullName: Optional[str] = None
    phone: Optional[str] = None
    country: Optional[str] = None

# ══════════════════════════════════════════════════
# BOOKING SCHEMAS
# ══════════════════════════════════════════════════

class BookingRequest(BaseModel):
    userId: str
    packageId: str
    # packageTitle / totalPriceNPR are accepted for compatibility but IGNORED:
    # the server looks the package up and calculates the total itself.
    packageTitle: Optional[str] = None
    travelers: int = Field(ge=1, le=50)
    startDate: str
    totalPriceNPR: Optional[float] = None
    fullName: str
    email: str
    phone: str
    notes: Optional[str] = None

class CancelRequest(BaseModel):
    reason: Optional[str] = None

class BookingResponse(BaseModel):
    id: str
    userId: str
    packageId: str
    packageTitle: str
    travelers: int
    startDate: str
    totalPriceNPR: float
    fullName: str
    email: str
    phone: str
    notes: Optional[str]
    status: str
    cancelledAt: Optional[str]
    cancelReason: Optional[str]
    createdAt: datetime

    class Config:
        from_attributes = True