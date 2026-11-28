export type Unit = "C" | "F";

export interface HourlyPoint {
  time: string;                        // ISO
  temperature: number | null;          // °C
  apparentTemperature: number | null;
  precipitationProbability: number | null; // 0–100
  precipitation: number | null;         // mm
  rain: number | null;                  // mm
  humidity: number | null;             // 0–100
  windSpeed: number | null;            // km/h
  weatherCode: number | null;
  isDay: boolean | null;
  uvIndex: number | null;              // 0–11+
  score: number;                       // 0–100
}

export interface CurrentWeather {
  temperature: number | null;
  feelsLike: number | null;
  humidity: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  cloudCover: number | null;
  precipitation: number | null;
  rain: number | null;
  pressure: number | null;
  uvIndex: number | null;
  isDay: boolean | null;
  weatherCode: number | null;
}

export interface DailyForecast {
  date: string;                        // ISO date
  weatherCode: number | null;
  tempMax: number | null;
  tempMin: number | null;
  apparentTempMax: number | null;
  apparentTempMin: number | null;
  precipitationProbability: number | null;
  precipitationSum: number | null;
  sunrise: string | null;
  sunset: string | null;
  uvIndexMax: number | null;
  windSpeedMax: number | null;
}

export interface BestWindow {
  start: string;                       // ISO
  end: string;                         // ISO
  score: number;
}

export type InsightKind = "heat" | "rain" | "uv" | "wind";

export interface Insight {
  kind: InsightKind;
  message: string;
}

export interface WeatherData {
  locationName: string;
  districtId?: string;
  divisionName?: string;
  divisionBnName?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  currentTime: string;
  current: CurrentWeather;
  hourly: HourlyPoint[];
  daily: DailyForecast[];
  bestWindows: BestWindow[];
  insights: Insight[];
  accuracy: {
    daily: number | null;              // 0–100
    rolling7Day: number;
    observations: number;
  } | null;
}