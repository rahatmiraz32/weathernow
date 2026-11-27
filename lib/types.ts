export type Unit = "C" | "F";

export interface HourlyPoint {
  time: string;                        // ISO
  temperature: number;                 // °C
  precipitationProbability: number;    // 0–100
  humidity: number;                    // 0–100
  windSpeed: number;                   // km/h
  uvIndex: number;                     // 0–11+
  score: number;                       // 0–100
}

export interface CurrentWeather {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
}

export interface DailyForecast {
  date: string;                        // ISO date
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationProbability: number;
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
  latitude: number;
  longitude: number;
  timezone: string;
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