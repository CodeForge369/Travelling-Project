from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app.migrations import ensure_schema
from app.routers import auth, user, packages, destinations, booking, recommendation, notifications
from app.admin.routers import router as admin_router

# ── Create all DB tables automatically ────────────
Base.metadata.create_all(bind=engine)
ensure_schema(engine)  # adds columns introduced later (e.g. users.role) to existing tables

app = FastAPI(
    title="GhumGham API",
    description="AI Personalized Trip Planner & Recommendation System",
    version="1.0.0"
)

# ── CORS ──────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────
app.include_router(auth.router)
app.include_router(user.router)
app.include_router(packages.router)
app.include_router(destinations.router)
app.include_router(booking.router)
app.include_router(recommendation.router)
app.include_router(notifications.router)
app.include_router(admin_router)

# ── Health Check ──────────────────────────────────
@app.get("/", tags=["Health"])
def root():
    return {
        "app":     "GhumGham API",
        "version": "1.0.0",
        "status":  "running ✅",
        "docs":    "/docs"
    }