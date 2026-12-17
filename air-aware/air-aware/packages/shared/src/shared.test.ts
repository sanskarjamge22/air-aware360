import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateUsAqi,
  calculateIndiaNaqi,
  classifyAqiCategory,
  evaluateHealthRisk,
  validatePollutionReading,
  findNearestCity,
  SUPPORTED_CITIES
} from './index.js';

describe('@air-aware/shared domain & validation', () => {
  it('computes accurate US EPA AQI & dominant pollutant', () => {
    const res = calculateUsAqi({
      pm25: 55.4,
      pm10: 80,
      no2: 30,
      so2: 10,
      co: 500,
      o3: 40
    });
    assert.equal(res.aqi, 150);
    assert.equal(res.dominantPollutant, 'pm25');
    assert.equal(classifyAqiCategory(res.aqi), 'UNHEALTHY_FOR_SENSITIVE');
  });

  it('computes India NAQI correctly', () => {
    const naqi = calculateIndiaNaqi({
      pm25: 60,
      pm10: 100,
      no2: 40,
      so2: 15,
      co: 800,
      o3: 50
    });
    assert.equal(naqi, 100);
  });

  it('classifies all 6 health risk categories with medical disclaimer', () => {
    assert.equal(evaluateHealthRisk(25, 'pm25').category.key, 'GOOD');
    assert.equal(evaluateHealthRisk(75, 'pm10').category.key, 'MODERATE');
    assert.equal(evaluateHealthRisk(125, 'pm25').category.key, 'UNHEALTHY_FOR_SENSITIVE');
    assert.equal(evaluateHealthRisk(175, 'no2').category.key, 'UNHEALTHY');
    assert.equal(evaluateHealthRisk(250, 'pm25').category.key, 'VERY_UNHEALTHY');
    const haz = evaluateHealthRisk(340, 'pm25');
    assert.equal(haz.category.key, 'HAZARDOUS');
    assert.match(haz.disclaimer, /does not replace professional medical advice/i);
  });

  it('rejects negative pollutant values, impossible AQI, and bad timestamps', () => {
    const bad = validatePollutionReading({
      cityId: 'pune',
      timestamp: 'not-a-date',
      aqi: 1400,
      pollutants: { pm25: -5, pm10: 50, no2: 20, so2: 10, co: 300, o3: 40 },
      weather: {
        temperatureC: 28,
        humidityPercent: 55,
        windSpeedKmh: 12,
        windDirectionDeg: 240,
        surfacePressureHpa: 1012
      }
    });
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.some((e) => e.includes('timestamp')));
    assert.ok(bad.errors.some((e) => e.includes('AQI')));
    assert.ok(bad.errors.some((e) => e.includes('pm25')));
  });

  it('accepts valid reading', () => {
    const ok = validatePollutionReading({
      cityId: 'mumbai',
      timestamp: new Date().toISOString(),
      aqi: 92,
      dominantPollutant: 'pm25',
      category: 'MODERATE',
      pollutants: { pm25: 31, pm10: 62, no2: 28, so2: 12, co: 450, o3: 48 },
      weather: {
        temperatureC: 30,
        humidityPercent: 72,
        windSpeedKmh: 15,
        windDirectionDeg: 270,
        surfacePressureHpa: 1009
      },
      sourceName: 'Open-Meteo Air Quality',
      sourceUrl: 'https://open-meteo.com',
      dataMode: 'live',
      isSimulated: false,
      stale: false
    });
    assert.equal(ok.valid, true);
  });

  it('contains all 9 Maharashtra cities and 6 comparison cities', () => {
    const mh = SUPPORTED_CITIES.filter((c) => c.role === 'maharashtra');
    const comp = SUPPORTED_CITIES.filter((c) => c.role === 'comparison');
    assert.equal(mh.length, 9);
    assert.equal(comp.length, 6);
  });

  it('finds nearest supported city using Haversine distance', () => {
    const nearest = findNearestCity(18.53, 73.85, SUPPORTED_CITIES);
    assert.equal(nearest.city.id, 'pune');
    assert.ok(nearest.distanceKm < 5);
  });
});
