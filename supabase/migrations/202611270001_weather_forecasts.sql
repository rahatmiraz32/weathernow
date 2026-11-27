create table if not exists public.weather_forecasts (
  id bigint generated always as identity primary key,
  latitude double precision not null,
  longitude double precision not null,
  forecast_time text not null,
  predicted_temperature double precision not null,
  actual_temperature double precision,
  created_at timestamptz not null default now(),
  unique (latitude, longitude, forecast_time)
);

create index if not exists weather_forecasts_location_time_idx
  on public.weather_forecasts (latitude, longitude, forecast_time);

alter table public.weather_forecasts enable row level security;

grant usage on schema public to service_role;
grant select, insert, update on table public.weather_forecasts to service_role;
grant usage, select on sequence public.weather_forecasts_id_seq to service_role;
