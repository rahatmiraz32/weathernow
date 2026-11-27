import { CloudRain, Sun, Thermometer, Wind } from "lucide-react";
import type { Insight, InsightKind } from "@/lib/types";

const CONFIG: Record<
  InsightKind,
  { Icon: typeof Sun; bg: string; text: string; label: string }
> = {
  heat: { Icon: Thermometer, bg: "bg-warning-subtle", text: "text-warning", label: "Heat" },
  rain: { Icon: CloudRain,   bg: "bg-rain-subtle",    text: "text-rain",    label: "Rain" },
  uv:   { Icon: Sun,         bg: "bg-uv-subtle",      text: "text-uv",      label: "UV" },
  wind: { Icon: Wind,        bg: "bg-wind-subtle",    text: "text-wind",    label: "Wind" },
};

interface Props {
  insights: Insight[];
}

export function InsightBanner({ insights }: Props) {
  if (insights.length === 0) return null;

  return (
    <section aria-label="Weather insights" className="space-y-2">
      {insights.map((insight, i) => {
        const { Icon, bg, text, label } = CONFIG[insight.kind];
        return (
          <div
            key={`${insight.kind}-${i}`}
            role="note"
            className={`flex items-start gap-3 rounded-card px-4 py-3 text-sm ${bg} ${text}`}
          >
            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
              <span className="sr-only">{label}: </span>
              {insight.message}
            </p>
          </div>
        );
      })}
    </section>
  );
}