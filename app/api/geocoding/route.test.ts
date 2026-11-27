import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const bangladeshMatch = {
  id: 1,
  name: "Kushtia",
  latitude: 23.9,
  longitude: 89.1,
  country: "Bangladesh",
  country_code: "BD",
  admin1: "Khulna",
};

const internationalMatch = {
  id: 2,
  name: "Kushtia",
  latitude: 35.1,
  longitude: 71.8,
  country: "Pakistan",
  country_code: "PK",
  admin1: "Khyber Pakhtunkhwa",
};

function geocodingResponse(results: unknown[]) {
  return new Response(JSON.stringify({ results }), { status: 200 });
}

function request() {
  return new Request("http://localhost/api/geocoding?name=Kushtia");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GET /api/geocoding", () => {
  it("prioritizes Bangladesh matches and requests them explicitly", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(geocodingResponse([internationalMatch, bangladeshMatch]))
      .mockResolvedValueOnce(geocodingResponse([bangladeshMatch]));
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(request());
    const body = await response.json();

    expect(new URL(fetchMock.mock.calls[1][0]).searchParams.get("countryCode")).toBe(
      "BD"
    );
    expect(body.results.map((result: { country_code: string }) => result.country_code))
      .toEqual(["BD", "PK"]);
  });

  it("returns multiple plausible matches instead of choosing one", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          geocodingResponse([internationalMatch, bangladeshMatch])
        )
        .mockResolvedValueOnce(geocodingResponse([bangladeshMatch]))
    );

    const response = await GET(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.results).toHaveLength(2);
    expect(body.results.map((result: { country: string }) => result.country)).toEqual([
      "Bangladesh",
      "Pakistan",
    ]);
  });

  it("returns a clear not-found response when there are no matches", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(geocodingResponse([]))
        .mockResolvedValueOnce(geocodingResponse([]))
    );

    const response = await GET(request());
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toBe("No matching location found.");
  });
});
