'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { ArrowLeft, MapPin, ShieldAlert, Radio, Info } from 'lucide-react';
import { apiClient, type CityDetailResponse, type HistoryResponse } from '@/lib/api';
import { AqiBadge } from '@/components/AqiBadge';
import { DataTransparencyBar } from '@/components/DataTransparencyBar';

export default function CityDetailPage() {
  const params = useParams<{ id: string }>();
  const cityId = params?.id ?? 'mumbai';

  const [detail, setDetail] = useState<CityDetailResponse | null>(null);
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [range, setRange] = useState<'24h' | '7d' | '30d' | '1y'>('24h');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiClient
      .getCityDetail(cityId)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'City could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cityId]);

  useEffect(() => {
    let active = true;
    apiClient
      .getHistory(cityId, range)
      .then((res) => {
        if (active) setHistory(res);
      })
      .catch(() => {
        if (active) setHistory(null);
      });
    return () => {
      active = false;
    };
  }, [cityId, range]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-300 sm:px-6">
        Fetching the latest air-quality data for {cityId}...
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-12 sm:px-6">
        <p className="text-rose-300">{error ?? 'No verified data is currently available for this location.'}</p>
        <Link href="/cities" className="text-sm text-cyan-300 hover:underline">
          ← Back to Cities
        </Link>
      </div>
    );
  }

  const { city, currentReading, stations, healthRisk } = detail;

  const chartData = (history?.series ?? []).map((r) => ({
    label:
      range === '24h'
        ? new Date(r.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        : range === '1y'
          ? new Date(r.timestamp).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
          : new Date(r.timestamp).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
    aqi: r.aqi,
    pm25: r.pollutants.pm25,
    pm10: r.pollutants.pm10
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/cities"
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All Supported Cities
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">{city.name}</h1>
            <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300">
              {city.role === 'maharashtra' ? 'Maharashtra Primary' : 'Comparison / Reference City'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-300">
            {city.state}, {city.country} · Coordinates: {city.latitude}°N, {city.longitude}°E · Elevation:{' '}
            {city.elevationMeters} m
          </p>
        </div>

        {currentReading && <AqiBadge aqi={currentReading.aqi} size="lg" />}
      </div>

      {currentReading && (
        <DataTransparencyBar
          sourceName={currentReading.sourceName}
          updatedAt={currentReading.timestamp}
          dataMode={currentReading.dataMode}
          isSimulated={currentReading.isSimulated}
        />
      )}

      {/* Overview & Population */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Geographic &amp; Weather Overview
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">{city.regionDescription}</p>
          {currentReading && (
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-800 pt-3 text-xs">
              <div>Temp: <strong>{currentReading.weather.temperatureC}°C</strong></div>
              <div>Humidity: <strong>{currentReading.weather.humidityPercent}%</strong></div>
              <div>Wind: <strong>{currentReading.weather.windSpeedKmh} km/h</strong></div>
              <div>Pressure: <strong>{currentReading.weather.surfacePressureHpa ?? '—'} hPa</strong></div>
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Population &amp; Density
          </h2>
          <div className="mt-2 space-y-2 text-xs">
            <div>
              <span className="text-slate-400">Official 2011 Census:</span>{' '}
              <strong className="font-mono text-sm text-white">
                {city.census2011Population.toLocaleString()}
              </strong>
              <p className="text-[11px] text-slate-400">{city.censusSource}</p>
            </div>
            <div className="border-t border-slate-800 pt-2">
              <span className="text-slate-400">2025 Urban Estimate:</span>{' '}
              <strong className="font-mono text-sm text-cyan-200">
                {city.estimated2025Population.toLocaleString()}
              </strong>
              <p className="text-[11px] text-slate-400">{city.estimateSource}</p>
            </div>
            <div>
              Density: <strong>{city.populationDensityPerSqKm.toLocaleString()} / km²</strong> ({city.areaSqKm} km²)
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Pollution Profile (µg/m³)
          </h2>
          {currentReading ? (
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-950/70 p-2">PM2.5: <strong>{currentReading.pollutants.pm25}</strong></div>
              <div className="rounded-lg bg-slate-950/70 p-2">PM10: <strong>{currentReading.pollutants.pm10}</strong></div>
              <div className="rounded-lg bg-slate-950/70 p-2">NO₂: <strong>{currentReading.pollutants.no2}</strong></div>
              <div className="rounded-lg bg-slate-950/70 p-2">SO₂: <strong>{currentReading.pollutants.so2}</strong></div>
              <div className="rounded-lg bg-slate-950/70 p-2">CO: <strong>{currentReading.pollutants.co}</strong></div>
              <div className="rounded-lg bg-slate-950/70 p-2">O₃: <strong>{currentReading.pollutants.o3}</strong></div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-400">No pollutant reading available.</p>
          )}
        </div>
      </div>

      {/* Historical Trends */}
      <section aria-labelledby="history-chart-heading" className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="history-chart-heading" className="text-xl font-bold text-white">
              Historical AQI &amp; PM2.5 Trend
            </h2>
            {history?.availabilityNote && (
              <p className="mt-1 flex items-center gap-1 text-xs text-amber-200">
                <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {history.availabilityNote}
              </p>
            )}
          </div>
          <div className="flex gap-1.5" role="group" aria-label="Historical time range">
            {(['24h', '7d', '30d', '1y'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase ${
                  range === r
                    ? 'bg-cyan-400 text-slate-950'
                    : 'border border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="h-72 w-full">
            <h3 className="mb-2 text-xs font-semibold uppercase text-slate-400">AQI Over Time</h3>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} minTickGap={24} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#091122', borderColor: '#334155', fontSize: 12 }}
                />
                <Line type="monotone" dataKey="aqi" name="AQI" stroke="#22d3ee" strokeWidth={2.2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="h-72 w-full">
            <h3 className="mb-2 text-xs font-semibold uppercase text-slate-400">PM2.5 vs PM10 (µg/m³)</h3>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} minTickGap={24} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#091122', borderColor: '#334155', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="pm10" name="PM10 (µg/m³)" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.14} />
                <Area type="monotone" dataKey="pm25" name="PM2.5 (µg/m³)" stroke="#10b981" fill="#10b981" fillOpacity={0.22} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Health Impact & City Pollution Factors */}
      <div className="grid gap-6 lg:grid-cols-2">
        {healthRisk && (
          <section className="glass-panel rounded-2xl p-6">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-orange-400" aria-hidden="true" />
              <h2 className="text-xl font-bold text-white">Health Impact Interpretation</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {healthRisk.category.meaning} {healthRisk.dominantPollutantNote}
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {healthRisk.organImpacts.map((o) => (
                <div key={o.organ} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-white">{o.organ}</span>
                    <span className="text-cyan-300">{o.riskLevel}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{o.explanation}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-slate-400">{healthRisk.disclaimer}</p>
          </section>
        )}

        <section className="glass-panel rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            <h2 className="text-xl font-bold text-white">Documented Pollution Factors</h2>
          </div>
          <div className="mt-4 space-y-3">
            {city.pollutionFactors.map((factor, idx) => (
              <div key={idx} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  {factor.category}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">{factor.summary}</p>
                <p className="mt-1 text-[11px] text-slate-400">Reference: {factor.evidenceSource}</p>
              </div>
            ))}
          </div>

          <h3 className="mt-5 flex items-center gap-1.5 text-sm font-bold text-white">
            <Radio className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Monitoring Stations ({stations.length})
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
            {stations.map((st) => (
              <li
                key={st.id}
                className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/40 px-3 py-2"
              >
                <span>
                  {st.name} <span className="text-slate-500">({st.operator})</span>
                </span>
                <span className="font-mono font-semibold text-cyan-200">AQI {st.lastAqi}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
