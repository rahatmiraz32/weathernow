import {
  Sun, CloudSun, Cloud, CloudFog, CloudDrizzle,
  CloudRain, CloudSnow, CloudRainWind, CloudLightning,
  Moon,
  type LucideIcon,
} from "lucide-react";

interface WmoEntry {
  label: string;
  Icon: LucideIcon;
  category: "clear" | "cloudy" | "fog" | "drizzle" | "rain" | "snow" | "storm";
}

const WMO: Record<number, WmoEntry> = {
  0:  { label: "Clear sky", Icon: Sun, category: "clear" },
  1:  { label: "Mainly clear", Icon: Sun, category: "clear" },
  2:  { label: "Partly cloudy", Icon: CloudSun, category: "cloudy" },
  3:  { label: "Overcast", Icon: Cloud, category: "cloudy" },
  45: { label: "Fog", Icon: CloudFog, category: "fog" },
  48: { label: "Rime fog", Icon: CloudFog, category: "fog" },
  51: { label: "Light drizzle", Icon: CloudDrizzle, category: "drizzle" },
  53: { label: "Drizzle", Icon: CloudDrizzle, category: "drizzle" },
  55: { label: "Dense drizzle", Icon: CloudDrizzle, category: "drizzle" },
  56: { label: "Light freezing drizzle", Icon: CloudDrizzle, category: "drizzle" },
  57: { label: "Dense freezing drizzle", Icon: CloudDrizzle, category: "drizzle" },
  61: { label: "Light rain", Icon: CloudRain, category: "rain" },
  63: { label: "Rain", Icon: CloudRain, category: "rain" },
  65: { label: "Heavy rain", Icon: CloudRainWind, category: "rain" },
  66: { label: "Light freezing rain", Icon: CloudRain, category: "rain" },
  67: { label: "Heavy freezing rain", Icon: CloudRainWind, category: "rain" },
  71: { label: "Light snow", Icon: CloudSnow, category: "snow" },
  73: { label: "Snow", Icon: CloudSnow, category: "snow" },
  75: { label: "Heavy snow", Icon: CloudSnow, category: "snow" },
  77: { label: "Snow grains", Icon: CloudSnow, category: "snow" },
  80: { label: "Rain showers", Icon: CloudRain, category: "rain" },
  81: { label: "Heavy rain showers", Icon: CloudRainWind, category: "rain" },
  82: { label: "Violent rain showers", Icon: CloudRainWind, category: "rain" },
  85: { label: "Snow showers", Icon: CloudSnow, category: "snow" },
  86: { label: "Heavy snow showers", Icon: CloudSnow, category: "snow" },
  95: { label: "Thunderstorm", Icon: CloudLightning, category: "storm" },
  96: { label: "Thunderstorm with hail", Icon: CloudLightning, category: "storm" },
  99: { label: "Thunderstorm with heavy hail", Icon: CloudLightning, category: "storm" },
};

const UNKNOWN: WmoEntry = {
  label: "Unknown",
  Icon: Cloud,
  category: "cloudy",
};

export function getWmo(code: number, isDay = true): WmoEntry {
  const entry = WMO[code] ?? UNKNOWN;
  if (!isDay && (code === 0 || code === 1)) {
    return { ...entry, Icon: Moon };
  }
  if (!isDay && code === 2) {
    return { ...entry, Icon: Cloud };
  }
  return entry;
}

export function getWeatherDescription(code: number): string {
  return getWmo(code).label;
}

export function getWeatherIcon(code: number, isDay = true): LucideIcon {
  return getWmo(code, isDay).Icon;
}

export function getWeatherCategory(code: number): WmoEntry["category"] {
  return getWmo(code).category;
}