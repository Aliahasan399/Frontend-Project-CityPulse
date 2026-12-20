import type { GazetteerPlace } from "@/types/domain";

/**
 * Curated Dhaka gazetteer for search and demo routing. Coordinates are
 * approximate reference points, not survey-grade locations.
 */
export const GAZETTEER: GazetteerPlace[] = [
  { id: "shahbagh", name: "Shahbagh", nameBn: "শাহবাগ", area: "Shahbagh", coordinates: [90.3956, 23.7389], kind: "area", aliases: ["shahbag", "shahbagh mor"] },
  { id: "farmgate", name: "Farmgate", nameBn: "ফার্মগেট", area: "Farmgate", coordinates: [90.3895, 23.7562], kind: "area", aliases: ["farm gate", "kazi nazrul islam avenue"] },
  { id: "motijheel", name: "Motijheel", nameBn: "মতিঝিল", area: "Motijheel", coordinates: [90.4172, 23.7331], kind: "area", aliases: ["motijheel c/a"] },
  { id: "uttara-north", name: "Uttara North", nameBn: "উত্তরা উত্তর", area: "Uttara", coordinates: [90.3973, 23.8759], kind: "station", aliases: ["uttara", "metro uttara"] },
  { id: "airport", name: "Airport", nameBn: "বিমানবন্দর", area: "Airport", coordinates: [90.4056, 23.8514], kind: "station", aliases: ["hazrat shahjalal", "biman bandar", "airport station"] },
  { id: "banani", name: "Banani", nameBn: "বনানী", area: "Banani", coordinates: [90.4043, 23.7936], kind: "area" },
  { id: "gulshan-2", name: "Gulshan 2 Circle", nameBn: "গুলশান ২", area: "Gulshan", coordinates: [90.416, 23.7925], kind: "landmark", aliases: ["gulshan", "gulshan circle 2"] },
  { id: "mohakhali", name: "Mohakhali", nameBn: "মহাখালী", area: "Mohakhali", coordinates: [90.3995, 23.7776], kind: "area", aliases: ["mohakhali bus stand"] },
  { id: "karwan-bazar", name: "Karwan Bazar", nameBn: "কাওরান বাজার", area: "Karwan Bazar", coordinates: [90.3928, 23.7515], kind: "station", aliases: ["kawran bazar"] },
  { id: "agargaon", name: "Agargaon", nameBn: "আগারগাঁও", area: "Agargaon", coordinates: [90.3795, 23.778], kind: "station", aliases: ["passport office", "doe"] },
  { id: "mirpur-10", name: "Mirpur 10", nameBn: "মিরপুর ১০", area: "Mirpur", coordinates: [90.3745, 23.8223], kind: "station", aliases: ["mirpur ten", "mirpur 10 circle"] },
  { id: "gabtoli", name: "Gabtoli", nameBn: "গাবতলী", area: "Gabtoli", coordinates: [90.3405, 23.7807], kind: "area", aliases: ["gabtoli bus terminal"] },
  { id: "dhanmondi-27", name: "Dhanmondi 27", nameBn: "ধানমন্ডি ২৭", area: "Dhanmondi", coordinates: [90.3808, 23.7557], kind: "area", aliases: ["dhanmondi", "road 27"] },
  { id: "asad-gate", name: "Asad Gate", nameBn: "আসাদ গেট", area: "Mohammadpur", coordinates: [90.3807, 23.7625], kind: "landmark" },
  { id: "shyamoli", name: "Shyamoli", nameBn: "শ্যামলী", area: "Shyamoli", coordinates: [90.365, 23.775], kind: "area", aliases: ["shyamoli square"] },
  { id: "science-lab", name: "Science Lab", nameBn: "সায়েন্স ল্যাব", area: "Dhanmondi", coordinates: [90.3838, 23.7395], kind: "landmark", aliases: ["science laboratory", "nilkhet"] },
  { id: "paltan", name: "Paltan", nameBn: "পল্টন", area: "Paltan", coordinates: [90.4137, 23.7331], kind: "area", aliases: ["paltan mor"] },
  { id: "gulistan", name: "Gulistan", nameBn: "গুলিস্তান", area: "Gulistan", coordinates: [90.4115, 23.7275], kind: "area", aliases: ["gulistan chowk"] },
  { id: "jatrabari", name: "Jatrabari", nameBn: "যাত্রাবাড়ী", area: "Jatrabari", coordinates: [90.4343, 23.7092], kind: "area", aliases: ["jatrabari crossing"] },
  { id: "kamalapur", name: "Kamalapur Railway Station", nameBn: "কমলাপুর রেলস্টেশন", area: "Kamalapur", coordinates: [90.4255, 23.7322], kind: "station", aliases: ["kamalapur", "railway station"] },
  { id: "dhaka-university", name: "Dhaka University", nameBn: "ঢাকা বিশ্ববিদ্যালয়", area: "Shahbagh", coordinates: [90.3951, 23.7323], kind: "landmark", aliases: ["du", "curzon hall"] },
  { id: "ramna-park", name: "Ramna Park", nameBn: "রমনা পার্ক", area: "Ramna", coordinates: [90.4, 23.7378], kind: "landmark", aliases: ["ramna"] },
  { id: "dhanmondi-lake", name: "Dhanmondi Lake", nameBn: "ধানমন্ডি লেক", area: "Dhanmondi", coordinates: [90.376, 23.7467], kind: "landmark" },
  { id: "hatirjheel", name: "Hatirjheel", nameBn: "হাতিরঝিল", area: "Hatirjheel", coordinates: [90.408, 23.7535], kind: "landmark", aliases: ["hatirjheel bridge"] },
  { id: "bashundhara-city", name: "Bashundhara City", nameBn: "বসুন্ধরা সিটি", area: "Panthapath", coordinates: [90.3907, 23.7465], kind: "landmark", aliases: ["bashundhara mall", "panthapath"] },
  { id: "chandrima-udyan", name: "Chandrima Udyan", nameBn: "চন্দ্রিমা উদ্যান", area: "Sher-e-Bangla Nagar", coordinates: [90.383, 23.777], kind: "landmark", aliases: ["chandrima", "jatiya sangsad"] },
  { id: "new-market", name: "New Market", nameBn: "নিউ মার্কেট", area: "Azimpur", coordinates: [90.3839, 23.7339], kind: "landmark", aliases: ["azimpur", "dhaka new market"] },
  { id: "kuril", name: "Kuril Flyover", nameBn: "কুড়িল ফ্লাইওভার", area: "Kuril", coordinates: [90.4225, 23.8223], kind: "landmark", aliases: ["kuril", "badda"] },
];

export const GAZETTEER_BY_ID: Record<string, GazetteerPlace> = Object.fromEntries(
  GAZETTEER.map((place) => [place.id, place]),
);

export function getGazetteerPlace(id: string): GazetteerPlace | undefined {
  return GAZETTEER_BY_ID[id];
}

export function searchGazetteer(query: string): GazetteerPlace[] {
  const q = query.trim().toLowerCase();
  if (!q) return GAZETTEER.slice(0, 6);
  return GAZETTEER.filter((place) => {
    const haystack = [place.name, place.nameBn ?? "", place.area, ...(place.aliases ?? [])]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
