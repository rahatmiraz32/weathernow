"use client";

import { useState } from "react";
import type { Unit } from "@/lib/types";
import { mockData } from "@/lib/mockData";
import { CurrentWeatherCard } from "./CurrentWeatherCard";
import { ThemeToggle } from "./ThemeToggle";

export function Dashboard() {
  const [unit, setUnit] = useState<Unit>("C");
  const data = mockData;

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

      <CurrentWeatherCard
        locationName={data.locationName}
        current={data.current}
        unit={unit}
      />

      {/* TODO: SearchBar (top), BestTimeWindowCard (above current), InsightBanner, HourlyTrendChart, SevenDayForecast, AccuracyBadge */}
    </main>
  );
}