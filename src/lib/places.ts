import type { PlaceCategory } from "@/types/domain";

export interface PlaceCategoryMeta {
  id: PlaceCategory;
  label: string;
  labelBn: string;
  description: string;
  color: string;
  osmFilter: string;
  osmValue: string;
  osmKey: string;
}

export const PLACE_CATEGORIES: PlaceCategoryMeta[] = [
  {
    id: "hospital",
    label: "Hospitals",
    labelBn: "হাসপাতাল",
    description: "General and specialised hospitals",
    color: "#FF7B7B",
    osmKey: "amenity",
    osmValue: "hospital",
    osmFilter: '["amenity"="hospital"]',
  },
  {
    id: "pharmacy",
    label: "Pharmacies",
    labelBn: "ফার্মেসি",
    description: "Medicine shops and pharmacies",
    color: "#58D3A0",
    osmKey: "amenity",
    osmValue: "pharmacy",
    osmFilter: '["amenity"="pharmacy"]',
  },
  {
    id: "police",
    label: "Police stations",
    labelBn: "পুলিশ স্টেশন",
    description: "Police stations and outposts",
    color: "#77B9FF",
    osmKey: "amenity",
    osmValue: "police",
    osmFilter: '["amenity"="police"]',
  },
  {
    id: "fire_station",
    label: "Fire stations",
    labelBn: "ফায়ার স্টেশন",
    description: "Fire and civil defence stations",
    color: "#FF9B5C",
    osmKey: "amenity",
    osmValue: "fire_station",
    osmFilter: '["amenity"="fire_station"]',
  },
  {
    id: "rail_station",
    label: "Metro & rail stations",
    labelBn: "মেট্রো ও রেল স্টেশন",
    description: "Rapid transit and railway stations",
    color: "#4CC9B5",
    osmKey: "railway",
    osmValue: "station",
    osmFilter: '["railway"="station"]',
  },
  {
    id: "bus_stop",
    label: "Bus stops",
    labelBn: "বাস স্টপ",
    description: "Named bus stops and terminals",
    color: "#F5B544",
    osmKey: "highway",
    osmValue: "bus_stop",
    osmFilter: '["highway"="bus_stop"]',
  },
  {
    id: "parking",
    label: "Parking",
    labelBn: "পার্কিং",
    description: "Public car and vehicle parking",
    color: "#B9A7FF",
    osmKey: "amenity",
    osmValue: "parking",
    osmFilter: '["amenity"="parking"]',
  },
  {
    id: "public_space",
    label: "Parks & public spaces",
    labelBn: "পার্ক ও প্রকাশ্য স্থান",
    description: "Parks, gardens, and open public grounds",
    color: "#7ED88B",
    osmKey: "leisure",
    osmValue: "park",
    osmFilter: '["leisure"="park"]',
  },
];

export const PLACE_CATEGORY_IDS: PlaceCategory[] = PLACE_CATEGORIES.map((item) => item.id);

export function getPlaceCategoryMeta(category: PlaceCategory): PlaceCategoryMeta {
  return PLACE_CATEGORIES.find((item) => item.id === category) ?? PLACE_CATEGORIES[0]!;
}
