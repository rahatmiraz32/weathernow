import type { WeatherData } from "./types";

const today = new Date();
const dateAt = (h: number, dayOffset = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, 0, 0, 0);
  return d.toISOString();
};

/**
 * Deterministic pseudo-random in [0, 1).
 * Math.random() cannot be used in module-level constants because the server
 * and client evaluate this module separately, which produces different values
 * and breaks React hydration. Seeded hashing keeps SSR and CSR identical.
 */
function rand(seed: number): number {
  const x = Math.sin(seed) * 10_000;
  return x - Math.floor(x);
}

/**
 * Placeholder data used only for the first paint before the real API
 * responds. `bestWindows` and `insights` are intentionally empty — they are
 * computed by `prepareMock()` in Dashboard.tsx from the hourly array, so any
 * values here would be overwritten anyway.
 */
export const mockData: WeatherData = {
  locationName: "Dhaka, Bangladesh",
  latitude: 23.8103,
  longitude: 90.4125,
  timezone: "Asia/Dhaka",

  current: {
    temperature: 27,
    feelsLike: 29,
    humidity: 62,
    windSpeed: 9,
    windDirection: 180,
    cloudCover: 25,
    precipitation: 0,
    rain: 0,
    pressure: 1012,
    uvIndex: 5,
    isDay: true,
    weatherCode: 2,
  },

  hourly: Array.from({ length: 24 }, (_, h) => {
    // Diurnal curve: coolest ~2 AM, hottest ~2 PM, UV peaks at noon.
    const temp = 22 + 8 * Math.sin(((h - 8) / 24) * Math.PI * 2);
    const hum = 70 - 15 * Math.sin(((h - 8) / 24) * Math.PI * 2);
    const uv = Math.max(0, Math.sin(((h - 6) / 12) * Math.PI) * 6);
    const rain = h >= 14 && h <= 17 ? 45 : 5;
    return {
      time: dateAt(h),
      temperature: Math.round(temp * 10) / 10,
      apparentTemperature: Math.round((temp + 1) * 10) / 10,
      precipitationProbability: rain,
      precipitation: 0,
      rain: 0,
      humidity: Math.round(hum),
      windSpeed: 8 + Math.round(rand(h + 1) * 4),
      weatherCode: h >= 14 && h <= 17 ? 61 : 1,
      isDay: h >= 6 && h < 18,
      uvIndex: Math.round(uv * 10) / 10,
      score: 0, // filled by scoring engine
    };
  }),

  daily: Array.from({ length: 7 }, (_, i) => ({
    date: dateAt(12, i),
    weatherCode: i === 3 ? 61 : i === 5 ? 2 : 1, // one rainy day
    tempMax: 26 + Math.round(rand(i + 100) * 4),
    tempMin: 17 + Math.round(rand(i + 200) * 3),
    apparentTempMax: 28 + Math.round(rand(i + 100) * 4),
    apparentTempMin: 18 + Math.round(rand(i + 200) * 3),
    precipitationProbability: i === 3 ? 70 : 10 + i * 3,
    precipitationSum: i === 3 ? 5 : 0,
    sunrise: dateAt(6, i),
    sunset: dateAt(18, i),
    uvIndexMax: 6,
    windSpeedMax: 12,
  })),

  currentTime: dateAt(today.getHours()),
  bestWindows: [], // computed by prepareMock()
  insights: [],    // computed by prepareMock()

  accuracy: {
    daily: 86,
    rolling7Day: 83,
    observations: 168,
  },
};