/**
 * ==============================================================================
 * Fitaval CRM — Gym Profile UI Constants
 * ==============================================================================
 */

export const AMENITY_MAX_LENGTH = 22;

export const SERVICE_AMENITIES = [
  "Personal Training",
  "Group Classes",
  "Diet & Nutrition",
  "Body Analysis",
  "Physio & Rehab",
  "Steam & Sauna",
  "Yoga & Meditation",
  "Zumba & Dance",
  "HIIT & CrossFit",
  "Boxing & MMA",
  "Swim Coaching",
  "Massage & Spa",
  "Towel Service",
  "Locker Rental",
  "Guest Passes",
];

export const FACILITY_AMENITIES = [
  "WiFi",
  "AC",
  "Parking",
  "Showers",
  "Lockers",
  "24/7 Access",
  "Drinking Water",
  "Juice Bar",
  "CCTV",
  "Pro Shop",
  "Cardio Zone",
];

export const THINGS_TO_BRING_AMENITIES = [
  "Water Bottle",
  "Workout Towel",
  "Gym Shoes",
  "Gym Gloves",
  "Padlock",
  "Workout Wear",
  "ID Card",
  "Earphones",
  "Mat",
  "Shaker Bottle",
];

export const COMMON_AMENITIES = [
  ...SERVICE_AMENITIES,
  ...FACILITY_AMENITIES,
];

export const SERVICE_KEYWORDS = [
  "personal training",
  "nutrition",
  "diet",
  "group fitness",
  "group class",
  "classes",
  "inbody",
  "body composition",
  "physiotherapy",
  "rehab",
  "sauna",
  "steam",
  "yoga",
  "zumba",
  "dance",
  "hiit",
  "cross-training",
  "crossfit",
  "boxing",
  "martial arts",
  "swimming",
  "spa",
  "massage",
  "towel",
  "coaching",
  "pass",
  "induction",
  "therapy",
];

export const isServiceAmenity = (name) => {
  const lower = (name || "").toLowerCase();
  return SERVICE_KEYWORDS.some((k) => lower.includes(k));
};
