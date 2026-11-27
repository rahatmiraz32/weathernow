interface ForecastSnapshot {
  latitude: number;
  longitude: number;
  forecast_time: string;
  predicted_temperature: number;
}

function getConfig() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) return null;
  return { url: url.replace(/\/$/, ""), serviceRoleKey };
}

function headers(serviceRoleKey: string) {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
  };
}

export async function saveForecastSnapshots(
  snapshots: ForecastSnapshot[]
): Promise<boolean> {
  const config = getConfig();
  if (!config || snapshots.length === 0) return false;

  const response = await fetch(`${config.url}/rest/v1/weather_forecasts`, {
    method: "POST",
    headers: {
      ...headers(config.serviceRoleKey),
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify(snapshots),
  });

  if (!response.ok) {
    console.error(
      "[supabase] snapshot save failed",
      response.status,
      await response.text()
    );
    return false;
  }

  return true;
}

export async function getForecastAccuracy(
  latitude: number,
  longitude: number
): Promise<unknown[] | null> {
  const config = getConfig();
  if (!config) return null;

  const lat = latitude.toFixed(2);
  const lon = longitude.toFixed(2);
  const response = await fetch(
    `${config.url}/rest/v1/weather_forecasts?latitude=eq.${lat}&longitude=eq.${lon}&actual_temperature=not.is.null&order=forecast_time.desc&limit=168`,
    { headers: headers(config.serviceRoleKey), cache: "no-store" }
  );

  if (!response.ok) {
    console.error(
      "[supabase] accuracy query failed",
      response.status,
      await response.text()
    );
    return null;
  }

  return (await response.json()) as unknown[];
}

export async function getPendingForecasts(
  from: string,
  to: string
): Promise<Array<{
  latitude: number;
  longitude: number;
  forecast_time: string;
  predicted_temperature: number;
  actual_temperature: number | null;
}> | null> {
  const config = getConfig();
  if (!config) return null;

  const response = await fetch(
    `${config.url}/rest/v1/weather_forecasts?forecast_time=gte.${encodeURIComponent(from)}&forecast_time=lt.${encodeURIComponent(to)}&actual_temperature=is.null&order=latitude,longitude,forecast_time&limit=1000`,
    { headers: headers(config.serviceRoleKey), cache: "no-store" }
  );

  if (!response.ok) {
    console.error(
      "[supabase] pending query failed",
      response.status,
      await response.text()
    );
    return null;
  }

  return (await response.json()) as Array<{
    latitude: number;
    longitude: number;
    forecast_time: string;
    predicted_temperature: number;
    actual_temperature: number | null;
  }>;
}

export async function updateObservedTemperatures(
  updates: Array<{
    latitude: number;
    longitude: number;
    forecast_time: string;
    actual_temperature: number;
  }>
): Promise<boolean> {
  const config = getConfig();
  if (!config || updates.length === 0) return false;

  for (const update of updates) {
    const query = new URLSearchParams({
      latitude: `eq.${update.latitude}`,
      longitude: `eq.${update.longitude}`,
      forecast_time: `eq.${update.forecast_time}`,
    });
    const response = await fetch(
      `${config.url}/rest/v1/weather_forecasts?${query}`,
      {
        method: "PATCH",
        headers: headers(config.serviceRoleKey),
        body: JSON.stringify({
          actual_temperature: update.actual_temperature,
        }),
      }
    );

    if (!response.ok) {
      console.error(
        "[supabase] observed temperature update failed",
        response.status,
        await response.text()
      );
      return false;
    }
  }

  return true;
}
