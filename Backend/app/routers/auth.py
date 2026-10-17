from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from jose import jwt
import bcrypt
from dotenv import load_dotenv
import os
import random

from app.database import get_db
from app.model import User
from app.schemas import RegisterRequest, LoginRequest, TokenResponse, UserResponse
from app.dependencies import get_current_user

load_dotenv()

router = APIRouter(prefix="/auth", tags=["Auth"])

# ── Password Hashing ──────────────────────────────
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(
        plain.encode("utf-8"),
        hashed.encode("utf-8")
    )

# ── JWT Token ─────────────────────────────────────
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM  = os.getenv("ALGORITHM")
EXPIRE_MIN = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 60))

AVATAR_COLORS = [
    "#0d9488", "#dc2626", "#7c3aed",
    "#ea580c", "#2563eb", "#c026d3", "#059669"
]

def create_token(user_id: str) -> str:
    expire  = datetime.utcnow() + timedelta(minutes=EXPIRE_MIN)
    payload = {"sub": user_id, "exp": expire}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

# ── POST /auth/register ───────────────────────────
@router.post("/register", status_code=201)
def register(body: RegisterRequest, db: Session = Depends(get_db)):

    # Check email exists
    existing = db.query(User).filter(User.email == body.email).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    # Create user
    new_user = User(
        fullName    = body.fullName,
        email       = body.email,
        password    = hash_password(body.password),
        phone       = body.phone,
        country     = body.country,
        avatarColor = random.choice(AVATAR_COLORS),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Return token + user
    token = create_token(new_user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id":          new_user.id,
            "fullName":    new_user.fullName,
            "email":       new_user.email,
            "phone":       new_user.phone,
            "country":     new_user.country,
            "avatarColor": new_user.avatarColor,
            "createdAt":   new_user.createdAt.isoformat(),
        }
    }

# ── POST /auth/login ──────────────────────────────
@router.post("/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):

    # Find user
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not verify_password(body.password, user.password):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Return token + user
    token = create_token(user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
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

# ── GET /auth/me ──────────────────────────────────
@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id":          current_user.id,
        "fullName":    current_user.fullName,
        "email":       current_user.email,
        "phone":       current_user.phone,
        "country":     current_user.country,
        "avatarColor": current_user.avatarColor,
        "createdAt":   current_user.createdAt.isoformat(),
    }