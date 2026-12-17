import type { CityMetadata, PollutionReading, ValidationResult } from './types.js';

/**
 * Validates incoming environmental reading before storing or surfacing.
 * Rejects impossible values (negative concentrations, invalid timestamps, AQI > 1000).
 */
export function validatePollutionReading(
  reading: Partial<PollutionReading>
): ValidationResult<PollutionReading> {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!reading.cityId || typeof reading.cityId !== 'string') {
    errors.push('Missing or invalid cityId');
  }

  if (!reading.timestamp || Number.isNaN(Date.parse(reading.timestamp))) {
    errors.push('Invalid or missing ISO-8601 timestamp');
  } else {
    const ts = Date.parse(reading.timestamp);
    const futureLimit = Date.now() + 24 * 60 * 60 * 1000;
    if (ts > futureLimit) {
      errors.push('Reading timestamp cannot be more than 24h in the future');
    }
  }

  if (typeof reading.aqi !== 'number' || !Number.isFinite(reading.aqi) || reading.aqi < 0 || reading.aqi > 1000) {
    errors.push('AQI must be a finite number between 0 and 1000');
  } else if (reading.aqi > 500) {
    warnings.push('AQI exceeds standard 500 scale ceiling; verify extreme episode sensor calibration');
  }

  const p = reading.pollutants;
  if (!p) {
    errors.push('Missing pollutants object');
  } else {
    const checks: Array<[string, number, number]> = [
      ['pm25', p.pm25, 1500],
      ['pm10', p.pm10, 2500],
      ['no2', p.no2, 2000],
      ['so2', p.so2, 2000],
      ['co', p.co, 50000],
      ['o3', p.o3, 1500]
    ];
    for (const [name, val, max] of checks) {
      if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
        errors.push(`Pollutant ${name} cannot be negative or non-finite`);
      } else if (val > max) {
        errors.push(`Pollutant ${name} (${val}) exceeds physical plausibility threshold (${max})`);
      }
    }
  }

  const w = reading.weather;
  if (!w) {
    errors.push('Missing weather object');
  } else {
    if (typeof w.temperatureC !== 'number' || w.temperatureC < -30 || w.temperatureC > 60) {
      errors.push('Temperature out of physical bounds (-30°C to 60°C)');
    }
    if (typeof w.humidityPercent !== 'number' || w.humidityPercent < 0 || w.humidityPercent > 100) {
      errors.push('Humidity must be between 0% and 100%');
    }
    if (typeof w.windSpeedKmh !== 'number' || w.windSpeedKmh < 0 || w.windSpeedKmh > 300) {
      errors.push('Wind speed out of valid bounds (0–300 km/h)');
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  return {
    valid: true,
    value: reading as PollutionReading,
    errors: [],
    warnings
  };
}

/** Haversine distance in kilometers between two lat/lng coordinates. */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestCity(
  lat: number,
  lon: number,
  cities: CityMetadata[]
): { city: CityMetadata; distanceKm: number } {
  let best = cities[0];
  let bestDist = Infinity;
  for (const city of cities) {
    const dist = haversineDistanceKm(lat, lon, city.latitude, city.longitude);
    if (dist < bestDist) {
      bestDist = dist;
      best = city;
    }
  }
  return { city: best, distanceKm: Math.round(bestDist * 10) / 10 };
}
