import type { EssentialPlace, PlaceCategory } from "@/types/domain";

interface DemoPlaceSeed {
  id: string;
  name: string;
  category: PlaceCategory;
  area: string;
  coordinates: [number, number];
}

/**
 * Curated demonstration places near central Dhaka. Coordinates are approximate;
 * these are fixtures, not a live registry of operational services.
 */
const SEEDS: DemoPlaceSeed[] = [
  { id: "demo-dmch", name: "Dhaka Medical College Hospital", category: "hospital", area: "Bakshibazar", coordinates: [90.3972, 23.7258] },
  { id: "demo-bsmmu", name: "Bangabandhu Sheikh Mujib Medical University", category: "hospital", area: "Shahbagh", coordinates: [90.3935, 23.7395] },
  { id: "demo-square", name: "Square Hospital", category: "hospital", area: "Panthapath", coordinates: [90.3805, 23.7512] },
  { id: "demo-united", name: "United Hospital", category: "hospital", area: "Gulshan", coordinates: [90.4185, 23.8005] },
  { id: "demo-evercare", name: "Evercare Hospital Dhaka", category: "hospital", area: "Bashundhara", coordinates: [90.431, 23.817] },
  { id: "demo-lazz", name: "Lazz Pharma, Dhanmondi", category: "pharmacy", area: "Dhanmondi", coordinates: [90.3825, 23.746] },
  { id: "demo-apon", name: "Apon Pharmacy, Shahbagh", category: "pharmacy", area: "Shahbagh", coordinates: [90.3952, 23.738] },
  { id: "demo-tamanna", name: "Tamanna Pharmacy, Uttara", category: "pharmacy", area: "Uttara", coordinates: [90.394, 23.864] },
  { id: "demo-mirpur-pharmacy", name: "Mirpur 10 Pharmacy", category: "pharmacy", area: "Mirpur", coordinates: [90.3748, 23.821] },
  { id: "demo-greenlife", name: "Green Life Pharmacy, Banani", category: "pharmacy", area: "Banani", coordinates: [90.404, 23.7925] },
  { id: "demo-shahbagh-ps", name: "Shahbagh Police Station", category: "police", area: "Shahbagh", coordinates: [90.3943, 23.7375] },
  { id: "demo-dhanmondi-ps", name: "Dhanmondi Police Station", category: "police", area: "Dhanmondi", coordinates: [90.383, 23.7465] },
  { id: "demo-gulshan-ps", name: "Gulshan Police Station", category: "police", area: "Gulshan", coordinates: [90.415, 23.7895] },
  { id: "demo-uttara-ps", name: "Uttara West Police Station", category: "police", area: "Uttara", coordinates: [90.389, 23.867] },
  { id: "demo-tejgaon-fire", name: "Tejgaon Fire Station", category: "fire_station", area: "Tejgaon", coordinates: [90.4005, 23.7645] },
  { id: "demo-mohammadpur-fire", name: "Mohammadpur Fire Station", category: "fire_station", area: "Mohammadpur", coordinates: [90.368, 23.762] },
  { id: "demo-kurmitola-fire", name: "Kurmitola Fire Station", category: "fire_station", area: "Airport", coordinates: [90.405, 23.835] },
  { id: "demo-postogola-fire", name: "Postogola Fire Station", category: "fire_station", area: "Postogola", coordinates: [90.425, 23.708] },
  { id: "demo-shahbagh-metro", name: "Shahbagh Metro Station", category: "rail_station", area: "Shahbagh", coordinates: [90.3956, 23.7389] },
  { id: "demo-farmgate-metro", name: "Farmgate Metro Station", category: "rail_station", area: "Farmgate", coordinates: [90.3895, 23.7562] },
  { id: "demo-motijheel-metro", name: "Motijheel Metro Station", category: "rail_station", area: "Motijheel", coordinates: [90.4172, 23.7331] },
  { id: "demo-uttara-metro", name: "Uttara North Metro Station", category: "rail_station", area: "Uttara", coordinates: [90.3973, 23.8759] },
  { id: "demo-kamalapur-rail", name: "Kamalapur Railway Station", category: "rail_station", area: "Kamalapur", coordinates: [90.4255, 23.7322] },
  { id: "demo-shahbagh-bus", name: "Shahbagh Bus Stop", category: "bus_stop", area: "Shahbagh", coordinates: [90.3958, 23.7398] },
  { id: "demo-farmgate-bus", name: "Farmgate Bus Stop", category: "bus_stop", area: "Farmgate", coordinates: [90.3898, 23.7555] },
  { id: "demo-airport-bus", name: "Airport Bus Stop", category: "bus_stop", area: "Airport", coordinates: [90.4058, 23.8505] },
  { id: "demo-gabtoli-bus", name: "Gabtoli Bus Terminal", category: "bus_stop", area: "Gabtoli", coordinates: [90.3415, 23.78] },
  { id: "demo-motijheel-bus", name: "Motijheel Bus Stop", category: "bus_stop", area: "Motijheel", coordinates: [90.4165, 23.733] },
  { id: "demo-parking-motijheel", name: "Motijheel Parking Lot (sample)", category: "parking", area: "Motijheel", coordinates: [90.416, 23.7342] },
  { id: "demo-parking-banani", name: "Banani Parking Zone (sample)", category: "parking", area: "Banani", coordinates: [90.4035, 23.7945] },
  { id: "demo-parking-uttara", name: "Uttara Sector 7 Parking (sample)", category: "parking", area: "Uttara", coordinates: [90.392, 23.8685] },
  { id: "demo-ramna", name: "Ramna Park", category: "public_space", area: "Ramna", coordinates: [90.4, 23.7378] },
  { id: "demo-dhanmondi-lake", name: "Dhanmondi Lake", category: "public_space", area: "Dhanmondi", coordinates: [90.376, 23.7467] },
  { id: "demo-chandrima", name: "Chandrima Udyan", category: "public_space", area: "Sher-e-Bangla Nagar", coordinates: [90.383, 23.777] },
  { id: "demo-hatirjheel", name: "Hatirjheel", category: "public_space", area: "Hatirjheel", coordinates: [90.408, 23.7535] },
  { id: "demo-suhrawardy", name: "Suhrawardy Udyan", category: "public_space", area: "Shahbagh", coordinates: [90.3975, 23.7335] },
];

export function getDemoPlaces(category?: PlaceCategory): EssentialPlace[] {
  return SEEDS.filter((seed) => !category || seed.category === category).map((seed) => ({
    id: seed.id,
    name: seed.name,
    category: seed.category,
    area: seed.area,
    coordinates: seed.coordinates,
    source: "demo",
  }));
}
