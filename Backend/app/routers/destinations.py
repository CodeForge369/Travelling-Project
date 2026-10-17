from fastapi import APIRouter, HTTPException

router = APIRouter(
    prefix="/destinations",
    tags=["Destinations"]
)

destinations = [
    {
        "id": "kathmandu",
        "name": "Kathmandu Valley",
        "region": "Central Nepal",
        "tagline": "Ancient temples & vibrant culture",
        "description": "The bustling capital blends centuries-old palaces, UNESCO World Heritage temples, and lively markets. Kathmandu Valley is the cultural heart of Nepal, home to intricate wood carvings, golden stupas, and a maze of ancient alleyways.",
        "image": "/images/destinations/kathmandu.jpg",
        "tags": ["culture", "spiritual"],
        "bestSeasons": ["autumn", "spring", "winter"],
        "altitude": "1,400 m",
        "activityLevel": "easy",
        "highlights": ["Durbar Square", "Swayambhunath Stupa", "Pashupatinath Temple", "Boudhanath Stupa"],
        "averageTempC": [
            {"season": "spring", "low": 14, "high": 25},
            {"season": "summer", "low": 20, "high": 29},
            {"season": "autumn", "low": 15, "high": 24},
            {"season": "winter", "low": 3, "high": 18},
        ],
        "rating": 4.7,
    },
    {
        "id": "pokhara",
        "name": "Pokhara",
        "region": "Western Nepal",
        "tagline": "Lakeside serenity & mountain views",
        "description": "A tranquil lakeside city framed by the Annapurna range. Pokhara offers paragliding, boating on Phewa Lake, and jaw-dropping sunrise views of the Himalayas — the perfect base for relaxation or adventure.",
        "image": "/images/destinations/pokhara.jpg",
        "tags": ["relaxation", "adventure"],
        "bestSeasons": ["autumn", "spring"],
        "altitude": "820 m",
        "activityLevel": "easy",
        "highlights": ["Phewa Lake", "Sarangkot Sunrise", "World Peace Pagoda", "Paragliding"],
        "averageTempC": [
            {"season": "spring", "low": 17, "high": 28},
            {"season": "summer", "low": 22, "high": 31},
            {"season": "autumn", "low": 18, "high": 27},
            {"season": "winter", "low": 8, "high": 20},
        ],
        "rating": 4.8,
    },
    {
        "id": "everest",
        "name": "Everest Region",
        "region": "Eastern Himalaya",
        "tagline": "The roof of the world",
        "description": "Home to the tallest peak on Earth, the Everest region rewards trekkers with sherpa culture, high-altitude monasteries, and unrivalled mountain panoramas along the classic route to Base Camp.",
        "image": "/images/destinations/everest.jpg",
        "tags": ["adventure"],
        "bestSeasons": ["spring", "autumn"],
        "altitude": "2,800 – 5,364 m",
        "activityLevel": "challenging",
        "highlights": ["Everest Base Camp", "Kala Patthar", "Namche Bazaar", "Tengboche Monastery"],
        "averageTempC": [
            {"season": "spring", "low": -5, "high": 10},
            {"season": "summer", "low": 3, "high": 15},
            {"season": "autumn", "low": -3, "high": 12},
            {"season": "winter", "low": -15, "high": 2},
        ],
        "rating": 4.9,
    },
    {
        "id": "annapurna",
        "name": "Annapurna Circuit",
        "region": "West-Central Nepal",
        "tagline": "Diverse trails through timeless villages",
        "description": "From subtropical valleys to high alpine passes, the Annapurna region offers some of the most diverse trekking scenery in the world, dotted with Gurung and Thakali villages and dramatic sunrise viewpoints.",
        "image": "/images/destinations/annapurna.jpg",
        "tags": ["adventure", "culture"],
        "bestSeasons": ["autumn", "spring"],
        "altitude": "800 – 5,416 m",
        "activityLevel": "challenging",
        "highlights": ["Poon Hill", "Thorong La Pass", "Manang Village", "Muktinath Temple"],
        "averageTempC": [
            {"season": "spring", "low": 2, "high": 18},
            {"season": "summer", "low": 10, "high": 22},
            {"season": "autumn", "low": 3, "high": 17},
            {"season": "winter", "low": -8, "high": 8},
        ],
        "rating": 4.8,
    },
    {
        "id": "chitwan",
        "name": "Chitwan National Park",
        "region": "Terai Lowlands",
        "tagline": "Jungle safari & wildlife encounters",
        "description": "A UNESCO World Heritage jungle teeming with one-horned rhinos, Bengal tigers, and hundreds of bird species. Enjoy jeep safaris, canoe rides, and immersive Tharu cultural experiences.",
        "image": "/images/destinations/chitwan.jpg",
        "tags": ["wildlife", "relaxation"],
        "bestSeasons": ["winter", "autumn", "spring"],
        "altitude": "150 m",
        "activityLevel": "easy",
        "highlights": ["Jeep Safari", "Canoe Ride", "Tharu Cultural Show", "Elephant Bathing"],
        "averageTempC": [
            {"season": "spring", "low": 20, "high": 33},
            {"season": "summer", "low": 25, "high": 36},
            {"season": "autumn", "low": 20, "high": 30},
            {"season": "winter", "low": 10, "high": 24},
        ],
        "rating": 4.6,
    },
    {
        "id": "mustang",
        "name": "Upper Mustang",
        "region": "Trans-Himalaya",
        "tagline": "The forbidden kingdom",
        "description": "A remote, arid, high-desert kingdom once closed to outsiders. Upper Mustang preserves centuries-old Tibetan Buddhist culture amid dramatic red-rock canyons, cave dwellings, and ancient monasteries.",
        "image": "/images/destinations/mustang.jpg",
        "tags": ["culture", "adventure", "spiritual"],
        "bestSeasons": ["summer", "autumn"],
        "altitude": "2,700 – 3,840 m",
        "activityLevel": "moderate",
        "highlights": ["Lo Manthang", "Sky Caves", "Chhoser Cave", "Tiji Festival"],
        "averageTempC": [
            {"season": "spring", "low": -2, "high": 15},
            {"season": "summer", "low": 8, "high": 22},
            {"season": "autumn", "low": 0, "high": 17},
            {"season": "winter", "low": -12, "high": 5},
        ],
        "rating": 4.7,
    },
    {
        "id": "lumbini",
        "name": "Lumbini",
        "region": "Southern Nepal",
        "tagline": "Birthplace of Lord Buddha",
        "description": "A UNESCO World Heritage pilgrimage site marking the birthplace of Siddhartha Gautama. Lumbini's peaceful monastic zone features monasteries built by Buddhist nations from around the world.",
        "image": "/images/destinations/lumbini.jpg",
        "tags": ["spiritual", "culture"],
        "bestSeasons": ["winter", "autumn", "spring"],
        "altitude": "150 m",
        "activityLevel": "easy",
        "highlights": ["Maya Devi Temple", "Ashoka Pillar", "Monastic Zone", "Eternal Peace Flame"],
        "averageTempC": [
            {"season": "spring", "low": 19, "high": 32},
            {"season": "summer", "low": 24, "high": 35},
            {"season": "autumn", "low": 19, "high": 29},
            {"season": "winter", "low": 9, "high": 23},
        ],
        "rating": 4.5,
    },
]


@router.get("/")
def get_destinations():
    return {"count": len(destinations), "destinations": destinations}


@router.get("/{destination_id}")
def get_destination(destination_id: str):  # ← int changed to str
    for destination in destinations:
        if destination["id"] == destination_id:
            return destination
    raise HTTPException(status_code=404, detail="Destination not found")