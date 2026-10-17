from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app.routers import auth, user, packages, destinations, booking, recommendation

# ── Create all DB tables automatically ────────────
Base.metadata.create_all(bind=engine)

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

# ── Health Check ──────────────────────────────────
@app.get("/", tags=["Health"])
def root():
    return {
        "app":     "GhumGham API",
        "version": "1.0.0",
        "status":  "running ✅",
        "docs":    "/docs"
    }