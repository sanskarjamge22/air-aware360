'use client';

import React, { useEffect, useState } from 'react';
import {
  Thermometer,
  Droplets,
  Wind,
  Gauge,
  Bell,
  Clock,
  Compass,
  CheckCircle2
} from 'lucide-react';
import { useAirAware } from '@/context/AirAwareContext';
import { apiClient } from '@/lib/api';
import { AqiBadge } from '@/components/AqiBadge';
import { DataTransparencyBar } from '@/components/DataTransparencyBar';
import type { CityPredictionResponse, PollutionReading } from '@air-aware/shared';

const WHO_LIMITS: Record<string, { label: string; limit: string; unit: string }> = {
  pm25: { label: 'PM2.5', limit: '15 µg/m³ (24h WHO)', unit: 'µg/m³' },
  pm10: { label: 'PM10', limit: '45 µg/m³ (24h WHO)', unit: 'µg/m³' },
  no2: { label: 'NO₂', limit: '25 µg/m³ (24h WHO)', unit: 'µg/m³' },
  so2: { label: 'SO₂', limit: '40 µg/m³ (24h WHO)', unit: 'µg/m³' },
  co: { label: 'CO', limit: '4000 µg/m³ (24h WHO)', unit: 'µg/m³' },
  o3: { label: 'O₃', limit: '100 µg/m³ (8h WHO)', unit: 'µg/m³' }
};

export default function LiveDashboardPage() {
  const {
    items,
    selectedCityId,
    setSelectedCityId,
    selectedCity,
    selectedReading,
    dataMode,
    lastRefreshedAt,
    loading,
    refreshData
  } = useAirAware();

  const [history24h, setHistory24h] = useState<PollutionReading[]>([]);
  const [prediction, setPrediction] = useState<CityPredictionResponse | null>(null);
  const [threshold, setThreshold] = useState(150);
  const [alertStatus, setAlertStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.getHistory(selectedCityId, '24h'),
      apiClient.getPrediction(selectedCityId, '24h')
    ])
      .then(([hist, pred]) => {
        if (!active) return;
        setHistory24h(hist.series);
        setPrediction(pred);
      })
      .catch(() => {
        if (!active) return;
        setHistory24h([]);
        setPrediction(null);
      });
    return () => {
      active = false;
    };
  }, [selectedCityId]);

  const enableSmartAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setAlertStatus('Browser notifications are unavailable in this browser.');
      return;
    }

    const perm = await Notification.requestPermission();
    const granted = perm === 'granted';

    try {
      await apiClient.saveAlertPreference({
        cityId: selectedCityId,
        aqiThreshold: threshold,
        browserNotificationsEnabled: granted
      });
      if (granted) {
        setAlertStatus(
          `Smart alerts enabled for ${selectedCity?.name ?? selectedCityId} when AQI exceeds ${threshold}.`
        );
        if (selectedReading && selectedReading.aqi >= threshold) {
          new Notification(`AIR AWARE Alert: ${selectedCity?.name}`, {
            body: `Current AQI is ${selectedReading.aqi} (${selectedReading.dominantPollutant.toUpperCase()} elevated).`
          });
        }
      } else {
        setAlertStatus('Notification permission was declined. Alert threshold saved without push notifications.');
      }
    } catch {
      setAlertStatus('Could not save alert preference. Please try again.');
    }
  };

  // Build Past -> Present -> Prediction timeline
  const pastPoints = history24h.slice(-4).map((r) => ({
    time: new Date(r.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    aqi: r.aqi,
    kind: 'Historical' as const
  }));

  const futurePoints = (prediction?.predictions.slice(0, 4) ?? []).map((p) => ({
    time: new Date(p.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    aqi: p.predictedAqi,
    kind: 'Predicted' as const
  }));

  const timeline = [...pastPoints, ...futurePoints];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Live AQI Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time pollutant telemetry, meteorological dispersion metrics, and Past → Present → Prediction timeline.
          </p>
        </div>

        <label className="text-xs text-slate-300">
          <span className="mb-1 block font-semibold">Select City</span>
          <select
            value={selectedCityId}
            onChange={(e) => setSelectedCityId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white"
          >
            {items.map(({ city }) => (
              <option key={city.id} value={city.id}>
                {city.name} ({city.state}){city.role === 'comparison' ? ' — Reference' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      <DataTransparencyBar
        sourceName={selectedReading?.sourceName ?? 'Open-Meteo Air Quality & Weather'}
        updatedAt={selectedReading?.timestamp ?? lastRefreshedAt}
        dataMode={dataMode}
        isSimulated={selectedReading?.isSimulated}
        onRefresh={refreshData}
        refreshing={loading}
      />

      {!selectedReading ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-300">
          Fetching the latest air-quality data...
        </div>
      ) : (
        <>
          {/* Top KPI Row */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="glass-panel flex flex-col justify-between rounded-2xl p-6">
              <div>
                <span className="text-xs uppercase tracking-wider text-slate-400">
                  {selectedCity?.name} · {selectedCity?.state}
                </span>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="font-mono text-5xl font-extrabold text-white">
                    {selectedReading.aqi}
                  </span>
                  <span className="text-xs text-slate-400">US EPA AQI</span>
                </div>
                <div className="mt-3">
                  <AqiBadge aqi={selectedReading.aqi} size="lg" showNumber={false} />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-300">
                <span>India CPCB NAQI: <strong>{selectedReading.indiaNaqi ?? '—'}</strong></span>
                <span>Dominant: <strong className="uppercase">{selectedReading.dominantPollutant}</strong></span>
              </div>
            </div>

            {/* Weather Conditions */}
            <div className="glass-panel rounded-2xl p-6 lg:col-span-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                Meteorological Dispersion Context
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <Thermometer className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <div className="mt-2 text-xs text-slate-400">Temperature</div>
                  <div className="font-mono text-lg font-bold text-white">
                    {selectedReading.weather.temperatureC} °C
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <Droplets className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                  <div className="mt-2 text-xs text-slate-400">Humidity</div>
                  <div className="font-mono text-lg font-bold text-white">
                    {selectedReading.weather.humidityPercent}%
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <Wind className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <div className="mt-2 text-xs text-slate-400">Wind Speed</div>
                  <div className="font-mono text-lg font-bold text-white">
                    {selectedReading.weather.windSpeedKmh} km/h
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                    <Compass className="h-3 w-3" aria-hidden="true" />
                    {selectedReading.weather.windDirectionDeg}°
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <Gauge className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                  <div className="mt-2 text-xs text-slate-400">Pressure</div>
                  <div className="font-mono text-lg font-bold text-white">
                    {selectedReading.weather.surfacePressureHpa ?? '—'} hPa
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pollutants Grid */}
          <section aria-labelledby="pollutant-grid-heading" className="space-y-3">
            <h2 id="pollutant-grid-heading" className="text-xl font-bold text-white">
              Pollutant Concentrations
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(selectedReading.pollutants).map(([key, value]) => {
                const meta = WHO_LIMITS[key];
                const isDominant = selectedReading.dominantPollutant === key;
                return (
                  <div
                    key={key}
                    className={`glass-panel rounded-xl p-4 ${
                      isDominant ? 'border-cyan-400/60' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{meta?.label ?? key.toUpperCase()}</span>
                      {isDominant && (
                        <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                          Dominant Driver
                        </span>
                      )}
                    </div>
                    <div className="mt-2 font-mono text-2xl font-bold text-cyan-200">
                      {value} <span className="text-xs font-normal text-slate-400">{meta?.unit}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">Guideline: {meta?.limit}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Past -> Present -> Prediction Timeline */}
          <section aria-labelledby="timeline-heading" className="glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-cyan-400" aria-hidden="true" />
                <h2 id="timeline-heading" className="text-lg font-bold text-white">
                  Air Quality Timeline (Past → Present → Prediction)
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Predicted points are dashed and clearly distinguished from observed readings
              </span>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-4 lg:grid-cols-8">
              {timeline.map((pt, idx) => (
                <div
                  key={`${pt.time}-${idx}`}
                  className={`rounded-xl p-3 text-center ${
                    pt.kind === 'Predicted'
                      ? 'border border-dashed border-indigo-400/60 bg-indigo-950/25'
                      : 'border border-slate-700 bg-slate-900/80'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-slate-400">{pt.time}</div>
                  <div className="mt-1 font-mono text-xl font-bold text-white">{pt.aqi}</div>
                  <div
                    className={`mt-1 text-[10px] font-semibold uppercase ${
                      pt.kind === 'Predicted' ? 'text-indigo-300' : 'text-emerald-300'
                    }`}
                  >
                    {pt.kind}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Smart Browser Alerts */}
          <section aria-labelledby="alerts-heading" className="glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-amber-400" aria-hidden="true" />
                  <h2 id="alerts-heading" className="text-lg font-bold text-white">
                    Smart Air Quality Alerts
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Receive a browser notification only when your chosen city crosses your AQI threshold. Requires explicit permission.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs text-slate-300">
                  Threshold AQI:{' '}
                  <input
                    type="number"
                    min={50}
                    max={400}
                    step={10}
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                    className="ml-1 w-20 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-sm text-white"
                  />
                </label>
                <button
                  type="button"
                  onClick={enableSmartAlerts}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Enable City Alert</span>
                </button>
              </div>
            </div>
            {alertStatus && (
              <p role="status" className="mt-3 text-xs text-cyan-200">
                {alertStatus}
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
