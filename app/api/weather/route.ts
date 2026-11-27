import { NextResponse } from "next/server";
import { findBestWindows, generateInsights, scoreHours } from "@/lib/scoring";
import type { WeatherData, HourlyPoint, DailyForecast } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city");
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");

  let latitude: number;
  let longitude: number;
  let locationName = "";

  try {
    // 1. Resolve coordinates
    if (city) {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
        { next: { revalidate: 86400 } } // cache geocoding for 24h
      );
      const geo = await geoRes.json();
      if (!geo.results?.length) {
        return NextResponse.json({ error: "City not found" }, { status: 404 });
      }
      latitude = geo.results[0].latitude;
      longitude = geo.results[0].longitude;
      locationName = `${geo.results[0].name}, ${geo.results[0].country_code}`;
    } else if (lat && lon) {
      latitude = Number(lat);
      longitude = Number(lon);
      locationName = `My location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;
    } else {
      return NextResponse.json({ error: "city or lat/lon required" }, { status: 400 });
    }

    // 2. Fetch weather
    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
        `&hourly=temperature_2m,precipitation_probability,relative_humidity_2m,wind_speed_10m,uv_index` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
        `&timezone=auto&forecast_days=7`,
      { next: { revalidate: 1800 } } // cache weather for 30 min
    );

    if (!weatherRes.ok) {
      return NextResponse.json({ error: "Weather service unavailable" }, { status: 502 });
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
      accuracy: null, // comes from Supabase later
    };

    return NextResponse.json(data);
  } catch (err) {
    console.error("[api/weather]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}