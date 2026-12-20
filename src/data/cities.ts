import type { City, CityId } from "@/types/domain";

export const cities: Record<CityId, City> = {
  dhaka: {
    id: "dhaka",
    name: "Dhaka",
    nameBn: "ঢাকা",
    country: "Bangladesh",
    countryBn: "বাংলাদেশ",
    timezone: "Asia/Dhaka",
    center: [90.3956, 23.7465],
    defaultZoom: 11.6,
    regionLabel: "Dhaka Metropolitan Area",
    isAvailable: true,
  },
};

export interface UpcomingCity {
  id: string;
  name: string;
  nameBn: string;
  noteKey: "shell.comingSoon";
}

export const upcomingCities: UpcomingCity[] = [
  { id: "chattogram", name: "Chattogram", nameBn: "চট্টগ্রাম", noteKey: "shell.comingSoon" },
  { id: "sylhet", name: "Sylhet", nameBn: "সিলেট", noteKey: "shell.comingSoon" },
  { id: "khulna", name: "Khulna", nameBn: "খুলনা", noteKey: "shell.comingSoon" },
];

export function getCity(id: CityId): City {
  return cities[id];
}

export const DHAKA_CENTER: [number, number] = cities.dhaka.center;
