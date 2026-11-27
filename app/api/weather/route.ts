import { NextResponse } from "next/server";
import { findBestWindows, generateInsights, scoreHours } from "@/lib/scoring";
import type { WeatherData, HourlyPoint, DailyForecast } from "@/lib/types";
import { summarizeAccuracy, type AccuracyRow } from "@/lib/accuracy";
import {
  getForecastAccuracy,
  saveForecastSnapshots,
} from "@/lib/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");

  const latitude = Number(lat);
  const longitude = Number(lon);
  let locationName = searchParams.get("name")?.trim() ?? "";

  try {
    if (
      !lat ||
      !lon ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        { error: "Valid latitude and longitude are required." },
        { status: 400 }
      );
    }

    if (!locationName) {
      locationName = `My location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;
    }

    let weatherRes: Response;
    try {
      weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
          `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
          `&hourly=temperature_2m,precipitation_probability,relative_humidity_2m,wind_speed_10m,uv_index` +
          `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
          `&timezone=auto&forecast_days=7`,
        { next: { revalidate: 1800 } }
      );
    } catch (error) {
      console.error("[api/weather] weather fetch failed", error);
      return NextResponse.json(
        { error: "Weather service unavailable." },
        { status: 502 }
      );
    }

    if (!weatherRes.ok) {
      return NextResponse.json(
        { error: "Weather service unavailable." },
        { status: 502 }
      );
    }

    const raw = await weatherRes.json();

    // 3. Normalize
    const hourly: HourlyPoint[] = raw.hourly.time.map((time: string, i: number) => ({
      time,
      temperature: raw.hourly.temperature_2m[i],
      precipitationProbability: raw.hourly.precipitation_probability[i] ?? 0,
      humidity: raw.hourly.relative_humidity_2m[i],
      windSpeed: raw.hourly.wind_speed_10m[i],
      uvIndex: raw.hourly.uv_index[i],
      score: 0, // filled by scoreHours
    }));

    const daily: DailyForecast[] = raw.daily.time.map((date: string, i: number) => ({
      date,
      weatherCode: raw.daily.weather_code[i],
      tempMax: raw.daily.temperature_2m_max[i],
      tempMin: raw.daily.temperature_2m_min[i],
      precipitationProbability: raw.daily.precipitation_probability_max[i] ?? 0,
    }));

    // 4. Score server-side
    const scoredHourly = scoreHours(hourly);

    const normalizedLatitude = Number(latitude.toFixed(2));
    const normalizedLongitude = Number(longitude.toFixed(2));
    const currentTime = typeof raw.current.time === "string"
      ? raw.current.time
      : raw.hourly.time[0];

    await saveForecastSnapshots(
      scoredHourly
        .filter((hour) => hour.time >= currentTime)
        .map((hour) => ({
          latitude: normalizedLatitude,
          longitude: normalizedLongitude,
          forecast_time: hour.time,
          predicted_temperature: hour.temperature,
        }))
    );

    const accuracyRows = await getForecastAccuracy(
      normalizedLatitude,
      normalizedLongitude
    );
    const accuracy = accuracyRows
      ? summarizeAccuracy(accuracyRows as AccuracyRow[])
      : null;

    const data: WeatherData = {
      locationName,
      latitude,
      longitude,
      timezone: raw.timezone,
      current: {
        temperature: raw.current.temperature_2m,
        feelsLike: raw.current.apparent_temperature,
        humidity: raw.current.relative_humidity_2m,
        windSpeed: raw.current.wind_speed_10m,
        weatherCode: raw.current.weather_code,
      },
      hourly: scoredHourly,
      daily,
      bestWindows: findBestWindows(scoredHourly),
      insights: generateInsights(scoredHourly),
      accuracy,
    };

    return NextResponse.json(data);
  } catch (err) {
    console.error("[api/weather]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}