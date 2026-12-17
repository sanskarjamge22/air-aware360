import type { AqiCategoryKey, PollutantConcentrations } from './types.js';

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

// US EPA PM2.5 (24-hr µg/m³, updated 2024 breakpoints)
const PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0.0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 500.4, iLow: 301, iHigh: 500 }
];

// US EPA PM10 (µg/m³)
const PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 }
];

// India CPCB NAQI sub-index breakpoints for PM2.5 (µg/m³)
const INDIA_PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
  { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
  { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
  { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
  { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
  { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 }
];

// India CPCB NAQI sub-index breakpoints for PM10 (µg/m³)
const INDIA_PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
  { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
  { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
  { cLow: 431, cHigh: 600, iLow: 401, iHigh: 500 }
];

function computeSubIndex(concentration: number, breakpoints: Breakpoint[]): number {
  if (!Number.isFinite(concentration) || concentration < 0) return 0;
  for (const bp of breakpoints) {
    if (concentration <= bp.cHigh) {
      const clamped = Math.max(bp.cLow, concentration);
      const ratio = (clamped - bp.cLow) / Math.max(0.0001, bp.cHigh - bp.cLow);
      return Math.round(bp.iLow + ratio * (bp.iHigh - bp.iLow));
    }
  }
  return 500;
}

/**
 * Computes US EPA-style composite AQI from pollutant concentrations (µg/m³).
 */
export function calculateUsAqi(pollutants: PollutantConcentrations): {
  aqi: number;
  dominantPollutant: keyof PollutantConcentrations;
} {
  // Approximate gas conversions from µg/m³ at 25°C, 1 atm:
  // NO2: 1 ppb = 1.88 µg/m³; SO2: 1 ppb = 2.62 µg/m³; O3: 1 ppb = 1.96 µg/m³; CO: 1 ppm = 1145 µg/m³
  const no2Ppb = pollutants.no2 / 1.88;
  const so2Ppb = pollutants.so2 / 2.62;
  const o3Ppb = pollutants.o3 / 1.96;
  const coPpm = pollutants.co / 1145;

  const subIndices: Record<keyof PollutantConcentrations, number> = {
    pm25: computeSubIndex(Math.round(pollutants.pm25 * 10) / 10, PM25_BREAKPOINTS),
    pm10: computeSubIndex(Math.round(pollutants.pm10), PM10_BREAKPOINTS),
    no2: Math.min(500, Math.round((no2Ppb / 100) * 100)),
    so2: Math.min(500, Math.round((so2Ppb / 75) * 100)),
    co: Math.min(500, Math.round((coPpm / 9.4) * 100)),
    o3: Math.min(500, Math.round((o3Ppb / 70) * 100))
  };

  let dominantPollutant: keyof PollutantConcentrations = 'pm25';
  let maxVal = -1;
  for (const [key, val] of Object.entries(subIndices) as Array<[keyof PollutantConcentrations, number]>) {
    if (val > maxVal) {
      maxVal = val;
      dominantPollutant = key;
    }
  }

  return {
    aqi: Math.max(0, Math.min(500, maxVal)),
    dominantPollutant
  };
}

/**
 * Computes India CPCB National Air Quality Index (NAQI) from PM2.5 / PM10 / gases.
 */
export function calculateIndiaNaqi(pollutants: PollutantConcentrations): number {
  const pm25Sub = computeSubIndex(pollutants.pm25, INDIA_PM25_BREAKPOINTS);
  const pm10Sub = computeSubIndex(pollutants.pm10, INDIA_PM10_BREAKPOINTS);
  const no2Sub = Math.min(500, Math.round((pollutants.no2 / 80) * 100));
  const so2Sub = Math.min(500, Math.round((pollutants.so2 / 80) * 100));
  const o3Sub = Math.min(500, Math.round((pollutants.o3 / 100) * 100));
  const coSub = Math.min(500, Math.round((pollutants.co / 2000) * 100));
  return Math.max(pm25Sub, pm10Sub, no2Sub, so2Sub, o3Sub, coSub);
}

export function classifyAqiCategory(aqi: number): AqiCategoryKey {
  if (aqi <= 50) return 'GOOD';
  if (aqi <= 100) return 'MODERATE';
  if (aqi <= 150) return 'UNHEALTHY_FOR_SENSITIVE';
  if (aqi <= 200) return 'UNHEALTHY';
  if (aqi <= 300) return 'VERY_UNHEALTHY';
  return 'HAZARDOUS';
}
