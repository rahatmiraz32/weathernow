"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Unit, WeatherData } from "@/lib/types";
import type { BangladeshDistrict } from "@/lib/bangladesh";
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

type RetryRequest =
  | { type: "weather"; url: string }
  | { type: "location"; query: string };

export function Dashboard() {
  const [unit, setUnit] = useState<Unit>("C");
  const [data, setData] = useState<WeatherData | null>(null);
  const [matches, setMatches] = useState<LocationMatch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [nowPrefix, setNowPrefix] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const searchController = useRef<AbortController | null>(null);
  const retryRequest = useRef<RetryRequest | null>(null);

  const fetchData = useCallback(
    async (url: string, signal?: AbortSignal) => {
      retryRequest.current = { type: "weather", url };
      setCanRetry(true);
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
      retryRequest.current = { type: "location", query };
      setCanRetry(true);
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
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Dhaka",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23",
      }).formatToParts(new Date());
      const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? "";
      setNowPrefix(
        `${part("year")}-${part("month")}-${part("day")}T${part("hour")}`
      );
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
      retryRequest.current = null;
      setCanRetry(false);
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
    retryRequest.current = null;
    setCanRetry(false);
    setMatches([]);
    setError(null);
    setNotice(null);
    setIsLoading(false);
  }, []);

  const handleSelect = useCallback(
    (location: LocationMatch) => {
      searchController.current?.abort();
      searchController.current = null;
      retryRequest.current = null;
      setCanRetry(false);
      setMatches([]);
      setIsLoading(true);
      setError(null);
      setNotice(null);
      const controller = new AbortController();
      searchController.current = controller;
      void fetchData(
        `/api/weather?lat=${location.latitude}&lon=${location.longitude}&name=${encodeURIComponent(formatLocationName(location))}`,
        controller.signal
      );
    },
    [fetchData]
  );

  const handleSelectDistrict = useCallback(
    (district: BangladeshDistrict) => {
      if (data?.districtId === district.id) return;
      searchController.current?.abort();
      retryRequest.current = null;
      setCanRetry(false);
      const controller = new AbortController();
      searchController.current = controller;
      setIsLoading(true);
      setError(null);
      setNotice(null);
      setMatches([]);
      void fetchData(
        `/api/weather?district=${encodeURIComponent(district.id)}`,
        controller.signal
      );
    },
    [data?.districtId, fetchData]
  );

  const handleLocate = useCallback(() => {
    searchController.current?.abort();
    searchController.current = null;
    retryRequest.current = null;
    setCanRetry(false);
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
        const controller = new AbortController();
        searchController.current = controller;
        fetchData(
          `/api/weather?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`,
          controller.signal
        );
      },
      (err) => {
        setError(err.message || "Unable to get your location.");
        setIsLoading(false);
      },
      { timeout: 10_000 }
    );
  }, [fetchData]);

  const handleRetry = useCallback(() => {
    const request = retryRequest.current;
    if (!request) return;

    const controller = new AbortController();
    searchController.current = controller;
    setIsLoading(true);
    setError(null);
    if (request.type === "weather") {
      void fetchData(request.url, controller.signal);
    } else {
      void searchLocations(request.query, controller.signal);
    }
  }, [fetchData, searchLocations]);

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
        onSelectDistrict={handleSelectDistrict}
        onQueryChange={handleQueryChange}
        matches={matches}
        isLoading={isLoading}
      />

      {error && (
        <div
          role="alert"
          className="rounded-card border border-warning/40 bg-warning-subtle px-4 py-3 text-sm text-warning"
        >
          <div className="flex items-center justify-between gap-3">
            <span>{error}</span>
            {canRetry && (
              <button
                type="button"
                onClick={handleRetry}
                className="shrink-0 rounded-full border border-warning/40 px-3 py-1 font-medium hover:bg-warning-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning"
              >
                Retry
              </button>
            )}
          </div>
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
      {isLoading && data && (
        <p role="status" className="text-sm text-muted-foreground">
          Updating weather…
        </p>
      )}

      {data && (
        <>
          <BestTimeWindowCard windows={data.bestWindows} />

          <CurrentWeatherCard
            locationName={data.locationName}
            divisionBnName={data.divisionBnName}
            current={data.current}
            today={data.daily[0]}
            unit={unit}
          />

          <InsightBanner insights={data.insights} />

          <HourlyTrendChart hourly={upcoming} unit={unit} />

          <SevenDayForecast daily={data.daily} unit={unit} />

          <AccuracyBadge accuracy={data.accuracy} />
        </>
      )}

      <footer className="pt-2 text-center text-xs text-muted-foreground">
        Weather data by{" "}
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-foreground"
        >
          Open-Meteo
        </a>{" "}
        (<a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-foreground"
        >
          CC BY 4.0
        </a>
        )
      </footer>
    </main>
  );
}