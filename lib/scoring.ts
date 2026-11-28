import type { BestWindow, HourlyPoint, Insight } from "./types";

// ─── Sub-score normalizers ──────────────────────────────────────────────
// Each returns 0–100, higher = more comfortable. These are the "atoms" the
// weighted sum composes; keep them pure so they're trivially testable.

export function tempComfort(celsius: number): number {
  // 20–28°C is the ideal band (per proposal). Linear penalty outside it.
  if (celsius >= 20 && celsius <= 28) return 100;
  if (celsius < 20) return Math.max(0, 100 - (20 - celsius) * 8);
  return Math.max(0, 100 - (celsius - 28) * 8);
}

export function rainComfort(probability: number): number {
  // precipitationProbability is already 0–100; invert it.
  return Math.max(0, Math.min(100, 100 - probability));
}

export function humidityComfort(humidity: number): number {
  // 40–60% is comfortable. Dhaka often sits at 75–85%, so the high-side
  // penalty is gentle — otherwise no window would ever score well.
  if (humidity >= 40 && humidity <= 60) return 100;
  if (humidity < 40) return Math.max(0, 100 - (40 - humidity) * 2);
  return Math.max(0, 100 - (humidity - 60) * 2);
}

export function windComfort(kmh: number): number {
  // Calm-to-mild is fine for going out; penalty kicks in above 25 km/h.
  if (kmh <= 25) return 100;
  return Math.max(0, 100 - (kmh - 25) * 4);
}

export function uvComfort(uv: number): number {
  // UV ≤ 5 is safe without special precaution (per proposal).
  if (uv <= 5) return 100;
  return Math.max(0, 100 - (uv - 5) * 15);
}

// ─── Weights (must sum to 1) ────────────────────────────────────────────
export const WEIGHTS = {
  temp: 0.30,
  rain: 0.30,
  humidity: 0.15,
  wind: 0.10,
  uv: 0.15,
} as const;

// ─── Hourly score ───────────────────────────────────────────────────────
export function scoreHour(hour: HourlyPoint): number {
  const raw =
    WEIGHTS.temp * tempComfort(hour.temperature ?? 24) +
    WEIGHTS.rain * rainComfort(hour.precipitationProbability ?? 0) +
    WEIGHTS.humidity * humidityComfort(hour.humidity ?? 50) +
    WEIGHTS.wind * windComfort(hour.windSpeed ?? 0) +
    WEIGHTS.uv * uvComfort(hour.uvIndex ?? 0);
  return Math.round(Math.max(0, Math.min(100, raw)));
}

export function scoreHours(hourly: HourlyPoint[]): HourlyPoint[] {
  return hourly.map((h) => ({ ...h, score: scoreHour(h) }));
}

// ─── Best window finder ─────────────────────────────────────────────────
// Sliding average over `windowSize` adjacent hours, top `count`
// non-overlapping windows. For windowSize=2 starting at hour i, the window
// covers hours i and i+1, and its end time is hour i+1 + 1h, so it reads
// as e.g. "4 PM – 6 PM".

export function findBestWindows(
  hourly: HourlyPoint[],
  windowSize = 2,
  count = 3
): BestWindow[] {
  if (hourly.length < windowSize) return [];

  const scored = hourly.every((h) => h.score === undefined || h.score === 0)
    ? scoreHours(hourly)
    : hourly;

  type Candidate = { startIdx: number; score: number };
  const candidates: Candidate[] = [];

  for (let i = 0; i <= scored.length - windowSize; i++) {
    let sum = 0;
    for (let j = 0; j < windowSize; j++) sum += scored[i + j].score;
    candidates.push({ startIdx: i, score: Math.round(sum / windowSize) });
  }

  candidates.sort((a, b) => b.score - a.score);

  const picked: Candidate[] = [];
  for (const c of candidates) {
    if (picked.length >= count) break;
    const end = c.startIdx + windowSize - 1;
    const overlaps = picked.some(
      (p) => c.startIdx <= p.startIdx + windowSize - 1 && end >= p.startIdx
    );
    if (!overlaps) picked.push(c);
  }

  return picked.map((c) => {
    const start = scored[c.startIdx].time;
    const lastHourMs = new Date(
      scored[c.startIdx + windowSize - 1].time
    ).getTime();
    return {
      start,
      end: new Date(lastHourMs + 60 * 60 * 1000).toISOString(),
      score: c.score,
    };
  });
}

// ─── Insight generation ─────────────────────────────────────────────────
// Rules-based, per proposal. Kept here so the API route and any consumer
// share one source of truth.
export function generateInsights(hourly: HourlyPoint[]): Insight[] {
  if (hourly.length === 0) return [];
  const insights: Insight[] = [];

  const maxUv = Math.max(...hourly.map((h) => h.uvIndex ?? 0));
  if (maxUv > 7) {
    insights.push({
      kind: "uv",
      message: `UV peaks near ${Math.round(maxUv)} today — use sunscreen and seek shade around midday.`,
    });
  }

  const maxRain = Math.max(
    ...hourly.map((h) => h.precipitationProbability ?? 0)
  );
  if (maxRain >= 50) {
    insights.push({
      kind: "rain",
      message: "Rain is likely at some point today — carry an umbrella.",
    });
  }

  const maxTemp = Math.max(
    ...hourly.map((h) => h.temperature ?? Number.NEGATIVE_INFINITY)
  );
  if (maxTemp >= 35) {
    insights.push({
      kind: "heat",
      message: `Peak ${Math.round(maxTemp)}°C — stay hydrated and avoid outdoor exertion at midday.`,
    });
  }

  const maxWind = Math.max(...hourly.map((h) => h.windSpeed ?? 0));
  if (maxWind >= 35) {
    insights.push({
      kind: "wind",
      message: "Strong winds expected — secure loose items and expect slower travel.",
    });
  }

  return insights;
}