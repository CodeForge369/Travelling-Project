import type { ActivityLevel, Season, TravelStyle } from "../types/travel";

export type DayPeriod = "morning" | "afternoon" | "evening";

export interface PlanActivity {
  id: string;
  name: string;
  description: string;
  emoji: string;
  /** Time-of-day slots this activity can be scheduled in */
  periods: DayPeriod[];
  durationHrs: number;
  /** Cost per person in NPR */
  costNPR: number;
  category: TravelStyle;
  intensity: ActivityLevel;
  familyFriendly: boolean;
  /** Seasons where this activity is a poor choice */
  avoidSeasons?: Season[];
  seasonNote?: string;
  /** Short keyword used to match against ready-made package text */
  keyword: string;
}

function a(x: PlanActivity): PlanActivity {
  return x;
}

const POKHARA: PlanActivity[] = [
  a({ id: "sarangkot-sunrise", name: "Sarangkot Sunrise", emoji: "🌄", periods: ["morning"], durationHrs: 4, costNPR: 1500,
    description: "Pre-dawn drive up to the viewpoint for golden light on Annapurna and Machapuchare.",
    category: "relaxation", intensity: "easy", familyFriendly: true, avoidSeasons: ["summer"],
    seasonNote: "Monsoon clouds often hide the peaks in summer.", keyword: "sunrise" }),
  a({ id: "phewa-boating", name: "Boating on Phewa Lake", emoji: "🛶", periods: ["morning", "afternoon"], durationHrs: 2, costNPR: 800,
    description: "Row a traditional wooden boat across the lake to Tal Barahi temple island.",
    category: "relaxation", intensity: "easy", familyFriendly: true, keyword: "boating" }),
  a({ id: "world-peace-pagoda", name: "World Peace Pagoda", emoji: "🛕", periods: ["morning", "afternoon"], durationHrs: 3, costNPR: 500,
    description: "Cross the lake and walk up to the white stupa for a sweeping valley panorama.",
    category: "spiritual", intensity: "easy", familyFriendly: true, keyword: "pagoda" }),
  a({ id: "paragliding", name: "Tandem Paragliding", emoji: "🪂", periods: ["morning"], durationHrs: 3, costNPR: 11000,
    description: "Soar above Phewa Lake with an experienced pilot. Pokhara is one of Asia's top paragliding spots.",
    category: "adventure", intensity: "moderate", familyFriendly: false, avoidSeasons: ["summer"],
    seasonNote: "Flights are often cancelled during monsoon.", keyword: "paraglid" }),
  a({ id: "ultralight", name: "Ultralight Flight", emoji: "🛩️", periods: ["morning"], durationHrs: 1, costNPR: 14000,
    description: "A short scenic flight over the lake and the Annapurna range.",
    category: "adventure", intensity: "easy", familyFriendly: false, avoidSeasons: ["summer"],
    seasonNote: "Visibility is poor in the rainy season.", keyword: "flight" }),
  a({ id: "zipline", name: "ZipFlyer at Sarangkot", emoji: "⚡", periods: ["morning", "afternoon"], durationHrs: 2, costNPR: 9500,
    description: "One of the world's steepest and longest ziplines, with views of the Himalayas.",
    category: "adventure", intensity: "moderate", familyFriendly: false, keyword: "zip" }),
  a({ id: "dhampus-hike", name: "Dhampus & Australian Camp Hike", emoji: "🥾", periods: ["morning"], durationHrs: 7, costNPR: 3500,
    description: "A gentle day hike through villages and rhododendron forest with mountain views.",
    category: "adventure", intensity: "moderate", familyFriendly: false, avoidSeasons: ["summer"],
    seasonNote: "Trails get muddy and leech-prone in monsoon.", keyword: "hike" }),
  a({ id: "caves", name: "Mahendra & Gupteshwor Caves", emoji: "🦇", periods: ["afternoon"], durationHrs: 2.5, costNPR: 600,
    description: "Explore limestone caves and the nearby Devi's Fall waterfall.",
    category: "adventure", intensity: "easy", familyFriendly: true, keyword: "cave" }),
  a({ id: "old-bazaar", name: "Old Bazaar & Bindhyabasini Temple", emoji: "🏘️", periods: ["afternoon"], durationHrs: 2, costNPR: 200,
    description: "Wander the old Newari market streets and visit the hilltop temple.",
    category: "culture", intensity: "easy", familyFriendly: true, keyword: "temple" }),
  a({ id: "mountain-museum", name: "International Mountain Museum", emoji: "🏔️", periods: ["afternoon"], durationHrs: 2, costNPR: 700,
    description: "Learn about Himalayan climbing history, Sherpa culture and mountain ecology.",
    category: "culture", intensity: "easy", familyFriendly: true, keyword: "museum" }),
  a({ id: "tibetan-camp", name: "Tashi Palkhel Tibetan Settlement", emoji: "🧶", periods: ["afternoon"], durationHrs: 1.5, costNPR: 300,
    description: "Visit a Tibetan refugee community, monastery and carpet workshop.",
    category: "culture", intensity: "easy", familyFriendly: true, keyword: "tibetan" }),
  a({ id: "begnas-lake", name: "Begnas & Rupa Lake Day Trip", emoji: "🌿", periods: ["afternoon"], durationHrs: 4, costNPR: 2500,
    description: "Quiet twin lakes away from the crowds. Ideal for slow travel and birdwatching.",
    category: "relaxation", intensity: "easy", familyFriendly: true, keyword: "lake" }),
  a({ id: "yoga", name: "Yoga & Meditation Session", emoji: "🧘", periods: ["morning"], durationHrs: 1.5, costNPR: 1200,
    description: "Guided morning yoga overlooking the lake or the mountains.",
    category: "spiritual", intensity: "easy", familyFriendly: true, keyword: "yoga" }),
  a({ id: "lakeside-sunset", name: "Lakeside Cafés & Sunset Stroll", emoji: "🌇", periods: ["evening"], durationHrs: 2, costNPR: 1500,
    description: "Slow evening along Lakeside with live music, cafés and lake reflections.",
    category: "relaxation", intensity: "easy", familyFriendly: true, keyword: "lake" }),
  a({ id: "cultural-dinner", name: "Folk Dinner & Cultural Show", emoji: "💃", periods: ["evening"], durationHrs: 2, costNPR: 2500,
    description: "Dal bhat and local dishes with traditional Nepali dance and music.",
    category: "culture", intensity: "easy", familyFriendly: true, keyword: "cultural" }),
];

const KATHMANDU: PlanActivity[] = [
  a({ id: "durbar-square", name: "Kathmandu Durbar Square", emoji: "🏛️", periods: ["morning", "afternoon"], durationHrs: 3, costNPR: 1000, description: "Ancient palaces, courtyards and the Kumari Ghar in the old royal centre.", category: "culture", intensity: "easy", familyFriendly: true, keyword: "durbar" }),
  a({ id: "swayambhunath", name: "Swayambhunath (Monkey Temple)", emoji: "🐒", periods: ["morning", "afternoon"], durationHrs: 2.5, costNPR: 400, description: "Climb the hilltop stupa for city views and golden spires.", category: "spiritual", intensity: "easy", familyFriendly: true, keyword: "swayambhunath" }),
  a({ id: "pashupatinath", name: "Pashupatinath Temple & Evening Aarti", emoji: "🪔", periods: ["afternoon", "evening"], durationHrs: 3, costNPR: 1000, description: "Nepal's most sacred Hindu temple complex on the Bagmati river.", category: "spiritual", intensity: "easy", familyFriendly: true, keyword: "pashupatinath" }),
  a({ id: "boudhanath", name: "Boudhanath Stupa Kora", emoji: "☸️", periods: ["morning", "evening"], durationHrs: 2, costNPR: 400, description: "Walk the giant stupa with Tibetan pilgrims at sunrise or dusk.", category: "spiritual", intensity: "easy", familyFriendly: true, keyword: "boudhanath" }),
  a({ id: "patan-bhaktapur", name: "Patan & Bhaktapur Heritage Walk", emoji: "🧱", periods: ["morning", "afternoon"], durationHrs: 5, costNPR: 2500, description: "Newari architecture, pottery squares and medieval streets.", category: "culture", intensity: "easy", familyFriendly: true, keyword: "heritage" }),
  a({ id: "thamel-food", name: "Thamel Street Food Walk", emoji: "🥟", periods: ["evening"], durationHrs: 2.5, costNPR: 2000, description: "Momos, sel roti and chiya through the lanes of Thamel.", category: "culture", intensity: "easy", familyFriendly: true, keyword: "thamel" }),
  a({ id: "garden-of-dreams", name: "Garden of Dreams", emoji: "🌳", periods: ["afternoon"], durationHrs: 1.5, costNPR: 500, description: "A restored neoclassical garden. A calm break from the city.", category: "relaxation", intensity: "easy", familyFriendly: true, keyword: "garden" }),
  a({ id: "nagarkot", name: "Nagarkot Sunrise Hike", emoji: "🌅", periods: ["morning"], durationHrs: 6, costNPR: 3500, description: "Himalayan sunrise from the ridge east of the valley.", category: "adventure", intensity: "moderate", familyFriendly: true, avoidSeasons: ["summer"], seasonNote: "Monsoon clouds usually block the view.", keyword: "sunrise" }),
];

const EVEREST: PlanActivity[] = [
  a({ id: "namche", name: "Namche Bazaar Acclimatisation Walk", emoji: "🏘️", periods: ["morning", "afternoon"], durationHrs: 4, costNPR: 2000, description: "Explore the Sherpa capital while your body adjusts to altitude.", category: "adventure", intensity: "moderate", familyFriendly: false, keyword: "namche" }),
  a({ id: "tengboche", name: "Tengboche Monastery", emoji: "🛕", periods: ["afternoon", "evening"], durationHrs: 2, costNPR: 800, description: "Attend evening prayers at the region's most famous monastery.", category: "spiritual", intensity: "moderate", familyFriendly: false, keyword: "tengboche" }),
  a({ id: "kala-patthar", name: "Kala Patthar Sunrise", emoji: "🏔️", periods: ["morning"], durationHrs: 6, costNPR: 3000, description: "The best viewpoint for Everest, at 5,545 m.", category: "adventure", intensity: "challenging", familyFriendly: false, avoidSeasons: ["summer", "winter"], seasonNote: "Heavy cloud or extreme cold outside spring and autumn.", keyword: "kala" }),
  a({ id: "ebc", name: "Everest Base Camp Hike", emoji: "⛺", periods: ["morning"], durationHrs: 8, costNPR: 4000, description: "The classic goal. Walk to the foot of the Khumbu Icefall.", category: "adventure", intensity: "challenging", familyFriendly: false, keyword: "base camp" }),
  a({ id: "sherpa-museum", name: "Sherpa Culture Museum", emoji: "🧣", periods: ["afternoon"], durationHrs: 1.5, costNPR: 500, description: "Learn the story of Sherpa life and Everest expeditions.", category: "culture", intensity: "easy", familyFriendly: true, keyword: "sherpa" }),
  a({ id: "everest-view", name: "Everest View Hotel Tea Break", emoji: "☕", periods: ["afternoon"], durationHrs: 2, costNPR: 1500, description: "A short, scenic walk to a famous mountain-view terrace.", category: "relaxation", intensity: "moderate", familyFriendly: true, keyword: "view" }),
];

const ANNAPURNA: PlanActivity[] = [
  a({ id: "poon-hill", name: "Poon Hill Sunrise", emoji: "🌄", periods: ["morning"], durationHrs: 4, costNPR: 1500, description: "A classic pre-dawn climb for panoramic views of Dhaulagiri and Annapurna.", category: "adventure", intensity: "moderate", familyFriendly: false, avoidSeasons: ["summer"], seasonNote: "Monsoon clouds make the climb less rewarding.", keyword: "poon hill" }),
  a({ id: "manang", name: "Manang Village Acclimatisation", emoji: "🏘️", periods: ["morning", "afternoon"], durationHrs: 4, costNPR: 1500, description: "Rest day with a side hike to Gangapurna Lake.", category: "adventure", intensity: "moderate", familyFriendly: false, keyword: "manang" }),
  a({ id: "thorong-la", name: "Thorong La Pass Crossing", emoji: "⛰️", periods: ["morning"], durationHrs: 9, costNPR: 4500, description: "The high point of the circuit at 5,416 m. A long, demanding day.", category: "adventure", intensity: "challenging", familyFriendly: false, avoidSeasons: ["winter"], seasonNote: "Heavy snow can close the pass in winter.", keyword: "thorong" }),
  a({ id: "muktinath", name: "Muktinath Temple", emoji: "🛕", periods: ["morning", "afternoon"], durationHrs: 2, costNPR: 700, description: "A pilgrimage site sacred to both Hindus and Buddhists.", category: "spiritual", intensity: "moderate", familyFriendly: false, keyword: "muktinath" }),
  a({ id: "tatopani", name: "Tatopani Hot Springs", emoji: "♨️", periods: ["afternoon", "evening"], durationHrs: 2, costNPR: 500, description: "Soak tired legs in natural hot springs after the trek.", category: "relaxation", intensity: "easy", familyFriendly: true, keyword: "hot spring" }),
];

const CHITWAN: PlanActivity[] = [
  a({ id: "jeep-safari", name: "Jeep Safari", emoji: "🐅", periods: ["morning", "afternoon"], durationHrs: 4, costNPR: 4500, description: "Search for one-horned rhinos, deer and, with luck, Bengal tigers.", category: "wildlife", intensity: "easy", familyFriendly: true, keyword: "safari" }),
  a({ id: "canoe", name: "Canoe Ride on the Rapti River", emoji: "🛶", periods: ["morning"], durationHrs: 2, costNPR: 1200, description: "Drift past crocodiles and waterbirds at sunrise.", category: "wildlife", intensity: "easy", familyFriendly: true, keyword: "canoe" }),
  a({ id: "tharu-show", name: "Tharu Cultural Show", emoji: "💃", periods: ["evening"], durationHrs: 1.5, costNPR: 600, description: "Traditional stick dance and music by the local Tharu community.", category: "culture", intensity: "easy", familyFriendly: true, keyword: "tharu" }),
  a({ id: "jungle-walk", name: "Guided Jungle Walk", emoji: "🌴", periods: ["morning"], durationHrs: 3, costNPR: 1500, description: "A naturalist-led walk to spot birds and wildlife tracks.", category: "wildlife", intensity: "moderate", familyFriendly: false, avoidSeasons: ["summer"], seasonNote: "Tall grass and monsoon heat reduce visibility.", keyword: "jungle" }),
  a({ id: "breeding-centre", name: "Elephant Breeding Centre Visit", emoji: "🐘", periods: ["afternoon"], durationHrs: 2, costNPR: 800, description: "Observe elephants and their calves, with no rides.", category: "wildlife", intensity: "easy", familyFriendly: true, keyword: "elephant" }),
  a({ id: "birdwatching", name: "Birdwatching Walk", emoji: "🦜", periods: ["morning"], durationHrs: 3, costNPR: 1200, description: "Over 500 recorded bird species in the park and wetlands.", category: "wildlife", intensity: "easy", familyFriendly: true, keyword: "bird" }),
];

const MUSTANG: PlanActivity[] = [
  a({ id: "lo-manthang", name: "Lo Manthang Walled City", emoji: "🏯", periods: ["morning", "afternoon"], durationHrs: 4, costNPR: 2500, description: "Explore the medieval walled capital of the old Kingdom of Lo.", category: "culture", intensity: "easy", familyFriendly: true, keyword: "lo manthang" }),
  a({ id: "sky-caves", name: "Sky Caves Excursion", emoji: "🕳️", periods: ["morning"], durationHrs: 6, costNPR: 3000, description: "Ancient man-made cave dwellings carved into sheer cliffs.", category: "adventure", intensity: "moderate", familyFriendly: false, keyword: "cave" }),
  a({ id: "chhoser", name: "Chhoser Cave Monastery", emoji: "🛕", periods: ["afternoon"], durationHrs: 3, costNPR: 1500, description: "A multi-level cave monastery with ancient murals.", category: "spiritual", intensity: "moderate", familyFriendly: false, keyword: "chhoser" }),
  a({ id: "tiji", name: "Tiji Festival", emoji: "🎭", periods: ["morning", "afternoon"], durationHrs: 5, costNPR: 2000, description: "Masked monk dances. Only held for three days each spring or early summer.", category: "culture", intensity: "easy", familyFriendly: true, avoidSeasons: ["winter", "autumn"], seasonNote: "Tiji takes place in late spring or early summer only.", keyword: "tiji" }),
  a({ id: "kagbeni", name: "Kagbeni Village Walk", emoji: "🏜️", periods: ["afternoon"], durationHrs: 2, costNPR: 800, description: "A red-walled village at the gateway to Upper Mustang.", category: "culture", intensity: "easy", familyFriendly: true, keyword: "village" }),
];

const LUMBINI: PlanActivity[] = [
  a({ id: "maya-devi", name: "Maya Devi Temple", emoji: "🛕", periods: ["morning"], durationHrs: 2, costNPR: 500, description: "The marked birthplace of Siddhartha Gautama (the Buddha).", category: "spiritual", intensity: "easy", familyFriendly: true, keyword: "maya devi" }),
  a({ id: "ashoka-pillar", name: "Ashoka Pillar & Sacred Garden", emoji: "🏛️", periods: ["morning", "afternoon"], durationHrs: 1.5, costNPR: 300, description: "A 3rd-century BCE pillar and the sacred pond.", category: "culture", intensity: "easy", familyFriendly: true, keyword: "ashoka" }),
  a({ id: "monastic-zone", name: "Monastic Zone Cycling Tour", emoji: "🚲", periods: ["afternoon"], durationHrs: 3, costNPR: 800, description: "Cycle between monasteries built by Buddhist nations around the world.", category: "culture", intensity: "easy", familyFriendly: true, keyword: "monastic" }),
  a({ id: "peace-flame", name: "Eternal Peace Flame Evening", emoji: "🔥", periods: ["evening"], durationHrs: 1.5, costNPR: 200, description: "A quiet evening at the peace flame and pond.", category: "spiritual", intensity: "easy", familyFriendly: true, keyword: "peace" }),
  a({ id: "meditation", name: "Guided Meditation Session", emoji: "🧘", periods: ["morning", "evening"], durationHrs: 1.5, costNPR: 1000, description: "A guided session with a resident monk.", category: "spiritual", intensity: "easy", familyFriendly: true, keyword: "meditation" }),
];

const CATALOG: Record<string, PlanActivity[]> = {
  pokhara: POKHARA,
  kathmandu: KATHMANDU,
  everest: EVEREST,
  annapurna: ANNAPURNA,
  chitwan: CHITWAN,
  mustang: MUSTANG,
  lumbini: LUMBINI,
};

export function getActivitiesForDestination(destinationId: string): PlanActivity[] {
  return CATALOG[destinationId] ?? [];
}
