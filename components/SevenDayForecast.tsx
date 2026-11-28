import type { DailyForecast, Unit } from "@/lib/types";
import { formatDay, toDisplayTemp } from "@/lib/utils";
import { getWmo } from "@/lib/wmo";
import { Droplets } from "lucide-react";

interface Props {
  daily: DailyForecast[];
  unit: Unit;
}

export function SevenDayForecast({ daily, unit }: Props) {
  return (
    <section
      aria-labelledby="forecast-heading"
      className="rounded-card border border-border bg-surface p-4 md:p-5"
    >
      <h2 id="forecast-heading" className="mb-3 text-sm font-medium text-foreground">
        7-day forecast
      </h2>

      <ul className="flex gap-2 overflow-x-auto pb-2 md:grid md:grid-cols-7 md:overflow-visible md:pb-0">
        {daily.map((day, i) => {
          const { label, Icon } = getWmo(day.weatherCode ?? -1);
          return (
            <li
              key={day.date}
              className="flex min-w-[88px] flex-col items-center gap-1.5 rounded-lg border border-border bg-background p-3 text-center md:min-w-0"
            >
              <span className="text-xs font-medium text-muted-foreground">
                {i === 0 ? "Today" : formatDay(day.date, "Asia/Dhaka")}
              </span>
              <Icon className="size-6 text-brand" aria-label={label} />
              <span className="font-mono text-sm tabular-nums">
                <span className="font-semibold">
                  {day.tempMax === null ? "—" : `${toDisplayTemp(day.tempMax, unit)}°`}
                </span>
                <span className="text-muted-foreground">
                  {" "}
                  {day.tempMin === null ? "—" : `${toDisplayTemp(day.tempMin, unit)}°`}
                </span>
              </span>
              <span className="flex items-center gap-1 text-xs text-rain">
                <Droplets className="size-3" aria-hidden />
                <span className="tabular-nums">
                  {day.precipitationProbability === null
                    ? "—"
                    : `${day.precipitationProbability}%`}
                </span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {day.precipitationSum === null
                  ? "—"
                  : `${day.precipitationSum} mm`}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}