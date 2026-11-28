# WeatherNow

WeatherNow is a decision-first weather application built with Next.js and Open-Meteo.
It combines a weighted hourly comfort score, contextual insights, a 7-day forecast,
and optional measured forecast accuracy.

## Features

- Bilingual search across all 64 Bangladesh districts, plus city and browser-location search
- Current weather and hourly/7-day forecasts
- Rainfall, humidity, feels-like temperatures, wind direction, pressure, UV, sunrise, and sunset
- Three ranked, non-overlapping outdoor time windows
- Temperature, rain, humidity, wind, and UV hourly scoring
- Heat, rain, UV, and wind guidance
- Celsius/Fahrenheit toggle
- Dark mode and responsive layouts
- Supabase-backed forecast snapshots and 7-day accuracy
- Daily Vercel cron observation updates

## Technology

- Next.js App Router and React
- TypeScript
- Tailwind CSS
- Recharts
- Open-Meteo Forecast, Geocoding, and Archive APIs
- `bangladesh-geojson` local Bangladesh administrative dataset
- Supabase PostgreSQL
- Vercel Cron Jobs

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/202611270001_weather_forecasts.sql`.
3. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.
4. Set `CRON_SECRET` to a long random value.

The service-role key must only be used on the server. Never expose it with a
`NEXT_PUBLIC_` prefix or commit it to Git.

Without Supabase credentials, weather and location features continue to work
and the accuracy card clearly reports that observations are being collected.

## Bangladesh districts and weather API

District records and their English/Bangla names, division assignments, and
coordinates are bundled locally from the `bangladesh-geojson` package. Search
does not call an external district service. Common older spellings are retained
as search aliases.

`GET /api/weather?district=dhaka` loads a district forecast. Coordinate requests
for browser location are also supported, but restricted to Bangladesh bounds.
The server calls Open-Meteo with `Asia/Dhaka`, Celsius, km/h, mm, and seven
forecast days. The upstream forecast response is cached for 10 minutes.
No Open-Meteo API key is required.

Open-Meteo's free API is for non-commercial use and is subject to its current
usage limits. Commercial use or applications with advertising require an
appropriate Open-Meteo API plan. Weather attribution is displayed in the app.

## Accuracy calculation

Hourly temperature accuracy is calculated as:

```text
accuracy = 1 - |predicted - actual| / |actual|
```

The result is bounded to 0-100. A zero-actual temperature is 100% only when the
prediction is also zero. The app shows the latest available day and the mean
accuracy across available observations.

The accuracy endpoint is `GET /api/accuracy`. It updates yesterday's observed
temperatures from the Open-Meteo Archive API. Vercel runs it daily at 06:00 UTC
using `vercel.json`.

## Commands

```bash
npm test
npm run lint
npm run build
npm start
```

## Deployment

1. Push the repository to GitHub.
2. Import it into Vercel.
3. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET`.
4. Deploy.
5. Verify the cron in the Vercel project settings.

Weather data is provided by Open-Meteo under CC BY 4.0. Review
[Open-Meteo's current terms](https://open-meteo.com/en/terms) before deployment;
the free API is limited to non-commercial use.
