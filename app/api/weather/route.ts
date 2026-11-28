import { NextResponse } from "next/server";
import { findBestWindows, generateInsights, scoreHours } from "@/lib/scoring";
import { getDistrictById } from "@/lib/bangladesh";
import type { WeatherData, HourlyPoint, DailyForecast } from "@/lib/types";
import { summarizeAccuracy, type AccuracyRow } from "@/lib/accuracy";
import {
  getForecastAccuracy,
  saveForecastSnapshots,
} from "@/lib/supabase";

const BANGLADESH_BOUNDS = {
  minLatitude: 20.5,
  maxLatitude: 26.7,
  minLongitude: 88,
  maxLongitude: 92.8,
};

const WEATHER_ENDPOINT = "https://api.open-meteo.com/v1/forecast";

interface OpenMeteoPayload extends Record<string, unknown> {
  current: Record<string, unknown>;
  hourly: Record<string, unknown>;
  daily: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function numericSeries(
  record: Record<string, unknown>,
  key: string,
  length: number
): Array<number | null> | null {
  const series = record[key];
  if (!Array.isArray(series) || series.length !== length) return null;
  return series.map(numberOrNull);
}

function isValidWeatherResponse(raw: unknown): raw is OpenMeteoPayload {
  if (!isRecord(raw) || !isRecord(raw.current) || !isRecord(raw.hourly) || !isRecord(raw.daily)) {
    return false;
  }

  const hourly = raw.hourly;
  const daily = raw.daily;
  const hourlyTimes = hourly.time;
  const dailyTimes = daily.time;
  if (
    !Array.isArray(hourlyTimes) ||
    hourlyTimes.length === 0 ||
    !hourlyTimes.every((time) => typeof time === "string") ||
    !Array.isArray(dailyTimes) ||
    dailyTimes.length !== 7 ||
    !dailyTimes.every((date) => typeof date === "string")
  ) {
    return false;
  }

  const hourlyLength = hourlyTimes.length;
  const dailyLength = dailyTimes.length;
  const hourlyKeys = [
    "temperature_2m",
    "apparent_temperature",
    "precipitation_probability",
    "precipitation",
    "rain",
    "relative_humidity_2m",
    "wind_speed_10m",
    "weather_code",
    "is_day",
    "uv_index",
  ];
  const dailyKeys = [
    "weather_code",
    "temperature_2m_max",
    "temperature_2m_min",
    "apparent_temperature_max",
    "apparent_temperature_min",
    "precipitation_probability_max",
    "precipitation_sum",
    "sunrise",
    "sunset",
    "uv_index_max",
    "wind_speed_10m_max",
  ];

  return (
    hourlyKeys.every(
      (key) => Array.isArray(hourly[key]) && hourly[key].length === hourlyLength
    ) &&
    dailyKeys.every(
      (key) => Array.isArray(daily[key]) && daily[key].length === dailyLength
    ) &&
    typeof raw.current.time === "string"
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const districtId = searchParams.get("district");
  const district = districtId ? getDistrictById(districtId) : undefined;

  if (districtId && !district) {
    return NextResponse.json({ error: "District not found." }, { status: 404 });
  }

  const latitude = district
    ? district.latitude
    : Number(searchParams.get("lat"));
  const longitude = district
    ? district.longitude
    : Number(searchParams.get("lon"));

  if (
    (!districtId && (!searchParams.has("lat") || !searchParams.has("lon"))) ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < BANGLADESH_BOUNDS.minLatitude ||
    latitude > BANGLADESH_BOUNDS.maxLatitude ||
    longitude < BANGLADESH_BOUNDS.minLongitude ||
    longitude > BANGLADESH_BOUNDS.maxLongitude
  ) {
    return NextResponse.json(
      { error: "A valid Bangladesh district or coordinate pair is required." },
      { status: 400 }
    );
  }

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,cloud_cover,uv_index",
    hourly:
      "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,rain,weather_code,wind_speed_10m,is_day,uv_index",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,precipitation_sum,sunrise,sunset,uv_index_max,wind_speed_10m_max",
    timezone: "Asia/Dhaka",
    forecast_days: "7",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
    precipitation_unit: "mm",
  });

  let weatherResponse: Response;
  try {
    weatherResponse = await fetch(`${WEATHER_ENDPOINT}?${params}`, {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    console.error("[api/weather] weather fetch failed", error);
    return NextResponse.json(
      { error: "Weather service unavailable. Please try again." },
      { status: 502 }
    );
  }

  if (!weatherResponse.ok) {
    return NextResponse.json(
      { error: "Weather service unavailable. Please try again." },
      { status: 502 }
    );
  }

  let raw: unknown;
  try {
    raw = await weatherResponse.json();
  } catch (error) {
    console.error("[api/weather] invalid weather response JSON", error);
    return NextResponse.json(
      { error: "Weather service returned an invalid response." },
      { status: 502 }
    );
  }

  if (!isValidWeatherResponse(raw)) {
    return NextResponse.json(
      { error: "Weather service returned incomplete forecast data." },
      { status: 502 }
    );
  }

  const currentRaw = raw.current;
  const hourlyRaw = raw.hourly;
  const dailyRaw = raw.daily;
  const hourlyTimes = hourlyRaw.time as string[];
  const dailyTimes = dailyRaw.time as string[];

  const hourlyFields = {
    temperature: numericSeries(hourlyRaw, "temperature_2m", hourlyTimes.length)!,
    apparentTemperature: numericSeries(
      hourlyRaw,
      "apparent_temperature",
      hourlyTimes.length
    )!,
    precipitationProbability: numericSeries(
      hourlyRaw,
      "precipitation_probability",
      hourlyTimes.length
    )!,
    precipitation: numericSeries(hourlyRaw, "precipitation", hourlyTimes.length)!,
    rain: numericSeries(hourlyRaw, "rain", hourlyTimes.length)!,
    humidity: numericSeries(
      hourlyRaw,
      "relative_humidity_2m",
      hourlyTimes.length
    )!,
    windSpeed: numericSeries(hourlyRaw, "wind_speed_10m", hourlyTimes.length)!,
    weatherCode: numericSeries(hourlyRaw, "weather_code", hourlyTimes.length)!,
    uvIndex: numericSeries(hourlyRaw, "uv_index", hourlyTimes.length)!,
  };
  const hourlyIsDay = hourlyRaw.is_day as unknown[];
  const hourly: HourlyPoint[] = hourlyTimes.map((time, index) => ({
    time,
    temperature: hourlyFields.temperature[index],
    apparentTemperature: hourlyFields.apparentTemperature[index],
    precipitationProbability: hourlyFields.precipitationProbability[index],
    precipitation: hourlyFields.precipitation[index],
    rain: hourlyFields.rain[index],
    humidity: hourlyFields.humidity[index],
    windSpeed: hourlyFields.windSpeed[index],
    weatherCode: hourlyFields.weatherCode[index],
    isDay: typeof hourlyIsDay[index] === "number"
      ? hourlyIsDay[index] === 1
      : null,
    uvIndex: hourlyFields.uvIndex[index],
    score: 0,
  }));

  const dailyFields = {
    weatherCode: numericSeries(dailyRaw, "weather_code", dailyTimes.length)!,
    tempMax: numericSeries(dailyRaw, "temperature_2m_max", dailyTimes.length)!,
    tempMin: numericSeries(dailyRaw, "temperature_2m_min", dailyTimes.length)!,
    apparentTempMax: numericSeries(
      dailyRaw,
      "apparent_temperature_max",
      dailyTimes.length
    )!,
    apparentTempMin: numericSeries(
      dailyRaw,
      "apparent_temperature_min",
      dailyTimes.length
    )!,
    precipitationProbability: numericSeries(
      dailyRaw,
      "precipitation_probability_max",
      dailyTimes.length
    )!,
    precipitationSum: numericSeries(
      dailyRaw,
      "precipitation_sum",
      dailyTimes.length
    )!,
    uvIndexMax: numericSeries(dailyRaw, "uv_index_max", dailyTimes.length)!,
    windSpeedMax: numericSeries(
      dailyRaw,
      "wind_speed_10m_max",
      dailyTimes.length
    )!,
  };
  const dailySunrises = dailyRaw.sunrise as unknown[];
  const dailySunsets = dailyRaw.sunset as unknown[];
  const daily: DailyForecast[] = dailyTimes.map((date, index) => ({
    date,
    weatherCode: dailyFields.weatherCode[index],
    tempMax: dailyFields.tempMax[index],
    tempMin: dailyFields.tempMin[index],
    apparentTempMax: dailyFields.apparentTempMax[index],
    apparentTempMin: dailyFields.apparentTempMin[index],
    precipitationProbability: dailyFields.precipitationProbability[index],
    precipitationSum: dailyFields.precipitationSum[index],
    sunrise: stringOrNull(dailySunrises[index]),
    sunset: stringOrNull(dailySunsets[index]),
    uvIndexMax: dailyFields.uvIndexMax[index],
    windSpeedMax: dailyFields.windSpeedMax[index],
  }));

  const scoredHourly = scoreHours(hourly);
  const normalizedLatitude = Number(latitude.toFixed(2));
  const normalizedLongitude = Number(longitude.toFixed(2));
  const currentTime = currentRaw.time as string;
  let accuracy: WeatherData["accuracy"] = null;

  try {
    await saveForecastSnapshots(
      scoredHourly
        .flatMap((hour) =>
          hour.time >= currentTime && hour.temperature !== null
            ? [{
                latitude: normalizedLatitude,
                longitude: normalizedLongitude,
                forecast_time: hour.time,
                predicted_temperature: hour.temperature,
              }]
            : []
        )
    );

    const accuracyRows = await getForecastAccuracy(
      normalizedLatitude,
      normalizedLongitude
    );
    accuracy = accuracyRows
      ? summarizeAccuracy(accuracyRows as AccuracyRow[])
      : null;
  } catch (error) {
    console.error("[api/weather] forecast accuracy storage failed", error);
  }

  const locationName = district
    ? `${district.name}, ${district.division}, Bangladesh`
    : searchParams.get("name")?.trim() ||
      `My location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;

  const data: WeatherData = {
    locationName,
    ...(district && {
      districtId: district.id,
      divisionName: district.division,
      divisionBnName: district.divisionBn,
    }),
    latitude,
    longitude,
    timezone: stringOrNull(raw.timezone) ?? "Asia/Dhaka",
    currentTime,
    current: {
      temperature: numberOrNull(currentRaw.temperature_2m),
      feelsLike: numberOrNull(currentRaw.apparent_temperature),
      humidity: numberOrNull(currentRaw.relative_humidity_2m),
      windSpeed: numberOrNull(currentRaw.wind_speed_10m),
      windDirection: numberOrNull(currentRaw.wind_direction_10m),
      cloudCover: numberOrNull(currentRaw.cloud_cover),
      precipitation: numberOrNull(currentRaw.precipitation),
      rain: numberOrNull(currentRaw.rain),
      pressure: numberOrNull(currentRaw.surface_pressure),
      uvIndex: numberOrNull(currentRaw.uv_index),
      isDay: typeof currentRaw.is_day === "number"
        ? currentRaw.is_day === 1
        : null,
      weatherCode: numberOrNull(currentRaw.weather_code),
    },
    hourly: scoredHourly,
    daily,
    bestWindows: findBestWindows(scoredHourly),
    insights: generateInsights(scoredHourly),
    accuracy,
  };

  return NextResponse.json(data);
}
