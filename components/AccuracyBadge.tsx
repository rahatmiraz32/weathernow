import { ShieldCheck, ShieldAlert } from "lucide-react";
import type { WeatherData } from "@/lib/types";

interface Props {
  accuracy: WeatherData["accuracy"];
}

export function AccuracyBadge({ accuracy }: Props) {
  if (!accuracy) {
    return (
      <section className="flex items-center gap-3 rounded-card border border-border bg-surface-muted px-4 py-3 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0" aria-hidden />
        <p>Accuracy data is still being collected — check back in a few days.</p>
      </section>
    );
  }

  const healthy = accuracy.rolling7Day >= 70;
  const Icon = healthy ? ShieldCheck : ShieldAlert;
  const detail = accuracy.observations > 0
    ? ` across ${accuracy.observations} hourly observations`
    : "";

  return (
    <section
      aria-label="Forecast accuracy"
      className="flex items-center gap-3 rounded-card bg-positive-subtle px-4 py-3 text-sm text-positive"
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      <p>
        Our forecast was{" "}
        <span className="font-semibold tabular-nums">{accuracy.rolling7Day}%</span>{" "}
        accurate over the available period{detail}.
      </p>
    </section>
  );
}