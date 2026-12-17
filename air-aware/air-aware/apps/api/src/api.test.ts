import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from './app.js';
import { AirAwareDatabase } from './db/database.js';
import { EnvironmentalDataPipeline } from './services/pipeline.js';
import { config } from './config.js';

describe('AIR AWARE Backend API & ML Integration Tests', () => {
  let db: AirAwareDatabase;
  let app: ReturnType<typeof createApp>['app'];

  before(() => {
    // Run tests deterministically without external network calls
    config.enableExternalApis = false;
    config.nodeEnv = 'test';
    db = new AirAwareDatabase(':memory:');
    const pipeline = new EnvironmentalDataPipeline(db);
    ({ app } = createApp({ db, pipeline }));
  });

  after(() => {
    db.close();
  });

  it('GET /api/health returns ok and 15 supported cities', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.supportedCitiesCount, 15);
    // Security header check
    assert.equal(res.headers['x-powered-by'], undefined);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
  });

  it('GET /api/aqi returns all 15 cities with explicit fallback label when external APIs disabled', async () => {
    const res = await request(app).get('/api/aqi');
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 15);
    assert.equal(res.body.dataMode, 'fallback_reference');
    const first = res.body.items[0];
    assert.ok(first.reading);
    assert.equal(first.reading.isSimulated, true);
  });

  it('GET /api/aqi?lat=18.52&lon=73.85 detects Pune without storing location', async () => {
    const res = await request(app).get('/api/aqi?lat=18.52&lon=73.85');
    assert.equal(res.status, 200);
    assert.equal(res.body.nearestCity.id, 'pune');
    assert.match(res.body.privacyNote, /not stored/i);
  });

  it('GET /api/cities/:id returns detailed city intelligence & rejects malformed IDs', async () => {
    const ok = await request(app).get('/api/cities/mumbai');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.city.name, 'Mumbai');
    assert.ok(ok.body.stations.length >= 2);
    assert.ok(ok.body.healthRisk);

    const badSql = await request(app).get("/api/cities/mumbai' OR '1'='1");
    assert.equal(badSql.status, 400);
  });

  it('GET /api/history supports 24h, 7d, 30d, and 1y ranges', async () => {
    const r24 = await request(app).get('/api/history?cityId=pune&range=24h');
    assert.equal(r24.status, 200);
    assert.equal(r24.body.series.length, 24);

    const r1y = await request(app).get('/api/history?cityId=pune&range=1y');
    assert.equal(r1y.status, 200);
    assert.equal(r1y.body.series.length, 12);
    assert.ok(r1y.body.availabilityNote);
  });

  it('GET /api/predictions runs time-aware GBDT ML training, baseline eval, and explanations', async () => {
    const res = await request(app).get('/api/predictions?cityId=mumbai&horizon=72h');
    assert.equal(res.status, 200);
    assert.ok(res.body.predictions.length >= 6);
    assert.ok(typeof res.body.evaluation.mae === 'number');
    assert.ok(typeof res.body.evaluation.rmse === 'number');
    assert.ok(typeof res.body.evaluation.r2 === 'number');
    assert.ok(typeof res.body.evaluation.baselineMae === 'number');
    assert.match(res.body.evaluation.validationStrategy, /zero leakage/i);
    assert.ok(res.body.drivers.length > 0);
    assert.match(res.body.disclaimer, /not be treated as guaranteed forecasts/i);

    for (const p of res.body.predictions) {
      assert.ok(p.lowerBoundAqi <= p.predictedAqi);
      assert.ok(p.predictedAqi <= p.upperBoundAqi);
    }
  });

  it('GET /api/population separates Census 2011 from 2025 projections', async () => {
    const res = await request(app).get('/api/population');
    assert.equal(res.status, 200);
    assert.equal(res.body.cities.length, 15);
    assert.match(res.body.methodologyNote, /Census of India 2011/i);
  });

  it('GET /api/health-risk and /api/sources return authoritative metadata', async () => {
    const hr = await request(app).get('/api/health-risk?aqi=142&pollutant=pm25');
    assert.equal(hr.status, 200);
    assert.equal(hr.body.assessment.category.key, 'UNHEALTHY_FOR_SENSITIVE');
    assert.equal(hr.body.categories.length, 6);

    const src = await request(app).get('/api/sources');
    assert.equal(src.status, 200);
    assert.ok(src.body.sources.length >= 5);
  });

  it('POST /api/preferences/alerts sets signed cookie and persists alert preferences', async () => {
    const agent = request.agent(app);
    const saveRes = await agent.post('/api/preferences/alerts').send({
      cityId: 'pune',
      aqiThreshold: 140,
      browserNotificationsEnabled: true
    });
    assert.equal(saveRes.status, 200);
    assert.equal(saveRes.body.saved, true);
    assert.equal(saveRes.body.preference.cityId, 'pune');

    const getRes = await agent.get('/api/preferences/alerts');
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.preference.aqiThreshold, 140);
  });

  it('Rejects invalid query parameters cleanly without leaking stack traces', async () => {
    const res = await request(app).get('/api/aqi?lat=999&lon=73');
    assert.equal(res.status, 400);
    assert.equal(res.body.stack, undefined);
  });
});
