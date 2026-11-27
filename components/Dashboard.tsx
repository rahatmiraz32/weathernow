"use client";

import { useCallback, useEffect, useState } from "react";
import type { Unit, WeatherData } from "@/lib/types";
import { mockData } from "@/lib/mockData";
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

function prepareMock(raw: WeatherData): WeatherData {
  const hourly = scoreHours(raw.hourly);
  return {
    ...raw,
    hourly,
    bestWindows: findBestWindows(hourly),
    insights: generateInsights(hourly),
  };
}

const DEFAULT_CITY = "Dhaka";

export function Dashboard() {
  const [unit, setUnit] = useState<Unit>("C");
  const [data, setData] = useState<WeatherData>(() => prepareMock(mockData));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // No setState before the first `await` — this is what keeps it safe to
  // call from useEffect without triggering the set-state-in-effect rule.
  const fetchData = useCallback(
    async (url: string, signal?: AbortSignal) => {
      try {
        const res = await fetch(url, { signal });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to fetch weather");
        setData(json);
        setError(null);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        if (!signal?.aborted) setIsLoading(false);
      }
    },
    []
  );

  // Initial fetch: no loading indicator (mock is already showing), no
  // synchronous setState in the effect body.
  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchData(
        `/api/weather?city=${encodeURIComponent(DEFAULT_CITY)}`,
        controller.signal
      );
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchData]);

  const handleSearch = useCallback(
    (city: string) => {
      setIsLoading(true);
      setError(null);
      fetchData(`/api/weather?city=${encodeURIComponent(city)}`);
    },
    [fetchData]
  );

  const handleLocate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setError("Geolocation is not supported by this browser.");
      return;
    }
    setIsLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchData(
          `/api/weather?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`
        );
      },
      (err) => {
        setError(err.message || "Unable to get your location.");
        setIsLoading(false);
      },
      { timeout: 10_000 }
    );
  }, [fetchData]);

  // Slice to the next 24 hours from now.
  // Times are location-local strings like "2026-11-27T14:00", so compare
  // against a location-local "now" using the same prefix format.
  // Falls back to the first 24 hours if no match is found.
  const nowPrefix = new Date().toISOString().slice(0, 13);
  const startIdx = data.hourly.findIndex((h) => h.time >= nowPrefix);
  const upcoming = data.hourly.slice(
    Math.max(0, startIdx),
    Math.max(0, startIdx) + 24
  );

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

      <HourlyTrendChart hourly={upcoming} unit={unit} />

      <SevenDayForecast daily={data.daily} unit={unit} />

      <AccuracyBadge accuracy={data.accuracy} />

      <footer className="pt-2 text-center text-xs text-muted-foreground">
        Weather data by Open-Meteo (CC BY 4.0)
      </footer>
    </main>
  );
}