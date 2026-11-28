import { describe, expect, it } from "vitest";
import {
  findBestWindows,
  generateInsights,
  humidityComfort,
  rainComfort,
  scoreHour,
  scoreHours,
  tempComfort,
  uvComfort,
  WEIGHTS,
  windComfort,
} from "./scoring";
import { mockData } from "./mockData";
import type { HourlyPoint } from "./types";

function makeHour(overrides: Partial<HourlyPoint> = {}): HourlyPoint {
  return {
    time: "2026-11-27T12:00:00.000Z",
    temperature: 24,
    apparentTemperature: 24,
    precipitationProbability: 0,
    precipitation: 0,
    rain: 0,
    humidity: 50,
    windSpeed: 10,
    weatherCode: 0,
    isDay: true,
    uvIndex: 3,
    score: 0,
    ...overrides,
  };
}

describe("weighted sub-scores", () => {
  it("tempComfort: full marks inside 20–28°C, penalized outside", () => {
    expect(tempComfort(20)).toBe(100);
    expect(tempComfort(24)).toBe(100);
    expect(tempComfort(28)).toBe(100);
    expect(tempComfort(19)).toBeLessThan(100);
    expect(tempComfort(29)).toBeLessThan(100);
    expect(tempComfort(5)).toBe(0);   // extreme cold
    expect(tempComfort(45)).toBe(0);  // extreme heat
  });

  it("rainComfort: perfectly inverse to probability", () => {
    expect(rainComfort(0)).toBe(100);
    expect(rainComfort(50)).toBe(50);
    expect(rainComfort(100)).toBe(0);
  });

  it("humidityComfort: peaks in 40–60%, fades outside", () => {
    expect(humidityComfort(50)).toBe(100);
    expect(humidityComfort(30)).toBeLessThan(100);
    expect(humidityComfort(80)).toBeLessThan(100);
  });

  it("windComfort: forgiving up to 25 km/h, then drops", () => {
    expect(windComfort(10)).toBe(100);
    expect(windComfort(25)).toBe(100);
    expect(windComfort(40)).toBeLessThan(100);
  });

  it("uvComfort: full up to 5, penalized above", () => {
    expect(uvComfort(3)).toBe(100);
    expect(uvComfort(5)).toBe(100);
    expect(uvComfort(8)).toBeLessThan(100);
  });
});

describe("scoreHour", () => {
  it("weights sum to 1.0", () => {
    const sum = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
  });

  it("returns 100 for ideal weather", () => {
    expect(scoreHour(makeHour())).toBe(100);
  });

  it("returns a value clamped to [0, 100]", () => {
    const awful = makeHour({
      temperature: 45,
      precipitationProbability: 100,
      humidity: 100,
      windSpeed: 80,
      uvIndex: 11,
    });
    const s = scoreHour(awful);
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(100);
  });

  it("rain dominates the score more than wind", () => {
    const rainy = scoreHour(makeHour({ precipitationProbability: 90 }));
    const windy = scoreHour(makeHour({ windSpeed: 45 }));
    expect(rainy).toBeLessThan(windy); // 30% weight vs 10%
  });
});

describe("findBestWindows", () => {
  it("returns nothing for an empty array", () => {
    expect(findBestWindows([])).toEqual([]);
  });

  it("produces non-overlapping windows, sorted by score descending", () => {
    const hourly = scoreHours(mockData.hourly);
    const windows = findBestWindows(hourly);

    expect(windows.length).toBeGreaterThan(0);
    expect(windows.length).toBeLessThanOrEqual(3);

    for (let i = 1; i < windows.length; i++) {
      expect(windows[i - 1].score).toBeGreaterThanOrEqual(windows[i].score);
    }

    for (let i = 0; i < windows.length; i++) {
      for (let j = i + 1; j < windows.length; j++) {
        const endI = new Date(windows[i].end).getTime();
        const startJ = new Date(windows[j].start).getTime();
        const endJ = new Date(windows[j].end).getTime();
        const startI = new Date(windows[i].start).getTime();
        expect(endI <= startJ || endJ <= startI).toBe(true);
      }
    }
  });

  it("end time is exactly windowSize hours after start hour", () => {
    const hourly = scoreHours(mockData.hourly);
    const [first] = findBestWindows(hourly, 2);
    const deltaMs = new Date(first.end).getTime() - new Date(first.start).getTime();
    expect(deltaMs).toBe(2 * 60 * 60 * 1000);
  });

  it("avoids the mock's afternoon rain hours (14:00–17:00)", () => {
    const hourly = scoreHours(mockData.hourly);
    const windows = findBestWindows(hourly);
    const topStart = new Date(windows[0].start).getUTCHours();
    // Top window should be morning or evening, not the rainy afternoon block
    expect(topStart < 13 || topStart > 17).toBe(true);
  });
});

describe("generateInsights", () => {
  it("returns nothing for mild weather", () => {
    const hourly = Array.from({ length: 6 }, () => makeHour());
    expect(generateInsights(hourly)).toEqual([]);
  });

  it("fires the UV warning above UV 7", () => {
    const hourly = [makeHour({ uvIndex: 9 })];
    const insights = generateInsights(hourly);
    expect(insights.some((i) => i.kind === "uv")).toBe(true);
  });

  it("fires the rain warning at 50%+ probability", () => {
    const hourly = [makeHour({ precipitationProbability: 60 })];
    expect(generateInsights(hourly).some((i) => i.kind === "rain")).toBe(true);
  });

  it("fires the heat warning at 35°C+", () => {
    const hourly = [makeHour({ temperature: 38 })];
    expect(generateInsights(hourly).some((i) => i.kind === "heat")).toBe(true);
  });

  it("fires the wind warning at 35 km/h+", () => {
    const hourly = [makeHour({ windSpeed: 40 })];
    expect(generateInsights(hourly).some((i) => i.kind === "wind")).toBe(true);
  });
});