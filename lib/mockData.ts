import type { WeatherData } from "./types";

const today = new Date();
const dateAt = (h: number, dayOffset = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, 0, 0, 0);
  return d.toISOString();
};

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
    weatherCode: 2,
  },

  hourly: Array.from({ length: 24 }, (_, h) => {
    // Simple diurnal curve: cool at 5am, hot at 2pm
    const temp = 22 + 8 * Math.sin(((h - 8) / 24) * Math.PI * 2);
    const hum  = 70 - 15 * Math.sin(((h - 8) / 24) * Math.PI * 2);
    const uv   = Math.max(0, Math.sin(((h - 6) / 12) * Math.PI) * 6);
    const rain = h >= 14 && h <= 17 ? 45 : 5;
    return {
      time: dateAt(h),
      temperature: Math.round(temp * 10) / 10,
      precipitationProbability: rain,
      humidity: Math.round(hum),
      windSpeed: 8 + Math.round(Math.random() * 4),
      uvIndex: Math.round(uv * 10) / 10,
      score: 0,                          // filled by scoring engine later
    };
  }),

  daily: Array.from({ length: 7 }, (_, i) => ({
    date: dateAt(12, i),
    weatherCode: i === 3 ? 61 : i === 5 ? 2 : 1,   // one rainy day
    tempMax: 26 + Math.round(Math.random() * 4),
    tempMin: 17 + Math.round(Math.random() * 3),
    precipitationProbability: i === 3 ? 70 : 10 + i * 3,
  })),

  bestWindows: [
    { start: dateAt(7),  end: dateAt(9),  score: 91 },
    { start: dateAt(17), end: dateAt(19), score: 84 },
    { start: dateAt(6),  end: dateAt(8),  score: 78 },
  ],

  insights: [
    { kind: "uv",   message: "UV peaks around 1 PM — use sunscreen before noon." },
    { kind: "rain", message: "Light rain likely between 2–6 PM — carry an umbrella." },
  ],

  accuracy: {
    daily: 86,
    rolling7Day: 83,
  },
};