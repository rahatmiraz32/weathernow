export interface AccuracyRow {
  forecast_time: string;
  predicted_temperature: number;
  actual_temperature: number | null;
}

export function calculateTemperatureAccuracy(
  predicted: number,
  actual: number
): number {
  if (!Number.isFinite(predicted) || !Number.isFinite(actual)) return 0;
  if (actual === 0) return predicted === 0 ? 100 : 0;

  return Math.max(
    0,
    Math.min(100, (1 - Math.abs(predicted - actual) / Math.abs(actual)) * 100)
  );
}

export function summarizeAccuracy(rows: AccuracyRow[]): {
  daily: number | null;
  rolling7Day: number;
  observations: number;
} | null {
  const completed = rows.filter(
    (row): row is AccuracyRow & { actual_temperature: number } =>
      row.actual_temperature !== null &&
      Number.isFinite(row.actual_temperature)
  );

  if (completed.length === 0) return null;

  const scored = completed.map((row) =>
    calculateTemperatureAccuracy(
      row.predicted_temperature,
      row.actual_temperature
    )
  );

  const rolling7Day = Math.round(
    scored.reduce((sum, score) => sum + score, 0) / scored.length
  );

  const latestDate = completed
    .map((row) => row.forecast_time.slice(0, 10))
    .sort()
    .at(-1);

  const latestScores = completed
    .filter((row) => row.forecast_time.slice(0, 10) === latestDate)
    .map((row) =>
      calculateTemperatureAccuracy(
        row.predicted_temperature,
        row.actual_temperature
      )
    );

  const daily =
    latestScores.length > 0
      ? Math.round(
          latestScores.reduce((sum, score) => sum + score, 0) /
            latestScores.length
        )
      : null;

  return { daily, rolling7Day, observations: completed.length };
}
