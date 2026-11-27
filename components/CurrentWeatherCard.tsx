import { Droplets, Wind, MapPin } from "lucide-react";
import type { CurrentWeather, Unit } from "@/lib/types";
import { getWmo } from "@/lib/wmo";
import { toDisplayTemp } from "@/lib/utils";

interface Props {
  locationName: string;
  current: CurrentWeather;
  unit: Unit;
}

export function CurrentWeatherCard({ locationName, current, unit }: Props) {
  const { label, Icon } = getWmo(current.weatherCode);

  return (
    <section className="rounded-card border border-border bg-surface p-5 md:p-6">
      <header className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPin className="size-4" aria-hidden />
        <span>{locationName}</span>
      </header>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-start gap-1 font-mono tabular-nums">
            <span className="text-6xl font-semibold leading-none">
              {toDisplayTemp(current.temperature, unit)}
            </span>
            <span className="mt-1 text-2xl text-muted-foreground">°{unit}</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {label} · Feels like {toDisplayTemp(current.feelsLike, unit)}°{unit}
          </p>
        </div>

        <Icon className="size-16 text-brand" aria-hidden />
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
        <div className="flex items-center gap-2">
          <Droplets className="size-4 text-rain" aria-hidden />
          <dt className="sr-only">Humidity</dt>
          <dd>{current.humidity}% humidity</dd>
        </div>
        <div className="flex items-center gap-2">
          <Wind className="size-4 text-wind" aria-hidden />
          <dt className="sr-only">Wind speed</dt>
          <dd>{current.windSpeed} km/h wind</dd>
        </div>
      </dl>
    </section>
  );
}