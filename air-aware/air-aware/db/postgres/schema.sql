-- ============================================================================
-- AIR AWARE — Production PostgreSQL Schema
-- ============================================================================

CREATE TABLE IF NOT EXISTS cities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  alternate_name TEXT,
  state TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',
  role TEXT NOT NULL CHECK (role IN ('maharashtra', 'comparison')),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  elevation_meters INTEGER NOT NULL,
  area_sq_km DOUBLE PRECISION NOT NULL,
  census_2011_population BIGINT NOT NULL,
  census_source TEXT NOT NULL,
  estimated_2025_population BIGINT NOT NULL,
  estimate_source TEXT NOT NULL,
  estimate_methodology TEXT NOT NULL,
  population_density_per_sq_km DOUBLE PRECISION NOT NULL,
  region_description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  data_type TEXT NOT NULL,
  update_frequency TEXT NOT NULL,
  last_updated TIMESTAMPTZ,
  license_or_terms TEXT NOT NULL,
  url TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'optional_token', 'reference')),
  notes TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS monitoring_stations (
  id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  operator TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'reference'))
);

CREATE INDEX IF NOT EXISTS idx_stations_city_id ON monitoring_stations(city_id);

CREATE TABLE IF NOT EXISTS pollution_readings (
  id BIGSERIAL PRIMARY KEY,
  city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL,
  aqi INTEGER NOT NULL CHECK (aqi >= 0 AND aqi <= 1000),
  us_aqi INTEGER,
  india_naqi INTEGER,
  dominant_pollutant TEXT NOT NULL,
  category TEXT NOT NULL,
  pm25 DOUBLE PRECISION NOT NULL CHECK (pm25 >= 0),
  pm10 DOUBLE PRECISION NOT NULL CHECK (pm10 >= 0),
  no2 DOUBLE PRECISION NOT NULL CHECK (no2 >= 0),
  so2 DOUBLE PRECISION NOT NULL CHECK (so2 >= 0),
  co DOUBLE PRECISION NOT NULL CHECK (co >= 0),
  o3 DOUBLE PRECISION NOT NULL CHECK (o3 >= 0),
  temperature_c DOUBLE PRECISION NOT NULL,
  humidity_percent DOUBLE PRECISION NOT NULL,
  wind_speed_kmh DOUBLE PRECISION NOT NULL,
  wind_direction_deg DOUBLE PRECISION NOT NULL,
  surface_pressure_hpa DOUBLE PRECISION,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  data_mode TEXT NOT NULL CHECK (data_mode IN ('live', 'cached_live', 'fallback_reference')),
  is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (city_id, recorded_at, data_mode)
);

CREATE INDEX IF NOT EXISTS idx_readings_city_time ON pollution_readings(city_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS predictions (
  id BIGSERIAL PRIMARY KEY,
  city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  generated_at TIMESTAMPTZ NOT NULL,
  target_timestamp TIMESTAMPTZ NOT NULL,
  horizon_hours INTEGER NOT NULL,
  predicted_aqi INTEGER NOT NULL,
  lower_bound_aqi INTEGER NOT NULL,
  upper_bound_aqi INTEGER NOT NULL,
  confidence_percent INTEGER NOT NULL,
  model_name TEXT NOT NULL,
  is_simulated BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_predictions_city_gen ON predictions(city_id, generated_at DESC);

CREATE TABLE IF NOT EXISTS model_evaluations (
  id BIGSERIAL PRIMARY KEY,
  city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  model_name TEXT NOT NULL,
  baseline_model_name TEXT NOT NULL,
  validation_strategy TEXT NOT NULL,
  training_window_hours INTEGER NOT NULL,
  sample_count INTEGER NOT NULL,
  mae DOUBLE PRECISION NOT NULL,
  rmse DOUBLE PRECISION NOT NULL,
  r2 DOUBLE PRECISION NOT NULL,
  baseline_mae DOUBLE PRECISION NOT NULL,
  baseline_rmse DOUBLE PRECISION NOT NULL,
  trained_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_quality_logs (
  id BIGSERIAL PRIMARY KEY,
  city_id TEXT,
  source_name TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('warning', 'rejected')),
  reason TEXT NOT NULL,
  raw_payload JSONB,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alert_preferences (
  id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  aqi_threshold INTEGER NOT NULL DEFAULT 150 CHECK (aqi_threshold BETWEEN 50 AND 400),
  browser_notifications_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
