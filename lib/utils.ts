import type { Unit } from "./types";

export function toDisplayTemp(c: number, unit: Unit): number {
  return unit === "C" ? Math.round(c) : Math.round((c * 9) / 5 + 32);
}

export function formatHour(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    hour12: true,
  });                                     // "4 PM"
}

export function formatWindow(start: string, end: string): string {
  return `${formatHour(start)} – ${formatHour(end)}`;
}

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });                                     // "Mon, Nov 26"
}

export function scoreLabel(score: number): "Excellent" | "Good" | "Fair" | "Poor" {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  return "Poor";
}