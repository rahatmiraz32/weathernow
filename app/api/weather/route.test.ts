import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function request(path: string) {
  return new Request(`http://localhost/api/weather${path}`);
}

function forecastResponse() {
  const hourlyLength = 168;
  const dailyLength = 7;
  const firstHour = Date.UTC(2026, 10, 28);
  return {
    timezone: "Asia/Dhaka",
    current: {
      time: "2026-11-28T12:00",
      temperature_2m: 28,
      relative_humidity_2m: 70,
      apparent_temperature: 31,
      is_day: 1,
      precipitation: 0,
      rain: 0,
      weather_code: 2,
      wind_speed_10m: 8,
      wind_direction_10m: 180,
      surface_pressure: 1012,
      cloud_cover: 25,
      uv_index: 6,
    },
    hourly: {
      time: Array.from({ length: hourlyLength }, (_, index) =>
        new Date(firstHour + index * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 16)
      ),
      temperature_2m: Array(hourlyLength).fill(28),
      apparent_temperature: Array(hourlyLength).fill(31),
      precipitation_probability: Array(hourlyLength).fill(10),
      precipitation: Array(hourlyLength).fill(0),
      rain: Array(hourlyLength).fill(0),
      relative_humidity_2m: Array(hourlyLength).fill(70),
      wind_speed_10m: Array(hourlyLength).fill(8),
      weather_code: Array(hourlyLength).fill(2),
      is_day: Array(hourlyLength).fill(1),
      uv_index: Array(hourlyLength).fill(6),
    },
    daily: {
      time: Array.from({ length: dailyLength }, (_, index) =>
        new Date(firstHour + index * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10)
      ),
      weather_code: Array(dailyLength).fill(2),
      temperature_2m_max: Array(dailyLength).fill(30),
      temperature_2m_min: Array(dailyLength).fill(24),
      apparent_temperature_max: Array(dailyLength).fill(33),
      apparent_temperature_min: Array(dailyLength).fill(25),
      precipitation_probability_max: Array(dailyLength).fill(20),
      precipitation_sum: Array(dailyLength).fill(1),
      sunrise: Array(dailyLength).fill("2026-11-28T06:00"),
      sunset: Array(dailyLength).fill("2026-11-28T17:15"),
      uv_index_max: Array(dailyLength).fill(7),
      wind_speed_10m_max: Array(dailyLength).fill(14),
    },
  };
}

describe("GET /api/weather", () => {
  it("rejects coordinates outside Bangladesh and unknown districts", async () => {
    expect((await GET(request("?lat=40&lon=-74"))).status).toBe(400);
    expect((await GET(request("?district=not-a-district"))).status).toBe(404);
  });

  it("requests and returns a seven-day Bangladesh forecast", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(forecastResponse()), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(request("?district=dhaka"));
    const body = await response.json();
    const weatherUrl = new URL(fetchMock.mock.calls[0][0]);

    expect(response.status).toBe(200);
    expect(weatherUrl.searchParams.get("timezone")).toBe("Asia/Dhaka");
    expect(weatherUrl.searchParams.get("forecast_days")).toBe("7");
    expect(weatherUrl.searchParams.get("temperature_unit")).toBe("celsius");
    expect(weatherUrl.searchParams.get("wind_speed_unit")).toBe("kmh");
    expect(weatherUrl.searchParams.get("precipitation_unit")).toBe("mm");
    expect(body.districtId).toBe("dhaka");
    expect(body.current.temperature).toBe(28);
    expect(body.daily).toHaveLength(7);
    expect(body.hourly[0].weatherCode).toBe(2);
    expect(body.hourly[0].time < body.hourly[1].time).toBe(true);
  });

  it.each([
    "dhaka",
    "chattogram",
    "sylhet",
    "rajshahi",
    "khulna",
    "barishal",
    "rangpur",
    "mymensingh",
  ])("resolves the %s division city from the local district database", async (district) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(forecastResponse()), { status: 200 })
      )
    );

    const response = await GET(request(`?district=${district}`));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.districtId).toBe(district);
    expect(body.daily).toHaveLength(7);
  });

  it("returns a gateway error for malformed upstream data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ current: {}, hourly: {}, daily: {} }), {
          status: 200,
        })
      )
    );

    const response = await GET(request("?district=dhaka"));
    expect(response.status).toBe(502);
  });
});
