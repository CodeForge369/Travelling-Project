from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from app.catalog import list_active_packages
from app.database import get_db

router = APIRouter(
    prefix="/recommendations",
    tags=["Recommendations"]
)

# ── Schemas ───────────────────────────────────────
class PreferencesRequest(BaseModel):
    travelStyles: list[str]
    budgetLevel: str
    activityLevel: str
    season: str
    durationDays: int
    travelers: int
    interests: Optional[list[str]] = []

# ── Scoring weights (same as your React api.ts) ───
BUDGET_ORDER    = {"budget": 0, "moderate": 1, "luxury": 2}
ACTIVITY_ORDER  = {"easy": 0, "moderate": 1, "challenging": 2}


def score_package(pkg: dict, prefs: PreferencesRequest):
    score   = 0
    reasons = []

    # Travel style match — 35 pts
    pkg_styles = pkg.get("travelStyles", [])
    if prefs.travelStyles:
        overlap = [s for s in prefs.travelStyles if s in pkg_styles]
        style_score = (len(overlap) / len(prefs.travelStyles)) * 35
        score += style_score
        if overlap:
            reasons.append(
                f"Matches your interest in {' & '.join(overlap)} travel"
            )
    else:
        score += 20

    # Budget match — 20 pts
    diff = abs(
        BUDGET_ORDER.get(pkg.get("budgetLevel", ""), 0) -
        BUDGET_ORDER.get(prefs.budgetLevel, 0)
    )
    budget_score = max(0, 20 - diff * 10)
    score += budget_score
    if diff == 0:
        reasons.append(f"Fits your {prefs.budgetLevel} budget")

    # Activity level match — 15 pts
    diff = abs(
        ACTIVITY_ORDER.get(pkg.get("activityLevel", ""), 0) -
        ACTIVITY_ORDER.get(prefs.activityLevel, 0)
    )
    activity_score = max(0, 15 - diff * 7.5)
    score += activity_score
    if diff == 0:
        reasons.append(
            f"Matches your {prefs.activityLevel} activity level"
        )

    # Season match — 15 pts
    if prefs.season in pkg.get("bestSeasons", []):
        score += 15
        reasons.append(f"Ideal during {prefs.season}")

    # Duration proximity — 10 pts
    day_diff = abs(pkg.get("durationDays", 0) - prefs.durationDays)
    duration_score = max(0, 10 - day_diff)
    score += duration_score
    if day_diff <= 2:
        reasons.append(
            f"Duration close to your {prefs.durationDays}-day plan"
        )

    # Interests keyword match — 5 pts
    if prefs.interests:
        text = (
            pkg.get("title", "") + " " +
            pkg.get("summary", "")
        ).lower()
        matched = [i for i in prefs.interests if i.lower() in text]
        if matched:
            score += 5
            reasons.append(
                f"Includes highlights related to {', '.join(matched)}"
            )

    if not reasons:
        reasons.append("A popular well-rounded itinerary across Nepal")

    return round(min(100, score)), reasons


# ── POST /recommendations/ ────────────────────────
@router.post("/")
def get_recommendations(prefs: PreferencesRequest, db: Session = Depends(get_db)):

    all_packages = list_active_packages(db)

    scored = []
    for pkg in all_packages:
        match_score, reasons = score_package(pkg, prefs)
        scored.append({
            **pkg,
            "matchScore": match_score,
            "reasons": reasons
        })

    # Sort by score descending
    scored.sort(key=lambda p: p["matchScore"], reverse=True)

    # Top 5 matches
    top = scored[:5]

    return {
        "count": len(top),
        "preferences": prefs.model_dump(),
        "recommendations": top
    }


# ── GET /recommendations/popular ──────────────────
@router.get("/popular")
def get_popular(db: Session = Depends(get_db)):

    all_packages = list_active_packages(db)

    # Sort by rating then reviewCount
    popular = sorted(
        all_packages,
        key=lambda p: (p.get("rating", 0), p.get("reviewCount", 0)),
        reverse=True
    )

    return {
        "count": len(popular[:5]),
        "packages": popular[:5]
    }


# ── GET /recommendations/similar/{package_id} ─────
@router.get("/similar/{package_id}")
def get_similar(package_id: str, db: Session = Depends(get_db)):

    all_packages = list_active_packages(db)

    # Find the base package
    base = next(
        (p for p in all_packages if p["id"] == package_id),
        None
    )

    if not base:
        raise HTTPException(
            status_code=404,
            detail="Package not found"
        )

    # Score all others based on base package styles
    others = [p for p in all_packages if p["id"] != package_id]

    similar = []
    for pkg in others:
        overlap = [
            s for s in base.get("travelStyles", [])
            if s in pkg.get("travelStyles", [])
        ]
        similarity = len(overlap)
        if similarity > 0:
            similar.append({**pkg, "similarityScore": similarity})

    similar.sort(key=lambda p: p["similarityScore"], reverse=True)

    return {
        "basedOn": base["title"],
        "count": len(similar[:4]),
        "similar": similar[:4]
    }