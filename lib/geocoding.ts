export interface LocationMatch {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code: string;
  admin1?: string;
}

export function prioritizeBangladesh(
  globalResults: LocationMatch[],
  bangladeshResults: LocationMatch[]
): LocationMatch[] {
  const seen = new Set<string>();
  const results = [...bangladeshResults, ...globalResults].sort(
    (a, b) =>
      Number(b.country_code.toUpperCase() === "BD") -
      Number(a.country_code.toUpperCase() === "BD")
  );

  return results.filter((result) => {
    const key = String(result.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function formatLocationName(location: LocationMatch): string {
  const region = location.admin1 ? `, ${location.admin1}` : "";
  return `${location.name}${region}, ${location.country}`;
}
