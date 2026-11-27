"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed, Search, X } from "lucide-react";
import type { LocationMatch } from "@/lib/geocoding";

interface Props {
  onSearch: (city: string) => void;
  onLocate: () => void;
  onSelect: (location: LocationMatch) => void;
  onQueryChange: () => void;
  matches: LocationMatch[];
  isLoading?: boolean;
}

export function SearchBar({
  onSearch,
  onLocate,
  onSelect,
  onQueryChange,
  matches,
  isLoading,
}: Props) {
  const [query, setQuery] = useState("");
  const timerRef = useRef<number | null>(null);
  const lastSubmitted = useRef("");

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function scheduleSearch(value: string) {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const trimmed = value.trim();
    if (!trimmed || trimmed === lastSubmitted.current) return;

    timerRef.current = window.setTimeout(() => {
      lastSubmitted.current = trimmed;
      onSearch(trimmed);
    }, 600);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value);
    if (e.target.value.trim() !== lastSubmitted.current) onQueryChange();
    scheduleSearch(e.target.value);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    if (timerRef.current) window.clearTimeout(timerRef.current);
    lastSubmitted.current = trimmed;
    onSearch(trimmed);
  }

  function clear() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setQuery("");
    lastSubmitted.current = "";
    onQueryChange();
  }

  return (
    <div className="space-y-2">
      <form
        role="search"
        onSubmit={handleSubmit}
        className="flex items-center gap-2"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={handleChange}
            placeholder="Search a city or district…"
            aria-label="Search for a city or district"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-full border border-border bg-surface pl-9 pr-9 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          />
          {query && (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onLocate}
          aria-label="Use my current location"
          disabled={isLoading}
          className="rounded-full border border-border bg-surface p-2.5 hover:bg-surface-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <LocateFixed className="size-4 text-brand" aria-hidden />
        </button>
      </form>

      {matches.length > 1 && (
        <>
          <p className="text-sm text-muted-foreground">Choose a matching location:</p>
          <ul
            aria-label="Choose a matching location"
            className="max-h-64 overflow-y-auto rounded-card border border-border bg-surface"
          >
            {matches.map((location) => (
              <li key={location.id}>
                <button
                  type="button"
                  onClick={() => onSelect(location)}
                  className="w-full px-4 py-3 text-left text-sm hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
                >
                  <span className="block font-medium">{location.name}</span>
                  <span className="block text-muted-foreground">
                    {[location.admin1, location.country].filter(Boolean).join(", ")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}