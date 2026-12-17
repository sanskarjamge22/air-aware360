import type {
  CityMetadata,
  CityPredictionResponse,
  DataMode,
  DataSourceInfo,
  HealthRiskAssessment,
  HealthRiskCategoryInfo,
  MonitoringStation,
  PollutionReading
} from '@air-aware/shared';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export interface CityWithReading {
  city: CityMetadata;
  reading: PollutionReading | null;
}

export interface AqiAllResponse {
  dataMode: DataMode;
  lastRefreshedAt: string;
  count: number;
  items: CityWithReading[];
}

export interface NearestCityResponse {
  dataMode: DataMode;
  nearestCity: CityMetadata;
  distanceKm: number;
  reading: PollutionReading | null;
  privacyNote: string;
}

export interface CityDetailResponse {
  city: CityMetadata;
  currentReading: PollutionReading | null;
  stations: MonitoringStation[];
  healthRisk: HealthRiskAssessment | null;
}

export interface HistoryResponse {
  city: CityMetadata;
  range: '24h' | '7d' | '30d' | '1y';
  count: number;
  availabilityNote: string | null;
  series: PollutionReading[];
}

export interface PopulationCityMetric {
  cityId: string;
  name: string;
  state: string;
  role: 'maharashtra' | 'comparison';
  areaSqKm: number;
  census2011Population: number;
  censusSource: string;
  estimated2025Population: number;
  estimateSource: string;
  estimateMethodology: string;
  populationDensityPerSqKm: number;
  currentAqi: number;
  currentPm25: number;
  exposureIndex: number;
  dataMode: DataMode;
}

export interface PopulationResponse {
  methodologyNote: string;
  cities: PopulationCityMetric[];
}

export interface SourcesResponse {
  sources: DataSourceInfo[];
  qualityLogs: Array<{
    id: number;
    cityId: string | null;
    sourceName: string;
    severity: string;
    reason: string;
    loggedAt: string;
  }>;
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {})
    },
    cache: 'no-store'
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(body.error || `API request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export const apiClient = {
  getAllAqi: (refresh = false) =>
    fetchJson<AqiAllResponse>(`/aqi${refresh ? '?refresh=true' : ''}`),
  getNearestCityAqi: (lat: number, lon: number) =>
    fetchJson<NearestCityResponse>(`/aqi?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`),
  getCityDetail: (id: string) =>
    fetchJson<CityDetailResponse>(`/cities/${encodeURIComponent(id)}`),
  getPollutants: () =>
    fetchJson<{ readings: PollutionReading[]; stations: MonitoringStation[]; units: Record<string, string> }>('/pollutants'),
  getHistory: (cityId: string, range: '24h' | '7d' | '30d' | '1y') =>
    fetchJson<HistoryResponse>(`/history?cityId=${encodeURIComponent(cityId)}&range=${range}`),
  getPrediction: (cityId: string, horizon: '24h' | '72h' = '72h') =>
    fetchJson<CityPredictionResponse>(`/predictions?cityId=${encodeURIComponent(cityId)}&horizon=${horizon}`),
  getPopulation: () => fetchJson<PopulationResponse>('/population'),
  getHealthRisk: (aqi?: number, cityId?: string) => {
    const params = new URLSearchParams();
    if (aqi !== undefined) params.set('aqi', String(aqi));
    if (cityId) params.set('cityId', cityId);
    const qs = params.toString();
    return fetchJson<{ assessment: HealthRiskAssessment | null; categories: HealthRiskCategoryInfo[] }>(
      `/health-risk${qs ? `?${qs}` : ''}`
    );
  },
  getSources: () => fetchJson<SourcesResponse>('/sources'),
  saveAlertPreference: (payload: {
    cityId: string;
    aqiThreshold: number;
    browserNotificationsEnabled: boolean;
  }) =>
    fetchJson<{ saved: boolean; preference: { cityId: string; aqiThreshold: number; browserNotificationsEnabled: boolean } }>(
      '/preferences/alerts',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    )
};
