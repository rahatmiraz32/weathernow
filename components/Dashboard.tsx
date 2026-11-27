"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Unit, WeatherData } from "@/lib/types";
import {
  formatLocationName,
  type LocationMatch,
} from "@/lib/geocoding";
import { SearchBar } from "./SearchBar";
import { BestTimeWindowCard } from "./BestTimeWindowCard";
import { CurrentWeatherCard } from "./CurrentWeatherCard";
import { InsightBanner } from "./InsightBanner";
import { HourlyTrendChart } from "./HourlyTrendChart";
import { SevenDayForecast } from "./SevenDayForecast";
import { AccuracyBadge } from "./AccuracyBadge";
import { ThemeToggle } from "./ThemeToggle";

const DEFAULT_CITY = "Dhaka, Bangladesh";

export function Dashboard() {
  const [unit, setUnit] = useState<Unit>("C");
  const [data, setData] = useState<WeatherData | null>(null);
  const [matches, setMatches] = useState<LocationMatch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [nowPrefix, setNowPrefix] = useState<string | null>(null);
  const searchController = useRef<AbortController | null>(null);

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

  const searchLocations = useCallback(
    async (query: string, signal?: AbortSignal) => {
      try {
        const res = await fetch(
          `/api/geocoding?name=${encodeURIComponent(query)}`,
          { signal }
        );
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Location search failed.");

        const locations: LocationMatch[] = json.results;
        if (locations.length === 1) {
          const location = locations[0];
          await fetchData(
            `/api/weather?lat=${location.latitude}&lon=${location.longitude}&name=${encodeURIComponent(formatLocationName(location))}`,
            signal
          );
        } else {
          setMatches(locations);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Location search failed.");
      } finally {
        if (!signal?.aborted) setIsLoading(false);
      }
    },
    [fetchData]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      searchController.current = controller;
      const fallbackToDhaka = () => {
        if (controller.signal.aborted) return;
        setNotice("Current location unavailable; showing Dhaka instead.");
        void searchLocations(DEFAULT_CITY, controller.signal);
      };

      if (!("geolocation" in navigator)) {
        fallbackToDhaka();
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (controller.signal.aborted) return;
          void fetchData(
            `/api/weather?lat=${position.coords.latitude}&lon=${position.coords.longitude}`,
            controller.signal
          );
        },
        fallbackToDhaka,
        { timeout: 10_000 }
      );
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchData, searchLocations]);

  useEffect(() => {
    let timerId: number;
    const updateTime = () => {
      setNowPrefix(new Date().toISOString().slice(0, 13));
      timerId = window.setTimeout(
        updateTime,
        60 * 60 * 1000 - (Date.now() % (60 * 60 * 1000))
      );
    };

    timerId = window.setTimeout(updateTime, 0);
    return () => window.clearTimeout(timerId);
  }, []);

  const handleSearch = useCallback(
    (query: string) => {
      searchController.current?.abort();
      const controller = new AbortController();
      searchController.current = controller;
      setIsLoading(true);
      setError(null);
      setNotice(null);
      setMatches([]);
      void searchLocations(query, controller.signal);
    },
    [searchLocations]
  );

  const handleQueryChange = useCallback(() => {
    searchController.current?.abort();
    searchController.current = null;
    setMatches([]);
    setError(null);
    setNotice(null);
    setIsLoading(false);
  }, []);

  const handleSelect = useCallback(
    (location: LocationMatch) => {
      searchController.current?.abort();
      searchController.current = null;
      setMatches([]);
      setIsLoading(true);
      setError(null);
      setNotice(null);
      void fetchData(
        `/api/weather?lat=${location.latitude}&lon=${location.longitude}&name=${encodeURIComponent(formatLocationName(location))}`
      );
    },
    [fetchData]
  );

  const handleLocate = useCallback(() => {
    searchController.current?.abort();
    searchController.current = null;
    setMatches([]);
    setNotice(null);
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
  const startIdx =
    data?.hourly.findIndex(
      (h) => nowPrefix !== null && h.time >= nowPrefix
    ) ?? -1;
  const upcoming = data?.hourly.slice(
    Math.max(0, startIdx),
    Math.max(0, startIdx) + 24
  ) ?? [];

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
        onSelect={handleSelect}
        onQueryChange={handleQueryChange}
        matches={matches}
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

      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}

      {isLoading && !data && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading weather…
        </p>
      )}

      {data && (
        <>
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
        </>
      )}

      <footer className="pt-2 text-center text-xs text-muted-foreground">
        Weather data by Open-Meteo (CC BY 4.0)
      </footer>
    </main>
  );
}