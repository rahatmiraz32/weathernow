import type { BestWindow } from "@/lib/types";
import { formatWindow, scoreLabel } from "@/lib/utils";

interface Props {
  windows: BestWindow[];
}

function pillClasses(score: number): string {
  switch (scoreLabel(score)) {
    case "Excellent":
      return "bg-positive text-background";
    case "Good":
      return "bg-brand text-brand-foreground";
    case "Fair":
      return "bg-warning text-background";
    default:
      return "bg-surface-muted text-muted-foreground";
  }
}

export function BestTimeWindowCard({ windows }: Props) {
  if (windows.length === 0) return null;

  const [best, ...others] = windows;

  return (
    <section
      aria-labelledby="best-window-heading"
      className="rounded-card bg-brand-subtle p-5 md:p-6 ring-1 ring-brand/30"
    >
      <h2
        id="best-window-heading"
        className="text-xs font-medium uppercase tracking-wider text-brand"
      >
        Best time to go out today
      </h2>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-3xl font-semibold tabular-nums text-foreground">
            {formatWindow(best.start, best.end)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {scoreLabel(best.score)} conditions
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-sm font-medium tabular-nums ${pillClasses(best.score)}`}
        >
          Score {best.score}/100
        </span>
      </div>

      {others.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-brand/20 pt-4 text-sm text-muted-foreground">
          <span className="font-medium">Other windows:</span>
          {others.map((w) => (
            <span key={w.start} className="tabular-nums">
              {formatWindow(w.start, w.end)}{" "}
              <span className="text-foreground/70">({w.score})</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}