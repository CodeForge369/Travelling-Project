from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.catalog import seed_catalog
from app.database import Base, SessionLocal, engine
from app.migrations import ensure_schema
from app.routers import auth, user, packages, destinations, booking, recommendation, notifications
from app.admin.routers import router as admin_router

# ── Create all DB tables automatically ────────────
Base.metadata.create_all(bind=engine)
ensure_schema(engine)  # adds columns introduced later (e.g. users.role) to existing tables

# Copy the original destinations/packages into the new (empty) catalog tables. Runs only when the tables
# are empty, so it never overwrites anything an admin has edited.
with SessionLocal() as _db:
    seed_catalog(_db)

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