import { describe, expect, it } from "vitest";
import {
  BANGLADESH_DISTRICTS,
  BANGLADESH_DIVISIONS,
  searchDistricts,
} from "./bangladesh";

describe("Bangladesh district database", () => {
  it("contains 64 named districts across the eight divisions", () => {
    expect(BANGLADESH_DISTRICTS).toHaveLength(64);
    expect(BANGLADESH_DIVISIONS).toHaveLength(8);
    expect(new Set(BANGLADESH_DISTRICTS.map((district) => district.id)).size).toBe(64);
    expect(
      new Set(
        BANGLADESH_DISTRICTS.map(
          (district) => `${district.latitude},${district.longitude}`
        )
      ).size
    ).toBe(64);
    expect(
      BANGLADESH_DIVISIONS.map(
        (division) =>
          BANGLADESH_DISTRICTS.filter(
            (district) => district.division === division.name
          ).length
      )
    ).toEqual([6, 11, 13, 10, 8, 8, 4, 4]);

    for (const district of BANGLADESH_DISTRICTS) {
      expect(district.name).not.toBe("");
      expect(district.bnName).not.toBe("");
      expect(Number.isFinite(district.latitude)).toBe(true);
      expect(Number.isFinite(district.longitude)).toBe(true);
      expect(district.latitude).toBeGreaterThanOrEqual(20.5);
      expect(district.latitude).toBeLessThanOrEqual(26.7);
      expect(district.longitude).toBeGreaterThanOrEqual(88);
      expect(district.longitude).toBeLessThanOrEqual(92.8);
      expect(BANGLADESH_DIVISIONS.some((division) => division.name === district.division))
        .toBe(true);
    }
  });

  it.each([
    ["Dhaka", "Dhaka"],
    ["Chattogram", "Chattogram"],
    ["Sylhet", "Sylhet"],
    ["Rajshahi", "Rajshahi"],
    ["Cumilla", "Cumilla"],
    ["Rangpur", "Rangpur"],
    ["বরিশাল", "Barishal"],
    ["ঢাকা", "Dhaka"],
    ["আ", undefined],
  ])("searches district names in English and Bangla: %s", (query, expectedName) => {
    const matches = searchDistricts(query);
    if (query === "আ") {
      expect(matches).toEqual([]);
    } else {
      expect(matches.length).toBeGreaterThan(0);
    }
    if (expectedName) {
      expect(matches.some((district) => district.name === expectedName)).toBe(true);
    }
  });

  it("supports current spellings and common legacy spellings", () => {
    expect(searchDistricts("Chapainawabganj")[0].name).toBe("Chapainawabganj");
    expect(searchDistricts("Sirajganj")[0].name).toBe("Sirajganj");
    expect(searchDistricts("Comilla")[0].name).toBe("Cumilla");
  });
});
