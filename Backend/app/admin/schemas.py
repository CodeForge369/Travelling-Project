from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

# The same allowed values the React app uses (types/travel.ts)
Season        = Literal["spring", "summer", "autumn", "winter"]
TravelStyle   = Literal["adventure", "relaxation", "culture", "wildlife", "spiritual"]
BudgetLevel   = Literal["budget", "moderate", "luxury"]
ActivityLevel = Literal["easy", "moderate", "challenging"]

SLUG_PATTERN = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"


class BookingStatusUpdate(BaseModel):
    status: str
    reason: Optional[str] = None


class ActiveUpdate(BaseModel):
    isActive: bool


class TempRange(BaseModel):
    season: Season
    low: float
    high: float


class ItineraryDayIn(BaseModel):
    day: int = Field(ge=1, le=365)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=2000)

    @field_validator("title", "description")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()


def _clean_list(values: list) -> list:
    """Trim each text item and drop empty ones."""
    return [v.strip() for v in values if isinstance(v, str) and v.strip()]


# ── Destinations ──────────────────────────────────
def _empty_id_means_none(v):
    return None if isinstance(v, str) and not v.strip() else v


class DestinationCreate(BaseModel):
    id: Optional[str] = Field(default=None, pattern=SLUG_PATTERN, max_length=80)

    _blank_id = field_validator("id", mode="before")(_empty_id_means_none)
    name: str = Field(min_length=1, max_length=120)
    region: str = Field(default="", max_length=120)
    tagline: str = Field(default="", max_length=200)
    description: str = Field(default="", max_length=4000)
    image: str = Field(default="", max_length=500)
    tags: list[TravelStyle] = []
    bestSeasons: list[Season] = []
    altitude: str = Field(default="", max_length=60)
    activityLevel: ActivityLevel = "easy"
    highlights: list[str] = []
    averageTempC: list[TempRange] = []
    rating: float = Field(default=0, ge=0, le=5)

    @field_validator("name", "region", "tagline", "description", "image", "altitude")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()

    @field_validator("name")
    @classmethod
    def _name_not_blank(cls, v: str) -> str:
        if not v:
            raise ValueError("Name cannot be empty")
        return v

    @field_validator("highlights")
    @classmethod
    def _highlights(cls, v: list) -> list:
        return _clean_list(v)


class DestinationUpdate(BaseModel):
    """Every field optional: only the fields that are sent are changed. The id can never be changed."""
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    region: Optional[str] = Field(default=None, max_length=120)
    tagline: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=4000)
    image: Optional[str] = Field(default=None, max_length=500)
    tags: Optional[list[TravelStyle]] = None
    bestSeasons: Optional[list[Season]] = None
    altitude: Optional[str] = Field(default=None, max_length=60)
    activityLevel: Optional[ActivityLevel] = None
    highlights: Optional[list[str]] = None
    averageTempC: Optional[list[TempRange]] = None
    rating: Optional[float] = Field(default=None, ge=0, le=5)

    @field_validator("name", "region", "tagline", "description", "image", "altitude")
    @classmethod
    def _strip(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("name")
    @classmethod
    def _name_not_blank(cls, v):
        if v is not None and not v:
            raise ValueError("Name cannot be empty")
        return v

    @field_validator("highlights")
    @classmethod
    def _highlights(cls, v):
        return _clean_list(v) if v is not None else v


# ── Packages ──────────────────────────────────────
class PackageCreate(BaseModel):
    id: Optional[str] = Field(default=None, pattern=SLUG_PATTERN, max_length=80)

    _blank_id = field_validator("id", mode="before")(_empty_id_means_none)
    title: str = Field(min_length=1, max_length=160)
    destinationIds: list[str] = Field(min_length=1)
    durationDays: int = Field(ge=1, le=90)
    priceNPR: float = Field(gt=0, le=100_000_000)
    budgetLevel: BudgetLevel = "moderate"
    travelStyles: list[TravelStyle] = []
    activityLevel: ActivityLevel = "easy"
    bestSeasons: list[Season] = []
    image: str = Field(default="", max_length=500)
    summary: str = Field(default="", max_length=2000)
    inclusions: list[str] = []
    exclusions: list[str] = []
    itinerary: list[ItineraryDayIn] = []
    groupSize: str = Field(default="", max_length=60)
    rating: float = Field(default=0, ge=0, le=5)
    reviewCount: int = Field(default=0, ge=0)

    @field_validator("title", "image", "summary", "groupSize")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()

    @field_validator("title")
    @classmethod
    def _title_not_blank(cls, v: str) -> str:
        if not v:
            raise ValueError("Title cannot be empty")
        return v

    @field_validator("inclusions", "exclusions")
    @classmethod
    def _lists(cls, v: list) -> list:
        return _clean_list(v)

    @field_validator("itinerary")
    @classmethod
    def _unique_days(cls, v: list) -> list:
        days = [item.day for item in v]
        if len(days) != len(set(days)):
            raise ValueError("Each itinerary day number can only be used once")
        return v


class PackageUpdate(BaseModel):
    """Every field optional: only the fields that are sent are changed. The id can never be changed."""
    title: Optional[str] = Field(default=None, min_length=1, max_length=160)
    destinationIds: Optional[list[str]] = Field(default=None, min_length=1)
    durationDays: Optional[int] = Field(default=None, ge=1, le=90)
    priceNPR: Optional[float] = Field(default=None, gt=0, le=100_000_000)
    budgetLevel: Optional[BudgetLevel] = None
    travelStyles: Optional[list[TravelStyle]] = None
    activityLevel: Optional[ActivityLevel] = None
    bestSeasons: Optional[list[Season]] = None
    image: Optional[str] = Field(default=None, max_length=500)
    summary: Optional[str] = Field(default=None, max_length=2000)
    inclusions: Optional[list[str]] = None
    exclusions: Optional[list[str]] = None
    itinerary: Optional[list[ItineraryDayIn]] = None
    groupSize: Optional[str] = Field(default=None, max_length=60)
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    reviewCount: Optional[int] = Field(default=None, ge=0)

    @field_validator("title", "image", "summary", "groupSize")
    @classmethod
    def _strip(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("title")
    @classmethod
    def _title_not_blank(cls, v):
        if v is not None and not v:
            raise ValueError("Title cannot be empty")
        return v

    @field_validator("inclusions", "exclusions")
    @classmethod
    def _lists(cls, v):
        return _clean_list(v) if v is not None else v

    @field_validator("itinerary")
    @classmethod
    def _unique_days(cls, v):
        if v is not None:
            days = [item.day for item in v]
            if len(days) != len(set(days)):
                raise ValueError("Each itinerary day number can only be used once")
        return v
