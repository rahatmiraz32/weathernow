import { NextResponse } from "next/server";
import {
  prioritizeBangladesh,
  type LocationMatch,
} from "@/lib/geocoding";

function getResults(data: unknown): LocationMatch[] {
  if (!data || typeof data !== "object" || !("results" in data)) return [];
  const results = data.results;
  if (!Array.isArray(results)) return [];

  return results.filter(
    (result): result is LocationMatch =>
      result !== null &&
      typeof result === "object" &&
      typeof result.id === "number" &&
      typeof result.name === "string" &&
      typeof result.latitude === "number" &&
      typeof result.longitude === "number" &&
      typeof result.country === "string" &&
      typeof result.country_code === "string"
  );
}

export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get("name")?.trim();
  if (!name) {
    return NextResponse.json({ error: "A location name is required." }, { status: 400 });
  }

  const baseUrl = "https://geocoding-api.open-meteo.com/v1/search";
  const params = `name=${encodeURIComponent(name)}&count=10&language=en&format=json`;

  try {
    const [globalResponse, bangladeshResponse] = await Promise.all([
      fetch(`${baseUrl}?${params}`, { next: { revalidate: 86400 } }),
      fetch(`${baseUrl}?${params}&countryCode=BD`, {
        next: { revalidate: 86400 },
      }),
    ]);

    if (!globalResponse.ok || !bangladeshResponse.ok) {
      return NextResponse.json(
        { error: "Location service unavailable." },
        { status: 502 }
      );
    }

    const [globalData, bangladeshData] = await Promise.all([
      globalResponse.json(),
      bangladeshResponse.json(),
    ]);
    const results = prioritizeBangladesh(
      getResults(globalData),
      getResults(bangladeshData)
    );

    if (results.length === 0) {
      return NextResponse.json(
        { error: "No matching location found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ results });
  } catch (error) {
    console.error("[api/geocoding]", error);
    return NextResponse.json(
      { error: "Location service unavailable." },
      { status: 502 }
    );
  }
}
