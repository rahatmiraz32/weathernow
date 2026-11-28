import { Droplets, Wind, MapPin } from "lucide-react";
import type { CurrentWeather, DailyForecast, Unit } from "@/lib/types";
import { getWmo } from "@/lib/wmo";
import { toDisplayTemp } from "@/lib/utils";

interface Props {
  locationName: string;
  divisionBnName?: string;
  current: CurrentWeather;
  today: DailyForecast;
  unit: Unit;
}

function display(value: number | null, suffix = ""): string {
  return value === null ? "—" : `${Math.round(value * 10) / 10}${suffix}`;
}

export function CurrentWeatherCard({
  locationName,
  divisionBnName,
  current,
  today,
  unit,
}: Props) {
  const { label, Icon } = getWmo(
    current.weatherCode ?? -1,
    current.isDay ?? true
  );
  const formatTime = (time: string | null) =>
    time ? time.slice(11, 16) : "—";

  return (
    <section className="rounded-card border border-border bg-surface p-5 md:p-6">
      <header className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPin className="size-4" aria-hidden />
        <span>{locationName}</span>
      </header>
      {divisionBnName && (
        <p lang="bn" className="mt-1 text-xs text-muted-foreground">
          {divisionBnName} বিভাগ
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-start gap-1 font-mono tabular-nums">
            <span className="text-6xl font-semibold leading-none">
              {current.temperature === null
                ? "—"
                : toDisplayTemp(current.temperature, unit)}
            </span>
            <span className="mt-1 text-2xl text-muted-foreground">°{unit}</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {label} · Feels like{" "}
            {current.feelsLike === null
              ? "—"
              : `${toDisplayTemp(current.feelsLike, unit)}°${unit}`}
          </p>
        </div>

        <Icon className="size-16 text-brand" aria-hidden />
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted-foreground">Today high / low</dt>
          <dd className="font-medium tabular-nums">
            {today.tempMax === null ? "—" : `${toDisplayTemp(today.tempMax, unit)}°`}
            {" / "}
            {today.tempMin === null ? "—" : `${toDisplayTemp(today.tempMin, unit)}°`}
            {` ${unit}`}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <Droplets className="size-3 text-rain" aria-hidden />
            Humidity
          </dt>
          <dd className="font-medium tabular-nums">{display(current.humidity, "%")}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <Wind className="size-3 text-wind" aria-hidden />
            Wind
          </dt>
          <dd className="font-medium tabular-nums">
            {display(current.windSpeed, " km/h")}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Wind direction</dt>
          <dd className="font-medium tabular-nums">
            {display(current.windDirection, "°")}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Cloud cover</dt>
          <dd className="font-medium tabular-nums">{display(current.cloudCover, "%")}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Rainfall</dt>
          <dd className="font-medium tabular-nums">
            {display(current.rain ?? current.precipitation, " mm")}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Pressure</dt>
          <dd className="font-medium tabular-nums">{display(current.pressure, " hPa")}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">UV index</dt>
          <dd className="font-medium tabular-nums">{display(current.uvIndex)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Sunrise / sunset</dt>
          <dd className="font-medium tabular-nums">
            {formatTime(today.sunrise)} / {formatTime(today.sunset)}
          </dd>
        </div>
      </dl>
    </section>
  );
}