"use client";

import { useSyncExternalStore } from "react";
import {
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import type { HourlyPoint, Unit } from "@/lib/types";
import { formatHour, toDisplayTemp } from "@/lib/utils";

interface Props {
  hourly: HourlyPoint[];
  unit: Unit;
}

export function HourlyTrendChart({ hourly, unit }: Props) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div
        className="h-64 rounded-card border border-border bg-surface"
        aria-hidden
      />
    );
  }

  const chartData = hourly.map((h) => ({
    ...h,
    label: formatHour(h.time),
    temperature: toDisplayTemp(h.temperature, unit),
  }));

  return (
    <section
      aria-labelledby="hourly-heading"
      className="rounded-card border border-border bg-surface p-4 md:p-5"
    >
      <h2 id="hourly-heading" className="mb-3 text-sm font-medium text-foreground">
        Next 24 hours
      </h2>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="var(--muted-foreground)"
              fontSize={11}
              tickLine={false}
              interval={3}
            />
            <YAxis
              yAxisId="temp"
              stroke="var(--muted-foreground)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <YAxis
              yAxisId="rain"
              orientation="right"
              stroke="var(--rain)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              domain={[0, 100]}
              width={32}
            />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "0.5rem",
                fontSize: "0.75rem",
              }}
              labelStyle={{ color: "var(--foreground)" }}
            />
            <Legend wrapperStyle={{ fontSize: "0.75rem" }} />
            <Bar
              yAxisId="rain"
              dataKey="precipitationProbability"
              name="Rain %"
              fill="var(--rain)"
              opacity={0.55}
              radius={[3, 3, 0, 0]}
            />
            <Line
              yAxisId="temp"
              type="monotone"
              dataKey="temperature"
              name={`Temp (°${unit})`}
              stroke="var(--brand)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}