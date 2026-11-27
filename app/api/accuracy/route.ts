import { NextResponse } from "next/server";
import {
  getPendingForecasts,
  updateObservedTemperatures,
} from "@/lib/supabase";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authorization = request.headers.get("authorization");
    return authorization === `Bearer ${secret}`;
  }

  return (
    process.env.NODE_ENV !== "production" ||
    request.headers.get("x-vercel-cron") === "1"
  );
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setUTCDate(today.getUTCDate() - 1);

  const yesterdayDate = yesterday.toISOString().slice(0, 10);
  const todayDate = today.toISOString().slice(0, 10);
  const pending = await getPendingForecasts(
    `${yesterdayDate}T00:00`,
    `${todayDate}T00:00`
  );

  if (pending === null) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  if (pending.length === 0) {
    return NextResponse.json({
      updated: 0,
      date: yesterdayDate,
      message: "No pending forecast snapshots.",
    });
  }

  const locations = new Map<
    string,
    { latitude: number; longitude: number }
  >();
  for (const row of pending) {
    const key = `${row.latitude.toFixed(2)},${row.longitude.toFixed(2)}`;
    locations.set(key, {
      latitude: Number(row.latitude.toFixed(2)),
      longitude: Number(row.longitude.toFixed(2)),
    });
  }

  const updates: Array<{
    latitude: number;
    longitude: number;
    forecast_time: string;
    actual_temperature: number;
  }> = [];

  for (const location of locations.values()) {
    const params = new URLSearchParams({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      start_date: yesterdayDate,
      end_date: yesterdayDate,
      hourly: "temperature_2m",
      timezone: "auto",
    });

    let response: Response;
    try {
      response = await fetch(
        `https://archive-api.open-meteo.com/v1/archive?${params}`,
        { next: { revalidate: 86400 } }
      );
    } catch (error) {
      console.error("[api/accuracy] historical weather fetch failed", error);
      continue;
    }

    if (!response.ok) continue;

    const raw = await response.json();
    const times: unknown = raw.hourly?.time;
    const temperatures: unknown = raw.hourly?.temperature_2m;
    if (!Array.isArray(times) || !Array.isArray(temperatures)) continue;

    for (let index = 0; index < times.length; index++) {
      const forecastTime = times[index];
      const actualTemperature = temperatures[index];
      if (
        typeof forecastTime !== "string" ||
        typeof actualTemperature !== "number" ||
        !Number.isFinite(actualTemperature)
      ) {
        continue;
      }

      const predicted = pending.find(
        (row) =>
          row.latitude.toFixed(2) === location.latitude.toFixed(2) &&
          row.longitude.toFixed(2) === location.longitude.toFixed(2) &&
          row.forecast_time === forecastTime
      );

      if (predicted) {
        updates.push({
          latitude: location.latitude,
          longitude: location.longitude,
          forecast_time: forecastTime,
          actual_temperature: actualTemperature,
        });
      }
    }
  }

  const saved = await updateObservedTemperatures(updates);
  if (!saved) {
    return NextResponse.json(
      { error: "Failed to store observed temperatures." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    updated: updates.length,
    date: yesterdayDate,
  });
}
