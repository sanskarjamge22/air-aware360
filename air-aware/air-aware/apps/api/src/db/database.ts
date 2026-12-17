import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  SUPPORTED_CITIES,
  type CityMetadata,
  type DataSourceInfo,
  type ModelEvaluationMetrics,
  type MonitoringStation,
  type PollutionReading,
  type PredictionPoint
} from '@air-aware/shared';
import { config } from '../config.js';

export const DATA_SOURCES_CATALOG: DataSourceInfo[] = [
  {
    id: 'open-meteo-aq',
    name: 'Open-Meteo Air Quality API (CAMS Copernicus)',
    dataType: 'Hourly PM2.5, PM10, NO₂, SO₂, CO, O₃, US/EU AQI',
    updateFrequency: 'Hourly',
    lastUpdated: new Date().toISOString(),
    licenseOrTerms: 'CC BY 4.0 (Non-commercial / Open attribution)',
    url: 'https://open-meteo.com/en/docs/air-quality-api',
    status: 'active',
    notes: 'Primary real-time & 7–30 day hourly environmental ingestion endpoint (no API key required).'
  },
  {
    id: 'open-meteo-weather',
    name: 'Open-Meteo Weather Forecast API',
    dataType: 'Temperature, Relative Humidity, Wind Speed/Direction, Surface Pressure',
    updateFrequency: 'Hourly',
    lastUpdated: new Date().toISOString(),
    licenseOrTerms: 'CC BY 4.0',
    url: 'https://open-meteo.com/en/docs',
    status: 'active',
    notes: 'Provides meteorological covariates used for dispersion analysis and ML predictions.'
  },
  {
    id: 'cpcb-mpcb-caaqms',
    name: 'CPCB / MPCB Continuous Ambient Air Quality Monitoring (CAAQMS)',
    dataType: 'Official Indian ground station monitoring reference & NAQI standards',
    updateFrequency: 'Continuous / 15-min–Hourly',
    lastUpdated: '2026-12-17T00:00:00Z',
    licenseOrTerms: 'Open Government Data India / Public Portal',
    url: 'https://airquality.cpcb.gov.in/',
    status: 'reference',
    notes: 'Official India NAQI breakpoints, station metadata, and documented emission source studies.'
  },
  {
    id: 'waqi-aqicn',
    name: 'World Air Quality Index (WAQI) Feed Adapter',
    dataType: 'Ground monitoring station readings',
    updateFrequency: 'Hourly',
    lastUpdated: 'Optional API token',
    licenseOrTerms: 'WAQI API Terms of Service',
    url: 'https://aqicn.org/api/',
    status: 'optional_token',
    notes: 'Activated automatically when WAQI_API_TOKEN is supplied in environment variables.'
  },
  {
    id: 'census-india-2011',
    name: 'Census of India 2011 (Office of Registrar General & Census Commissioner)',
    dataType: 'Official municipal population & city area baselines',
    updateFrequency: 'Decadal Census (2011 baseline)',
    lastUpdated: '2011-03-01T00:00:00Z',
    licenseOrTerms: 'Government of India Open Data',
    url: 'https://censusindia.gov.in/',
    status: 'active',
    notes: 'Official census population figures explicitly separated from 2025 urban projections.'
  },
  {
    id: 'un-wup-estimates',
    name: 'UN World Urbanization Prospects (2025 Urban Agglomeration Estimates)',
    dataType: 'Projected urban agglomeration population figures',
    updateFrequency: 'Biennial revision',
    lastUpdated: '2025-01-01T00:00:00Z',
    licenseOrTerms: 'CC BY 3.0 IGO',
    url: 'https://population.un.org/wup/',
    status: 'active',
    notes: 'Clearly labeled as statistical urban projections rather than official census enumerations.'
  },
  {
    id: 'who-aqg-2021',
    name: 'WHO Global Air Quality Guidelines (2021)',
    dataType: 'Health risk thresholds & pollutant exposure benchmarks (PM2.5 15 µg/m³ 24h)',
    updateFrequency: 'Guideline standard',
    lastUpdated: '2021-09-22T00:00:00Z',
    licenseOrTerms: 'WHO Public Health Guidance',
    url: 'https://www.who.int/publications/i/item/9789240034228',
    status: 'active',
    notes: 'Used as scientific reference alongside US EPA and India CPCB NAQI health classifications.'
  }
];

const STATION_SEEDS: Array<Omit<MonitoringStation, 'lastAqi' | 'dominantPollutant' | 'dataMode'>> = [
  { id: 'st-mum-bandra', cityId: 'mumbai', name: 'Bandra Kurla Complex (MPCB)', operator: 'MPCB / CPCB', latitude: 19.0653, longitude: 72.8681, status: 'active' },
  { id: 'st-mum-colaba', cityId: 'mumbai', name: 'Colaba Coastal Station (SAFAR)', operator: 'IITM SAFAR', latitude: 18.9067, longitude: 72.8147, status: 'active' },
  { id: 'st-mum-andheri', cityId: 'mumbai', name: 'Chakala Andheri East (MPCB)', operator: 'MPCB', latitude: 19.1136, longitude: 72.8697, status: 'active' },
  { id: 'st-pune-shivajinagar', cityId: 'pune', name: 'Shivajinagar Central (SAFAR)', operator: 'IITM SAFAR', latitude: 18.5308, longitude: 73.8475, status: 'active' },
  { id: 'st-pune-katraj', cityId: 'pune', name: 'Katraj Dairy Corridor (MPCB)', operator: 'MPCB', latitude: 18.4575, longitude: 73.8677, status: 'active' },
  { id: 'st-pune-bhosari', cityId: 'pune', name: 'Bhosari Industrial (MPCB)', operator: 'MPCB', latitude: 18.6298, longitude: 73.8479, status: 'active' },
  { id: 'st-nsk-gangapur', cityId: 'nashik', name: 'Gangapur Road CAAQMS', operator: 'MPCB', latitude: 20.0085, longitude: 73.7604, status: 'active' },
  { id: 'st-nsk-satpur', cityId: 'nashik', name: 'Satpur MIDC Station', operator: 'MPCB', latitude: 19.9912, longitude: 73.7335, status: 'reference' },
  { id: 'st-ngp-civil', cityId: 'nagpur', name: 'Civil Lines GPO (MPCB)', operator: 'MPCB', latitude: 21.1539, longitude: 79.0762, status: 'active' },
  { id: 'st-ngp-hingna', cityId: 'nagpur', name: 'Hingna Industrial Corridor', operator: 'MPCB', latitude: 21.0972, longitude: 78.9935, status: 'reference' },
  { id: 'st-thn-kasarvadavali', cityId: 'thane', name: 'Kasarvadavali Ghodbunder', operator: 'MPCB', latitude: 19.2665, longitude: 72.9672, status: 'active' },
  { id: 'st-csn-morechowk', cityId: 'chhatrapati-sambhajinagar', name: 'More Chowk Waluj CAAQMS', operator: 'MPCB', latitude: 19.8397, longitude: 75.2392, status: 'active' },
  { id: 'st-klp-mahadwar', cityId: 'kolhapur', name: 'Mahadwar Road Station', operator: 'MPCB', latitude: 16.696, longitude: 74.221, status: 'active' },
  { id: 'st-slp-saiful', cityId: 'solapur', name: 'Solapur University / Vijapur Rd', operator: 'MPCB', latitude: 17.643, longitude: 75.893, status: 'active' },
  { id: 'st-nm-nerul', cityId: 'navi-mumbai', name: 'Nerul DY Patil Node (MPCB)', operator: 'MPCB', latitude: 19.0431, longitude: 73.0252, status: 'active' },
  { id: 'st-nm-airoli', cityId: 'navi-mumbai', name: 'Airoli TTC Belt', operator: 'MPCB', latitude: 19.1579, longitude: 72.9935, status: 'active' },
  { id: 'st-blr-hebbal', cityId: 'bengaluru', name: 'Hebbal BTM Reference', operator: 'KSPCB', latitude: 13.0358, longitude: 77.597, status: 'reference' },
  { id: 'st-del-ito', cityId: 'delhi', name: 'ITO / Anand Vihar Reference', operator: 'CPCB / DPCC', latitude: 28.6289, longitude: 77.2405, status: 'reference' },
  { id: 'st-hyd-jubilee', cityId: 'hyderabad', name: 'Sanathnagar / Jubilee Hills', operator: 'TSPCB', latitude: 17.4562, longitude: 78.4426, status: 'reference' },
  { id: 'st-chn-manali', cityId: 'chennai', name: 'Manali / Alandur Reference', operator: 'TNPCB', latitude: 13.1645, longitude: 80.2628, status: 'reference' },
  { id: 'st-amd-navrangpura', cityId: 'ahmedabad', name: 'Navrangpura / Maninagar', operator: 'SAFAR / GPCB', latitude: 23.0365, longitude: 72.5611, status: 'reference' },
  { id: 'st-kol-ballygunge', cityId: 'kolkata', name: 'Ballygunge / Victoria Reference', operator: 'WBPCB', latitude: 22.5367, longitude: 88.3639, status: 'reference' }
];

export class AirAwareDatabase {
  private db: DatabaseSync;

  constructor(dbPath: string = config.sqlitePath) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
    this.seedMetadata();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS cities (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        alternate_name TEXT,
        state TEXT NOT NULL,
        country TEXT NOT NULL,
        role TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        elevation_meters INTEGER NOT NULL,
        area_sq_km REAL NOT NULL,
        census_2011_population INTEGER NOT NULL,
        census_source TEXT NOT NULL,
        estimated_2025_population INTEGER NOT NULL,
        estimate_source TEXT NOT NULL,
        estimate_methodology TEXT NOT NULL,
        population_density_per_sq_km REAL NOT NULL,
        region_description TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS monitoring_stations (
        id TEXT PRIMARY KEY,
        city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        operator TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        status TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_stations_city ON monitoring_stations(city_id);

      CREATE TABLE IF NOT EXISTS pollution_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
        recorded_at TEXT NOT NULL,
        aqi INTEGER NOT NULL,
        us_aqi INTEGER,
        india_naqi INTEGER,
        dominant_pollutant TEXT NOT NULL,
        category TEXT NOT NULL,
        pm25 REAL NOT NULL,
        pm10 REAL NOT NULL,
        no2 REAL NOT NULL,
        so2 REAL NOT NULL,
        co REAL NOT NULL,
        o3 REAL NOT NULL,
        temperature_c REAL NOT NULL,
        humidity_percent REAL NOT NULL,
        wind_speed_kmh REAL NOT NULL,
        wind_direction_deg REAL NOT NULL,
        surface_pressure_hpa REAL,
        source_name TEXT NOT NULL,
        source_url TEXT NOT NULL,
        data_mode TEXT NOT NULL,
        is_simulated INTEGER NOT NULL DEFAULT 0,
        UNIQUE(city_id, recorded_at, data_mode)
      );
      CREATE INDEX IF NOT EXISTS idx_readings_city_time ON pollution_readings(city_id, recorded_at DESC);

      CREATE TABLE IF NOT EXISTS model_evaluations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
        model_name TEXT NOT NULL,
        baseline_model_name TEXT NOT NULL,
        validation_strategy TEXT NOT NULL,
        training_window_hours INTEGER NOT NULL,
        sample_count INTEGER NOT NULL,
        mae REAL NOT NULL,
        rmse REAL NOT NULL,
        r2 REAL NOT NULL,
        baseline_mae REAL NOT NULL,
        baseline_rmse REAL NOT NULL,
        trained_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
        generated_at TEXT NOT NULL,
        target_timestamp TEXT NOT NULL,
        horizon_hours INTEGER NOT NULL,
        predicted_aqi INTEGER NOT NULL,
        lower_bound_aqi INTEGER NOT NULL,
        upper_bound_aqi INTEGER NOT NULL,
        confidence_percent INTEGER NOT NULL,
        category TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_predictions_city_gen ON predictions(city_id, generated_at DESC);

      CREATE TABLE IF NOT EXISTS data_quality_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        city_id TEXT,
        source_name TEXT NOT NULL,
        severity TEXT NOT NULL,
        reason TEXT NOT NULL,
        logged_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS alert_preferences (
        session_id TEXT PRIMARY KEY,
        city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
        aqi_threshold INTEGER NOT NULL DEFAULT 150,
        browser_notifications_enabled INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );
    `);
  }

  private seedMetadata(): void {
    const insertCity = this.db.prepare(`
      INSERT OR REPLACE INTO cities (
        id, name, alternate_name, state, country, role, latitude, longitude,
        elevation_meters, area_sq_km, census_2011_population, census_source,
        estimated_2025_population, estimate_source, estimate_methodology,
        population_density_per_sq_km, region_description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const c of SUPPORTED_CITIES) {
      insertCity.run(
        c.id,
        c.name,
        c.alternateName ?? null,
        c.state,
        c.country,
        c.role,
        c.latitude,
        c.longitude,
        c.elevationMeters,
        c.areaSqKm,
        c.census2011Population,
        c.censusSource,
        c.estimated2025Population,
        c.estimateSource,
        c.estimateMethodology,
        c.populationDensityPerSqKm,
        c.regionDescription
      );
    }

    const insertStation = this.db.prepare(`
      INSERT OR REPLACE INTO monitoring_stations (id, city_id, name, operator, latitude, longitude, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const st of STATION_SEEDS) {
      insertStation.run(st.id, st.cityId, st.name, st.operator, st.latitude, st.longitude, st.status);
    }
  }

  upsertReadings(readings: PollutionReading[]): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO pollution_readings (
        city_id, recorded_at, aqi, us_aqi, india_naqi, dominant_pollutant, category,
        pm25, pm10, no2, so2, co, o3, temperature_c, humidity_percent,
        wind_speed_kmh, wind_direction_deg, surface_pressure_hpa,
        source_name, source_url, data_mode, is_simulated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    this.db.exec('BEGIN');
    try {
      for (const r of readings) {
        stmt.run(
          r.cityId,
          r.timestamp,
          r.aqi,
          r.usAqi ?? r.aqi,
          r.indiaNaqi ?? r.aqi,
          r.dominantPollutant,
          r.category,
          r.pollutants.pm25,
          r.pollutants.pm10,
          r.pollutants.no2,
          r.pollutants.so2,
          r.pollutants.co,
          r.pollutants.o3,
          r.weather.temperatureC,
          r.weather.humidityPercent,
          r.weather.windSpeedKmh,
          r.weather.windDirectionDeg,
          r.weather.surfacePressureHpa,
          r.sourceName,
          r.sourceUrl,
          r.dataMode,
          r.isSimulated ? 1 : 0
        );
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  getLatestReading(cityId: string): PollutionReading | null {
    const row = this.db
      .prepare(
        `SELECT * FROM pollution_readings
         WHERE city_id = ?
         ORDER BY is_simulated ASC, recorded_at DESC
         LIMIT 1`
      )
      .get(cityId) as Record<string, unknown> | undefined;
    return row ? this.mapRowToReading(row) : null;
  }

  getLatestReadingsAll(): PollutionReading[] {
    const rows = this.db
      .prepare(
        `SELECT r.* FROM pollution_readings r
         INNER JOIN (
           SELECT city_id, MAX(recorded_at) AS max_ts
           FROM pollution_readings
           GROUP BY city_id
         ) latest ON r.city_id = latest.city_id AND r.recorded_at = latest.max_ts
         ORDER BY r.city_id ASC`
      )
      .all() as Array<Record<string, unknown>>;

    const byCity = new Map<string, PollutionReading>();
    for (const row of rows) {
      const mapped = this.mapRowToReading(row);
      const existing = byCity.get(mapped.cityId);
      if (!existing || (!mapped.isSimulated && existing.isSimulated)) {
        byCity.set(mapped.cityId, mapped);
      }
    }
    return Array.from(byCity.values());
  }

  getCityHistory(cityId: string, limitHours: number): PollutionReading[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM pollution_readings
         WHERE city_id = ?
         ORDER BY recorded_at DESC
         LIMIT ?`
      )
      .all(cityId, limitHours) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapRowToReading(r)).reverse();
  }

  getStationsForCity(cityId?: string): Array<Omit<MonitoringStation, 'lastAqi' | 'dominantPollutant' | 'dataMode'>> {
    const rows = cityId
      ? (this.db.prepare(`SELECT * FROM monitoring_stations WHERE city_id = ?`).all(cityId) as Array<Record<string, unknown>>)
      : (this.db.prepare(`SELECT * FROM monitoring_stations`).all() as Array<Record<string, unknown>>);
    return rows.map((r) => ({
      id: String(r.id),
      cityId: String(r.city_id),
      name: String(r.name),
      operator: String(r.operator),
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      status: r.status === 'active' ? 'active' : 'reference'
    }));
  }

  savePredictionBatch(
    cityId: string,
    generatedAt: string,
    points: PredictionPoint[],
    evalMetrics: ModelEvaluationMetrics
  ): void {
    const insertPred = this.db.prepare(`
      INSERT INTO predictions (
        city_id, generated_at, target_timestamp, horizon_hours,
        predicted_aqi, lower_bound_aqi, upper_bound_aqi, confidence_percent, category
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertEval = this.db.prepare(`
      INSERT INTO model_evaluations (
        city_id, model_name, baseline_model_name, validation_strategy,
        training_window_hours, sample_count, mae, rmse, r2,
        baseline_mae, baseline_rmse, trained_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    this.db.exec('BEGIN');
    try {
      this.db.prepare(`DELETE FROM predictions WHERE city_id = ?`).run(cityId);
      for (const p of points) {
        insertPred.run(
          cityId,
          generatedAt,
          p.timestamp,
          p.horizonHours,
          p.predictedAqi,
          p.lowerBoundAqi,
          p.upperBoundAqi,
          p.confidencePercent,
          p.category
        );
      }
      insertEval.run(
        cityId,
        evalMetrics.modelName,
        evalMetrics.baselineModelName,
        evalMetrics.validationStrategy,
        evalMetrics.trainingWindowHours,
        evalMetrics.sampleCount,
        evalMetrics.mae,
        evalMetrics.rmse,
        evalMetrics.r2,
        evalMetrics.baselineMae,
        evalMetrics.baselineRmse,
        evalMetrics.trainedAt
      );
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  logDataQualityIssue(cityId: string | null, sourceName: string, severity: 'warning' | 'rejected', reason: string): void {
    this.db
      .prepare(
        `INSERT INTO data_quality_logs (city_id, source_name, severity, reason, logged_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(cityId, sourceName, severity, reason, new Date().toISOString());
  }

  getDataQualityLogs(limit = 20): Array<{
    id: number;
    cityId: string | null;
    sourceName: string;
    severity: string;
    reason: string;
    loggedAt: string;
  }> {
    const rows = this.db
      .prepare(`SELECT * FROM data_quality_logs ORDER BY id DESC LIMIT ?`)
      .all(limit) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: Number(r.id),
      cityId: r.city_id ? String(r.city_id) : null,
      sourceName: String(r.source_name),
      severity: String(r.severity),
      reason: String(r.reason),
      loggedAt: String(r.logged_at)
    }));
  }

  upsertAlertPreference(sessionId: string, cityId: string, aqiThreshold: number, enabled: boolean): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO alert_preferences (session_id, city_id, aqi_threshold, browser_notifications_enabled, updated_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(sessionId, cityId, aqiThreshold, enabled ? 1 : 0, new Date().toISOString());
  }

  getAlertPreference(sessionId: string): {
    cityId: string;
    aqiThreshold: number;
    browserNotificationsEnabled: boolean;
    updatedAt: string;
  } | null {
    const row = this.db
      .prepare(`SELECT * FROM alert_preferences WHERE session_id = ?`)
      .get(sessionId) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      cityId: String(row.city_id),
      aqiThreshold: Number(row.aqi_threshold),
      browserNotificationsEnabled: Number(row.browser_notifications_enabled) === 1,
      updatedAt: String(row.updated_at)
    };
  }

  getCityCatalog(): CityMetadata[] {
    return SUPPORTED_CITIES;
  }

  close(): void {
    this.db.close();
  }

  private mapRowToReading(row: Record<string, unknown>): PollutionReading {
    const timestamp = String(row.recorded_at);
    const ageHours = (Date.now() - Date.parse(timestamp)) / (1000 * 60 * 60);
    return {
      id: String(row.id),
      cityId: String(row.city_id),
      timestamp,
      aqi: Number(row.aqi),
      usAqi: row.us_aqi != null ? Number(row.us_aqi) : undefined,
      indiaNaqi: row.india_naqi != null ? Number(row.india_naqi) : undefined,
      dominantPollutant: String(row.dominant_pollutant) as PollutionReading['dominantPollutant'],
      category: String(row.category) as PollutionReading['category'],
      pollutants: {
        pm25: Number(row.pm25),
        pm10: Number(row.pm10),
        no2: Number(row.no2),
        so2: Number(row.so2),
        co: Number(row.co),
        o3: Number(row.o3)
      },
      weather: {
        temperatureC: Number(row.temperature_c),
        humidityPercent: Number(row.humidity_percent),
        windSpeedKmh: Number(row.wind_speed_kmh),
        windDirectionDeg: Number(row.wind_direction_deg),
        surfacePressureHpa: row.surface_pressure_hpa != null ? Number(row.surface_pressure_hpa) : null
      },
      sourceName: String(row.source_name),
      sourceUrl: String(row.source_url),
      dataMode: String(row.data_mode) as PollutionReading['dataMode'],
      isSimulated: Number(row.is_simulated) === 1,
      stale: ageHours > 3
    };
  }
}
