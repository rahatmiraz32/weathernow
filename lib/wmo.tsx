import {
  Sun, CloudSun, Cloud, CloudFog, CloudDrizzle,
  CloudRain, CloudSnow, CloudRainWind, CloudLightning,
  type LucideIcon,
} from "lucide-react";

interface WmoEntry {
  label: string;
  Icon: LucideIcon;
}

const WMO: Record<number, WmoEntry> = {
  0:  { label: "Clear",              Icon: Sun },
  1:  { label: "Mainly clear",       Icon: Sun },
  2:  { label: "Partly cloudy",      Icon: CloudSun },
  3:  { label: "Overcast",           Icon: Cloud },
  45: { label: "Fog",                Icon: CloudFog },
  48: { label: "Rime fog",           Icon: CloudFog },
  51: { label: "Light drizzle",      Icon: CloudDrizzle },
  53: { label: "Drizzle",            Icon: CloudDrizzle },
  55: { label: "Dense drizzle",      Icon: CloudDrizzle },
  61: { label: "Light rain",         Icon: CloudRain },
  63: { label: "Rain",               Icon: CloudRain },
  65: { label: "Heavy rain",         Icon: CloudRainWind },
  71: { label: "Light snow",         Icon: CloudSnow },
  73: { label: "Snow",               Icon: CloudSnow },
  75: { label: "Heavy snow",         Icon: CloudSnow },
  80: { label: "Rain showers",       Icon: CloudRain },
  81: { label: "Heavy showers",      Icon: CloudRainWind },
  82: { label: "Violent showers",    Icon: CloudRainWind },
  95: { label: "Thunderstorm",       Icon: CloudLightning },
  96: { label: "Thunder + hail",     Icon: CloudLightning },
  99: { label: "Severe thunder",     Icon: CloudLightning },
};

export function getWmo(code: number): WmoEntry {
  return WMO[code] ?? { label: "Unknown", Icon: Cloud };
}