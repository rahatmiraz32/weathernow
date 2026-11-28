import districtData from "bangladesh-geojson/districts";
import divisionData from "bangladesh-geojson/divisions";

export interface BangladeshDivision {
  id: string;
  name: string;
  bnName: string;
}

export interface BangladeshDistrict {
  id: string;
  name: string;
  bnName: string;
  division: string;
  divisionBn: string;
  latitude: number;
  longitude: number;
  aliases: string[];
}

const divisionsById = new Map(
  divisionData.divisions.map((division) => [division.id, division])
);

const correctedNames: Record<string, { name?: string; bnName?: string }> = {
  "Cox's Bazar": { bnName: "কক্সবাজার" },
  Khagrachari: { name: "Khagrachhari" },
  Maulvibazar: { name: "Moulvibazar" },
  Narayanganj: { bnName: "নারায়ণগঞ্জ" },
  Nawabganj: { name: "Chapainawabganj" },
  Sirajgonj: { name: "Sirajganj" },
};

const legacyNames: Record<string, string[]> = {
  Barishal: ["Barisal"],
  Bogura: ["Bogra"],
  Chattogram: ["Chittagong"],
  "Cox's Bazar": ["Cox Bazar", "Coxs Bazar"],
  Cumilla: ["Comilla"],
  Jashore: ["Jessore"],
  Khagrachari: ["Khagrachari"],
  Maulvibazar: ["Maulvibazar"],
  Nawabganj: ["Nawabganj", "Chapai Nawabganj"],
  Sirajgonj: ["Sirajgonj"],
};

export const BANGLADESH_DIVISIONS: BangladeshDivision[] =
  divisionData.divisions.map((division) => ({
    id: division.id,
    name: division.name,
    bnName: division.bn_name,
  }));

export const BANGLADESH_DISTRICTS: BangladeshDistrict[] =
  districtData.districts.map((district) => {
    const division = divisionsById.get(district.division_id);
    if (!division) {
      throw new Error(`Unknown division for district ${district.id}`);
    }

    const correction = correctedNames[district.name];
    return {
      id: (correction?.name ?? district.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      name: correction?.name ?? district.name,
      bnName: correction?.bnName ?? district.bn_name,
      division: division.name,
      divisionBn: division.bn_name,
      latitude: Number(district.lat),
      longitude: Number(district.long),
      aliases: legacyNames[district.name] ?? [],
    };
  });

function normalizeDistrictSearch(value: string): string {
  return value
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase()
    .replace(/[\s'’.-]+/g, "");
}

export function searchDistricts(query: string): BangladeshDistrict[] {
  const normalizedQuery = normalizeDistrictSearch(query);
  if (!normalizedQuery) return [];

  return BANGLADESH_DISTRICTS.filter((district) =>
    [district.name, district.bnName, ...district.aliases].some((value) =>
      normalizeDistrictSearch(value).includes(normalizedQuery)
    )
  )
    .sort((a, b) => {
      const aStartsWith = [a.name, a.bnName, ...a.aliases].some((value) =>
        normalizeDistrictSearch(value).startsWith(normalizedQuery)
      );
      const bStartsWith = [b.name, b.bnName, ...b.aliases].some((value) =>
        normalizeDistrictSearch(value).startsWith(normalizedQuery)
      );
      return Number(bStartsWith) - Number(aStartsWith) || a.name.localeCompare(b.name);
    })
    .slice(0, 8);
}

export function getDistrictById(id: string): BangladeshDistrict | undefined {
  return BANGLADESH_DISTRICTS.find((district) => district.id === id);
}
