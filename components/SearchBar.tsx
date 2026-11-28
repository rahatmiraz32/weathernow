"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed, Search, X } from "lucide-react";
import type { LocationMatch } from "@/lib/geocoding";
import { searchDistricts, type BangladeshDistrict } from "@/lib/bangladesh";

interface Props {
  onSearch: (city: string) => void;
  onLocate: () => void;
  onSelect: (location: LocationMatch) => void;
  onSelectDistrict: (district: BangladeshDistrict) => void;
  onQueryChange: () => void;
  matches: LocationMatch[];
  isLoading?: boolean;
}

export function SearchBar({
  onSearch,
  onLocate,
  onSelect,
  onSelectDistrict,
  onQueryChange,
  matches,
  isLoading,
}: Props) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [suggestionsOpen, setSuggestionsOpen] = useState(true);
  const timerRef = useRef<number | null>(null);
  const lastSubmitted = useRef("");
  const districtMatches = searchDistricts(query);
  const visibleDistricts = suggestionsOpen ? districtMatches : [];
  const visibleLocations =
    suggestionsOpen && visibleDistricts.length === 0 ? matches : [];
  const suggestionCount = visibleDistricts.length || visibleLocations.length;
  const activeOptionId = visibleDistricts.length > 0
    ? `district-option-${visibleDistricts[activeIndex]?.id}`
    : visibleLocations.length > 0
      ? `location-option-${visibleLocations[activeIndex]?.id}`
      : undefined;

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function scheduleSearch(value: string) {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const trimmed = value.trim();
    if (
      !trimmed ||
      searchDistricts(trimmed).length > 0 ||
      trimmed === lastSubmitted.current
    ) {
      return;
    }

    timerRef.current = window.setTimeout(() => {
      lastSubmitted.current = trimmed;
      onSearch(trimmed);
    }, 600);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value);
    setActiveIndex(0);
    setSuggestionsOpen(true);
    if (e.target.value.trim() !== lastSubmitted.current) onQueryChange();
    scheduleSearch(e.target.value);
  }

  function selectSuggestion(index: number) {
    if (visibleDistricts.length > 0) {
      const district = visibleDistricts[index];
      if (district) {
        setQuery(district.name);
        setSuggestionsOpen(false);
        onSelectDistrict(district);
      }
      return;
    }

    const location = visibleLocations[index];
    if (location) {
      setQuery(location.name);
      setSuggestionsOpen(false);
      onSelect(location);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setSuggestionsOpen(false);
      return;
    }
    if (e.key === "ArrowDown" && suggestionCount > 0) {
      e.preventDefault();
      setActiveIndex((index) => (index + 1) % suggestionCount);
      return;
    }
    if (e.key === "ArrowUp" && suggestionCount > 0) {
      e.preventDefault();
      setActiveIndex((index) => (index - 1 + suggestionCount) % suggestionCount);
      return;
    }
    if (e.key === "Enter" && suggestionCount > 0) {
      e.preventDefault();
      selectSuggestion(activeIndex);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (districtMatches.length > 0) {
      setQuery(districtMatches[0].name);
      setSuggestionsOpen(false);
      onSelectDistrict(districtMatches[0]);
      return;
    }
    lastSubmitted.current = trimmed;
    onSearch(trimmed);
  }

  function clear() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setQuery("");
    lastSubmitted.current = "";
    setActiveIndex(0);
    setSuggestionsOpen(true);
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
            onKeyDown={handleKeyDown}
            role="combobox"
            placeholder="Search a city or district…"
            aria-label="Search for a city or district"
            aria-autocomplete="list"
            aria-expanded={suggestionCount > 0}
            aria-activedescendant={activeOptionId}
            aria-controls="location-suggestions"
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

      {visibleDistricts.length > 0 && (
        <>
          <ul
            id="location-suggestions"
            role="listbox"
            aria-label="Matching Bangladesh districts"
            className="max-h-64 overflow-y-auto rounded-card border border-border bg-surface"
          >
            {visibleDistricts.map((district, index) => (
              <li key={district.id}>
                <button
                  type="button"
                  id={`district-option-${district.id}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectSuggestion(index)}
                  className={`w-full px-4 py-3 text-left text-sm hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ${index === activeIndex ? "bg-surface-muted" : ""}`}
                >
                  <span className="block font-medium">
                    {district.name} <span lang="bn">({district.bnName})</span>
                  </span>
                  <span className="block text-muted-foreground">
                    {district.division} Division
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {visibleDistricts.length === 0 && visibleLocations.length > 0 && (
        <ul
          id="location-suggestions"
          role="listbox"
          aria-label="Matching locations"
          className="max-h-64 overflow-y-auto rounded-card border border-border bg-surface"
        >
          {visibleLocations.map((location, index) => (
            <li key={location.id}>
              <button
                type="button"
                id={`location-option-${location.id}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectSuggestion(index)}
                className={`w-full px-4 py-3 text-left text-sm hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ${index === activeIndex ? "bg-surface-muted" : ""}`}
              >
                <span className="block font-medium">{location.name}</span>
                <span className="block text-muted-foreground">
                  {[location.admin1, location.country].filter(Boolean).join(", ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}