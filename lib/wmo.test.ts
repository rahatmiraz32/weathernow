import { describe, expect, it } from "vitest";
import {
  getWeatherCategory,
  getWeatherDescription,
  getWeatherIcon,
} from "./wmo";

describe("WMO weather codes", () => {
  it.each([
    [0, "Clear sky", "clear"],
    [45, "Fog", "fog"],
    [56, "Light freezing drizzle", "drizzle"],
    [67, "Heavy freezing rain", "rain"],
    [77, "Snow grains", "snow"],
    [82, "Violent rain showers", "rain"],
    [86, "Heavy snow showers", "snow"],
    [99, "Thunderstorm with heavy hail", "storm"],
  ])("maps code %s to a description and category", (code, description, category) => {
    expect(getWeatherDescription(code)).toBe(description);
    expect(getWeatherCategory(code)).toBe(category);
  });

  it("returns an icon for night conditions and unknown codes", () => {
    expect(getWeatherIcon(0, false)).toBeDefined();
    expect(getWeatherDescription(-1)).toBe("Unknown");
  });
});
