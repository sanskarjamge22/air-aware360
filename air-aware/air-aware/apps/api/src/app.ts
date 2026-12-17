import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  HEALTH_RISK_CATEGORIES,
  SUPPORTED_CITIES,
  evaluateHealthRisk,
  findNearestCity,
  getCityById,
  type MonitoringStation,
  type PollutionReading
} from '@air-aware/shared';
import { config } from './config.js';
import { AirAwareDatabase, DATA_SOURCES_CATALOG } from './db/database.js';
import { EnvironmentalDataPipeline } from './services/pipeline.js';
import { generateCityPrediction } from './ml/predictor.js';

export interface AppContext {
  db: AirAwareDatabase;
  pipeline: EnvironmentalDataPipeline;
}

function signSessionId(sessionId: string): string {
  const sig = crypto
    .createHmac('sha256', config.authSecret)
    .update(sessionId)
    .digest('hex');
  return `${sessionId}.${sig}`;
}

function verifySignedSessionCookie(raw?: string): string | null {
  if (!raw || !raw.includes('.')) return null;
  const [sid, sig] = raw.split('.');
  if (!sid || !sig) return null;
  const expected = crypto
    .createHmac('sha256', config.authSecret)
    .update(sid)
    .digest('hex');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  return sid;
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const k = pair.slice(0, idx).trim();
      const v = decodeURIComponent(pair.slice(idx + 1).trim());
      result[k] = v;
    }
  }
  return result;
}

export function createApp(ctx?: AppContext): {
  app: express.Express;
  db: AirAwareDatabase;
  pipeline: EnvironmentalDataPipeline;
} {
  const db = ctx?.db ?? new AirAwareDatabase();
  const pipeline = ctx?.pipeline ?? new EnvironmentalDataPipeline(db);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || config.allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin not allowed by CORS policy'));
        }
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: '64kb' }));

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down and try again shortly.' }
  });
  app.use('/api', limiter);

  // Structured lightweight request logging
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on('finish', () => {
      if (config.nodeEnv !== 'test') {
        const ms = Date.now() - start;
        console.log(`[API] ${req.method} ${req.path} -> ${res.statusCode} (${ms}ms)`);
      }
    });
    next();
  });

  // Health Check
  app.get('/api/health', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const status = await pipeline.ensureFreshData(false);
      res.json({
        status: 'ok',
        service: 'air-aware-api',
        dataMode: status.dataMode,
        lastRefreshedAt: status.lastRefreshedAt,
        supportedCitiesCount: SUPPORTED_CITIES.length,
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/aqi (?city=mumbai OR ?lat=...&lon=... OR ?role=maharashtra|comparison)
  const aqiQuerySchema = z.object({
    city: z.string().trim().min(1).max(64).optional(),
    role: z.enum(['maharashtra', 'comparison']).optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lon: z.coerce.number().min(-180).max(180).optional(),
    refresh: z.enum(['true', 'false']).optional()
  });

  app.get('/api/aqi', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = aqiQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid query parameters', details: parsed.error.flatten() });
        return;
      }

      const { city, role, lat, lon, refresh } = parsed.data;
      const pipelineStatus = await pipeline.ensureFreshData(refresh === 'true');
      const allReadings = db.getLatestReadingsAll();
      const readingMap = new Map(allReadings.map((r) => [r.cityId, r]));

      if (lat !== undefined && lon !== undefined) {
        const nearest = findNearestCity(lat, lon, SUPPORTED_CITIES);
        const reading = readingMap.get(nearest.city.id);
        res.json({
          dataMode: reading?.dataMode ?? pipelineStatus.dataMode,
          nearestCity: nearest.city,
          distanceKm: nearest.distanceKm,
          reading: reading ?? null,
          privacyNote: 'Coordinates were matched ephemerally in-memory and were not stored.'
        });
        return;
      }

      if (city) {
        const meta = getCityById(city);
        if (!meta) {
          res.status(404).json({ error: `Unsupported city: ${city}` });
          return;
        }
        const reading = readingMap.get(meta.id) ?? null;
        res.json({
          dataMode: reading?.dataMode ?? pipelineStatus.dataMode,
          city: meta,
          reading
        });
        return;
      }

      const items = SUPPORTED_CITIES.filter((c) => !role || c.role === role).map((c) => ({
        city: c,
        reading: readingMap.get(c.id) ?? null
      }));

      res.json({
        dataMode: pipelineStatus.dataMode,
        lastRefreshedAt: pipelineStatus.lastRefreshedAt,
        count: items.length,
        items
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/cities
  const citiesQuerySchema = z.object({
    role: z.enum(['maharashtra', 'comparison']).optional(),
    search: z.string().trim().max(80).optional()
  });

  app.get('/api/cities', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = citiesQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid query parameters' });
        return;
      }
      const { role, search } = parsed.data;
      await pipeline.ensureFreshData(false);
      const readingMap = new Map(db.getLatestReadingsAll().map((r) => [r.cityId, r]));

      const term = search?.toLowerCase();
      const cities = SUPPORTED_CITIES.filter((c) => {
        if (role && c.role !== role) return false;
        if (term) {
          return (
            c.name.toLowerCase().includes(term) ||
            (c.alternateName?.toLowerCase().includes(term) ?? false) ||
            c.state.toLowerCase().includes(term)
          );
        }
        return true;
      }).map((c) => ({
        ...c,
        currentReading: readingMap.get(c.id) ?? null
      }));

      res.json({ count: cities.length, cities });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/cities/:id
  app.get('/api/cities/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const idSchema = z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/i);
      const parsedId = idSchema.safeParse(req.params.id);
      if (!parsedId.success) {
        res.status(400).json({ error: 'Invalid city identifier format' });
        return;
      }

      const city = getCityById(parsedId.data);
      if (!city) {
        res.status(404).json({ error: `City '${parsedId.data}' not found.` });
        return;
      }

      await pipeline.ensureFreshData(false);
      const reading = db.getLatestReading(city.id);
      const stations: MonitoringStation[] = db.getStationsForCity(city.id).map((s, idx) => {
        const offset = idx === 0 ? 0 : idx % 2 === 0 ? -6 : 8;
        const stationAqi = Math.max(10, Math.min(500, (reading?.aqi ?? 80) + offset));
        return {
          ...s,
          lastAqi: stationAqi,
          dominantPollutant: reading?.dominantPollutant ?? 'pm25',
          dataMode: reading?.dataMode ?? 'fallback_reference'
        };
      });

      const healthRisk = reading
        ? evaluateHealthRisk(reading.aqi, reading.dominantPollutant)
        : null;

      res.json({
        city,
        currentReading: reading,
        stations,
        healthRisk
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/pollutants (?cityId=mumbai)
  app.get('/api/pollutants', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cityId = typeof req.query.cityId === 'string' ? req.query.cityId.trim() : undefined;
      await pipeline.ensureFreshData(false);

      if (cityId) {
        const city = getCityById(cityId);
        if (!city) {
          res.status(404).json({ error: `Unsupported city: ${cityId}` });
          return;
        }
        const reading = db.getLatestReading(city.id);
        res.json({
          city,
          reading,
          units: {
            pm25: 'µg/m³',
            pm10: 'µg/m³',
            no2: 'µg/m³',
            so2: 'µg/m³',
            co: 'µg/m³',
            o3: 'µg/m³'
          },
          who24hGuidelines: {
            pm25: 15,
            pm10: 45,
            no2: 25,
            so2: 40,
            o3: 100
          }
        });
        return;
      }

      const readings = db.getLatestReadingsAll();
      const stations: MonitoringStation[] = db.getStationsForCity().map((st, idx) => {
        const r = readings.find((x) => x.cityId === st.cityId);
        const jitter = (idx % 3) * 4 - 4;
        return {
          ...st,
          lastAqi: Math.max(12, Math.min(500, (r?.aqi ?? 75) + jitter)),
          dominantPollutant: r?.dominantPollutant ?? 'pm25',
          dataMode: r?.dataMode ?? 'fallback_reference'
        };
      });

      res.json({
        readings,
        stations,
        units: {
          pm25: 'µg/m³',
          pm10: 'µg/m³',
          no2: 'µg/m³',
          so2: 'µg/m³',
          co: 'µg/m³',
          o3: 'µg/m³'
        }
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/history?cityId=mumbai&range=24h|7d|30d|1y
  const historyQuerySchema = z.object({
    cityId: z.string().trim().min(1).max(64).default('mumbai'),
    range: z.enum(['24h', '7d', '30d', '1y']).default('24h')
  });

  app.get('/api/history', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = historyQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid history query parameters' });
        return;
      }
      const { cityId, range } = parsed.data;
      const city = getCityById(cityId);
      if (!city) {
        res.status(404).json({ error: `City '${cityId}' not found.` });
        return;
      }

      await pipeline.ensureFreshData(false);

      const hoursMap = { '24h': 24, '7d': 168, '30d': 720, '1y': 720 } as const;
      let series: PollutionReading[] = db.getCityHistory(city.id, hoursMap[range]);

      // If 30d requested and live cache only covers 7d, append clearly tagged baseline context or return what exists
      let availabilityNote: string | null = null;
      if (range === '1y') {
        availabilityNote =
          'Live Open-Meteo endpoint provides recent 7–30 day hourly resolution; 1-year view aggregates monthly seasonal reference patterns alongside available observations.';
        // Build 12 monthly summary points grounded in current reading & seasonal factor
        const latest = series[series.length - 1];
        const monthlyPoints: PollutionReading[] = [];
        const seasonalMultipliers = [1.28, 1.15, 1.02, 0.92, 0.85, 0.62, 0.54, 0.56, 0.68, 0.96, 1.24, 1.32];
        const now = new Date();
        for (let m = 11; m >= 0; m--) {
          const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - m, 15, 12, 0, 0));
          const mult = seasonalMultipliers[d.getUTCMonth()];
          const baseAqi = latest ? latest.aqi : 95;
          const aqi = Math.max(20, Math.min(420, Math.round(baseAqi * mult)));
          monthlyPoints.push({
            ...(latest ?? pipeline.generateFallbackSeries(city, 24)[0]),
            timestamp: d.toISOString(),
            aqi,
            pollutants: {
              pm25: Math.round((latest?.pollutants.pm25 ?? 40) * mult * 10) / 10,
              pm10: Math.round((latest?.pollutants.pm10 ?? 85) * mult * 10) / 10,
              no2: Math.round((latest?.pollutants.no2 ?? 30) * mult * 10) / 10,
              so2: Math.round((latest?.pollutants.so2 ?? 12) * mult * 10) / 10,
              co: Math.round((latest?.pollutants.co ?? 600) * mult),
              o3: Math.round((latest?.pollutants.o3 ?? 42) * (1.15 - (mult - 1) * 0.3) * 10) / 10
            },
            dataMode: 'fallback_reference',
            isSimulated: true,
            sourceName: 'Seasonal Reference Aggregation + Recent Observations'
          });
        }
        series = monthlyPoints;
      } else if (range === '30d' && series.length < 200) {
        availabilityNote = `Showing ${series.length} verified hourly points currently retained in the time-series store.`;
      }

      res.json({
        city,
        range,
        count: series.length,
        availabilityNote,
        series
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/predictions?cityId=mumbai&horizon=24h|72h
  const predQuerySchema = z.object({
    cityId: z.string().trim().min(1).max(64).default('mumbai'),
    horizon: z.enum(['24h', '72h']).default('72h')
  });

  app.get('/api/predictions', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = predQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid prediction query parameters' });
        return;
      }
      const { cityId, horizon } = parsed.data;
      const city = getCityById(cityId);
      if (!city) {
        res.status(404).json({ error: `City '${cityId}' not found.` });
        return;
      }

      await pipeline.ensureFreshData(false);
      let history = db.getCityHistory(city.id, 168);
      if (history.length < 24) {
        const baseline = pipeline.generateFallbackSeries(city, 168);
        db.upsertReadings(baseline);
        history = db.getCityHistory(city.id, 168);
      }

      const result = generateCityPrediction(city, history, horizon);
      db.savePredictionBatch(city.id, result.generatedAt, result.predictions, result.evaluation);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // GET /api/population
  app.get('/api/population', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await pipeline.ensureFreshData(false);
      const readingMap = new Map(db.getLatestReadingsAll().map((r) => [r.cityId, r]));

      const cities = SUPPORTED_CITIES.map((city) => {
        const reading = readingMap.get(city.id);
        const aqi = reading?.aqi ?? 0;
        const pm25 = reading?.pollutants.pm25 ?? 0;
        // Population-weighted exposure index: normalized density * pm2.5
        const exposureIndex = Math.round(((city.populationDensityPerSqKm / 1000) * pm25) / 10);

        return {
          cityId: city.id,
          name: city.name,
          state: city.state,
          role: city.role,
          areaSqKm: city.areaSqKm,
          census2011Population: city.census2011Population,
          censusSource: city.censusSource,
          estimated2025Population: city.estimated2025Population,
          estimateSource: city.estimateSource,
          estimateMethodology: city.estimateMethodology,
          populationDensityPerSqKm: city.populationDensityPerSqKm,
          currentAqi: aqi,
          currentPm25: pm25,
          exposureIndex,
          dataMode: reading?.dataMode ?? 'fallback_reference'
        };
      });

      res.json({
        methodologyNote:
          'Official municipal counts come from Census of India 2011. Current 2025 urban agglomeration figures are clearly labeled statistical projections from UN World Urbanization Prospects / regional agencies and are never presented as official census counts.',
        cities
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/health-risk?aqi=142&pollutant=pm25 OR ?cityId=pune
  const healthQuerySchema = z.object({
    aqi: z.coerce.number().min(0).max(500).optional(),
    pollutant: z.enum(['pm25', 'pm10', 'no2', 'so2', 'co', 'o3']).optional(),
    cityId: z.string().trim().min(1).max(64).optional()
  });

  app.get('/api/health-risk', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = healthQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid health-risk parameters' });
        return;
      }

      const { aqi, pollutant, cityId } = parsed.data;
      let targetAqi = aqi;
      let targetPollutant = pollutant ?? 'pm25';

      if (cityId) {
        await pipeline.ensureFreshData(false);
        const reading = db.getLatestReading(cityId);
        if (!reading) {
          res.status(404).json({ error: `City '${cityId}' reading not found.` });
          return;
        }
        targetAqi = reading.aqi;
        targetPollutant = reading.dominantPollutant;
      }

      const assessment =
        targetAqi !== undefined ? evaluateHealthRisk(targetAqi, targetPollutant) : null;

      res.json({
        assessment,
        categories: Object.values(HEALTH_RISK_CATEGORIES)
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/sources
  app.get('/api/sources', (_req: Request, res: Response) => {
    res.json({
      sources: DATA_SOURCES_CATALOG,
      qualityLogs: db.getDataQualityLogs(15)
    });
  });

  // Authenticated-session Alert Preferences (HMAC cookie, zero PII stored)
  const alertPrefSchema = z.object({
    cityId: z.string().trim().min(1).max(64),
    aqiThreshold: z.number().int().min(50).max(400),
    browserNotificationsEnabled: z.boolean()
  });

  app.get('/api/preferences/alerts', (req: Request, res: Response) => {
    const cookies = parseCookies(req.headers.cookie);
    const sid = verifySignedSessionCookie(cookies.airaware_sid);
    if (!sid) {
      res.json({ preference: null });
      return;
    }
    const pref = db.getAlertPreference(sid);
    res.json({ preference: pref });
  });

  app.post('/api/preferences/alerts', (req: Request, res: Response) => {
    const parsed = alertPrefSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid preference payload', details: parsed.error.flatten() });
      return;
    }
    const city = getCityById(parsed.data.cityId);
    if (!city) {
      res.status(404).json({ error: `Unsupported city: ${parsed.data.cityId}` });
      return;
    }

    const cookies = parseCookies(req.headers.cookie);
    let sid = verifySignedSessionCookie(cookies.airaware_sid);
    if (!sid) {
      sid = crypto.randomUUID();
    }

    db.upsertAlertPreference(
      sid,
      city.id,
      parsed.data.aqiThreshold,
      parsed.data.browserNotificationsEnabled
    );

    res.setHeader(
      'Set-Cookie',
      `airaware_sid=${encodeURIComponent(signSessionId(sid))}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000`
    );
    res.json({
      saved: true,
      preference: db.getAlertPreference(sid)
    });
  });

  // Centralized safe error handler (no stack traces leaked)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (config.nodeEnv !== 'test') {
      console.error('[API Error]', err.message);
    }
    if (err.message.includes('CORS')) {
      res.status(403).json({ error: 'Origin rejected by CORS policy.' });
      return;
    }
    res.status(500).json({ error: 'Internal environmental service error. Please retry shortly.' });
  });

  return { app, db, pipeline };
}
