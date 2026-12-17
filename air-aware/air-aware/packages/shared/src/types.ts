export type CityRole = 'maharashtra' | 'comparison';

export type AqiCategoryKey =
  | 'GOOD'
  | 'MODERATE'
  | 'UNHEALTHY_FOR_SENSITIVE'
  | 'UNHEALTHY'
  | 'VERY_UNHEALTHY'
  | 'HAZARDOUS';

export type DataMode = 'live' | 'cached_live' | 'fallback_reference';

export interface CityPollutionFactor {
  category:
    | 'Traffic'
    | 'Industrial'
    | 'Construction'
    | 'Dust'
    | 'Weather'
    | 'Seasonal'
    | 'Biomass / Crop Burning'
    | 'Urban Density';
  summary: string;
  evidenceSource: string;
}

export interface CityMetadata {
  id: string;
  name: string;
  alternateName?: string;
  state: string;
  country: string;
  role: CityRole;
  latitude: number;
  longitude: number;
  elevationMeters: number;
  areaSqKm: number;
  /** Official Census of India 2011 city/UA population */
  census2011Population: number;
  censusSource: string;
  /** Clearly labeled estimated urban agglomeration figure (not an official census count) */
  estimated2025Population: number;
  estimateSource: string;
  estimateMethodology: string;
  populationDensityPerSqKm: number;
  regionDescription: string;
  pollutionFactors: CityPollutionFactor[];
}

export interface PollutantConcentrations {
  pm25: number; // µg/m³
  pm10: number; // µg/m³
  no2: number;  // µg/m³
  so2: number;  // µg/m³
  co: number;   // µg/m³ (or mg/m³ normalized to µg/m³)
  o3: number;   // µg/m³
}

export interface WeatherSnapshot {
  temperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  surfacePressureHpa: number | null;
}

export interface PollutionReading {
  id?: string;
  cityId: string;
  timestamp: string; // ISO-8601 UTC
  aqi: number;
  usAqi?: number;
  indiaNaqi?: number;
  dominantPollutant: keyof PollutantConcentrations;
  category: AqiCategoryKey;
  pollutants: PollutantConcentrations;
  weather: WeatherSnapshot;
  sourceName: string;
  sourceUrl: string;
  dataMode: DataMode;
  isSimulated: boolean;
  stale: boolean;
}

export interface MonitoringStation {
  id: string;
  cityId: string;
  name: string;
  operator: string;
  latitude: number;
  longitude: number;
  lastAqi: number;
  dominantPollutant: keyof PollutantConcentrations;
  status: 'active' | 'reference';
  dataMode: DataMode;
}

export interface HealthRiskCategoryInfo {
  key: AqiCategoryKey;
  label: string;
  aqiMin: number;
  aqiMax: number;
  colorHex: string;
  textClass: string;
  badgeClass: string;
  meaning: string;
  affectedGroups: string[];
  precautions: string[];
  outdoorActivityGuidance: string;
}

export interface HealthRiskAssessment {
  aqi: number;
  category: HealthRiskCategoryInfo;
  dominantPollutant: keyof PollutantConcentrations;
  dominantPollutantNote: string;
  organImpacts: Array<{
    organ: 'Lungs' | 'Heart' | 'Brain' | 'Eyes';
    riskLevel: 'Low' | 'Moderate' | 'Elevated' | 'High';
    explanation: string;
  }>;
  disclaimer: string;
}

export interface FeatureContribution {
  feature: string;
  label: string;
  impactAqi: number;
  direction: 'up' | 'down' | 'neutral';
  explanation: string;
}

export interface PredictionPoint {
  timestamp: string;
  horizonHours: number;
  predictedAqi: number;
  lowerBoundAqi: number;
  upperBoundAqi: number;
  confidencePercent: number;
  category: AqiCategoryKey;
}

export interface ModelEvaluationMetrics {
  modelName: string;
  baselineModelName: string;
  validationStrategy: string;
  trainingWindowHours: number;
  sampleCount: number;
  mae: number;
  rmse: number;
  r2: number;
  baselineMae: number;
  baselineRmse: number;
  improvementOverBaselinePercent: number;
  trainedAt: string;
}

export interface CityPredictionResponse {
  cityId: string;
  cityName: string;
  generatedAt: string;
  dataMode: DataMode;
  isSimulated: boolean;
  currentAqi: number;
  predictions: PredictionPoint[];
  evaluation: ModelEvaluationMetrics;
  drivers: FeatureContribution[];
  explanationSummary: string;
  disclaimer: string;
}

export interface DataSourceInfo {
  id: string;
  name: string;
  dataType: string;
  updateFrequency: string;
  lastUpdated: string;
  licenseOrTerms: string;
  url: string;
  status: 'active' | 'optional_token' | 'reference';
  notes: string;
}

export interface ValidationResult<T> {
  valid: boolean;
  value?: T;
  errors: string[];
  warnings: string[];
}
