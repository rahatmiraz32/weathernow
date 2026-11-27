"use client";

import { useCallback, useState } from "react";
import type { Unit, WeatherData } from "@/lib/types";
import { mockData, mockForCity } from "@/lib/mockData";
import {
  findBestWindows,
  generateInsights,
  scoreHours,
} from "@/lib/scoring";
import { SearchBar } from "./SearchBar";
import { BestTimeWindowCard } from "./BestTimeWindowCard";
import { CurrentWeatherCard } from "./CurrentWeatherCard";
import { InsightBanner } from "./InsightBanner";
import { HourlyTrendChart } from "./HourlyTrendChart";
import { SevenDayForecast } from "./SevenDayForecast";
import { AccuracyBadge } from "./AccuracyBadge";
import { ThemeToggle } from "./ThemeToggle";

// Pure: takes raw weather data, returns it with scored hourly, computed
// best windows, and generated insights. Lives at module level so the same
// pipeline can be reused server-side in app/api/weather/route.ts.
function prepare(raw: WeatherData): WeatherData {
  const hourly = scoreHours(raw.hourly);
  return {
    ...raw,
    hourly,
    bestWindows: findBestWindows(hourly),
    insights: generateInsights(hourly),
  };
}

export function Dashboard() {
  const [unit, setUnit] = useState<Unit>("C");
  const [data, setData] = useState<WeatherData>(() => prepare(mockData)); // ←
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = useCallback((city: string) => {
    setIsLoading(true);
    setError(null);
    // TODO: swap for fetch(`/api/weather?city=${encodeURIComponent(city)}`)
    setTimeout(() => {
      setData(prepare(mockForCity(city)));                                // ←
      setIsLoading(false);
    }, 400);
  }, []);

  const handleLocate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setError("Geolocation is not supported by this browser.");
      return;
    }
    setIsLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setData(
          prepare(                                                        // ←
            mockForCity(
              `My location (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`
            )
          )
        );
        setIsLoading(false);
      },
      (err) => {
        setError(err.message || "Unable to get your location.");
        setIsLoading(false);
      },
      { timeout: 10_000 }
    );
  }, []);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 md:py-10 space-y-4 md:space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-semibold tracking-tight">WeatherNow</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setUnit(unit === "C" ? "F" : "C")}
            aria-label={`Switch to °${unit === "C" ? "F" : "C"}`}
            className="rounded-full border border-border px-3 py-1 text-sm hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            °{unit}
          </button>
          <ThemeToggle />
        </div>
      </header>

      <SearchBar
        onSearch={handleSearch}
        onLocate={handleLocate}
        isLoading={isLoading}
      />

      {error && (
        <div
          role="alert"
          className="rounded-card border border-warning/40 bg-warning-subtle px-4 py-3 text-sm text-warning"
        >
          {error}
        </div>
      )}

      <BestTimeWindowCard windows={data.bestWindows} />

      <CurrentWeatherCard
        locationName={data.locationName}
        current={data.current}
        unit={unit}
      />

      <InsightBanner insights={data.insights} />

      <HourlyTrendChart hourly={data.hourly} unit={unit} />

      <SevenDayForecast daily={data.daily} unit={unit} />

      <AccuracyBadge accuracy={data.accuracy} />

      <footer className="pt-2 text-center text-xs text-muted-foreground">
        Weather data by Open-Meteo (CC BY 4.0)
      </footer>
    </main>
  );
}