import { describe, expect, it } from "vitest";
import {
  calculateTemperatureAccuracy,
  summarizeAccuracy,
} from "./accuracy";

describe("forecast accuracy", () => {
  it("returns 100 for an exact temperature match", () => {
    expect(calculateTemperatureAccuracy(25, 25)).toBe(100);
  });

  it("handles zero actual temperatures safely", () => {
    expect(calculateTemperatureAccuracy(0, 0)).toBe(100);
    expect(calculateTemperatureAccuracy(2, 0)).toBe(0);
  });

  it("bounds accuracy to 0 through 100", () => {
    expect(calculateTemperatureAccuracy(100, 10)).toBe(0);
    expect(calculateTemperatureAccuracy(10, 10)).toBe(100);
  });

  it("summarizes daily and rolling accuracy", () => {
    const result = summarizeAccuracy([
      {
        forecast_time: "2026-11-26T10:00",
        predicted_temperature: 20,
        actual_temperature: 20,
      },
      {
        forecast_time: "2026-11-26T11:00",
        predicted_temperature: 22,
        actual_temperature: 20,
      },
      {
        forecast_time: "2026-11-27T10:00",
        predicted_temperature: 25,
        actual_temperature: 25,
      },
    ]);

    expect(result?.observations).toBe(3);
    expect(result?.daily).toBe(100);
    expect(result?.rolling7Day).toBeGreaterThan(70);
  });

  it("returns null until an observation exists", () => {
    expect(
      summarizeAccuracy([
        {
          forecast_time: "2026-11-27T10:00",
          predicted_temperature: 25,
          actual_temperature: null,
        },
      ])
    ).toBeNull();
  });
});
