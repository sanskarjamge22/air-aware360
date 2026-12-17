'use client';

import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { useAirAware } from '@/context/AirAwareContext';
import { AqiBadge } from '@/components/AqiBadge';

const PALETTE = ['#22d3ee', '#10b981', '#f59e0b', '#a855f7'];

export default function CompareCitiesPage() {
  const { items } = useAirAware();
  const [selectedIds, setSelectedIds] = useState<string[]>(['mumbai', 'pune', 'nagpur', 'delhi']);

  const toggleCity = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 2 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const selectedItems = useMemo(
    () => items.filter((i) => selectedIds.includes(i.city.id)),
    [items, selectedIds]
  );

  const barData = selectedItems.map(({ city, reading }) => ({
    name: city.name,
    aqi: reading?.aqi ?? 0,
    pm25: reading?.pollutants.pm25 ?? 0,
    pm10: reading?.pollutants.pm10 ?? 0
  }));

  // Normalize pollutants to 0-100 scale relative to reference ceiling for clean radar overlay
  const radarData = useMemo(() => {
    const metrics = [
      { key: 'pm25', label: 'PM2.5', max: 150 },
      { key: 'pm10', label: 'PM10', max: 250 },
      { key: 'no2', label: 'NO₂', max: 100 },
      { key: 'so2', label: 'SO₂', max: 50 },
      { key: 'o3', label: 'O₃', max: 120 }
    ] as const;

    return metrics.map((m) => {
      const row: Record<string, string | number> = { metric: m.label };
      for (const item of selectedItems) {
        const val = item.reading?.pollutants[m.key] ?? 0;
        row[item.city.name] = Math.min(100, Math.round((val / m.max) * 100));
      }
      return row;
    });
  }, [selectedItems]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Compare Cities</h1>
        <p className="mt-1 text-sm text-slate-400">
          Select 2 to 4 cities side by side to compare AQI, particulate matter, weather, and population density.
        </p>
      </div>

      {/* City Selector Chips */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Active Selection ({selectedIds.length}/4 cities)
        </div>
        <div className="flex flex-wrap gap-2">
          {items.map(({ city }) => {
            const active = selectedIds.includes(city.id);
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => toggleCity(city.id)}
                aria-pressed={active}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                {city.name}
                {city.role === 'comparison' ? ' (Ref)' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Side-by-side comparison cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {selectedItems.map(({ city, reading }, idx) => (
          <div
            key={city.id}
            className="glass-panel rounded-2xl p-5"
            style={{ borderTop: `3px solid ${PALETTE[idx % PALETTE.length]}` }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-white">{city.name}</h2>
                <p className="text-xs text-slate-400">
                  {city.state} {city.role === 'comparison' ? '· Reference' : ''}
                </p>
              </div>
              {reading && <AqiBadge aqi={reading.aqi} size="sm" />}
            </div>

            <dl className="mt-4 space-y-2 border-t border-slate-800 pt-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-400">PM2.5</dt>
                <dd className="font-mono font-semibold text-white">{reading?.pollutants.pm25 ?? '—'} µg/m³</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">PM10</dt>
                <dd className="font-mono font-semibold text-white">{reading?.pollutants.pm10 ?? '—'} µg/m³</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Temperature</dt>
                <dd className="font-mono font-semibold text-white">{reading?.weather.temperatureC ?? '—'} °C</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Wind Speed</dt>
                <dd className="font-mono font-semibold text-white">{reading?.weather.windSpeedKmh ?? '—'} km/h</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Census 2011 Pop.</dt>
                <dd className="font-mono font-semibold text-white">
                  {(city.census2011Population / 1_000_000).toFixed(2)}M
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Density</dt>
                <dd className="font-mono font-semibold text-white">
                  {city.populationDensityPerSqKm.toLocaleString()}/km²
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white">AQI, PM2.5 &amp; PM10 Bar Comparison</h2>
          <p className="text-xs text-slate-400">Direct pollutant and composite index comparison</p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#091122', borderColor: '#334155', fontSize: 12 }} />
                <Legend />
                <Bar dataKey="aqi" name="AQI" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pm25" name="PM2.5 (µg/m³)" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pm10" name="PM10 (µg/m³)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white">Normalized Pollutant Profile Radar</h2>
          <p className="text-xs text-slate-400">Normalized index (0–100% of severe threshold) across 5 pollutants</p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.2)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#091122', borderColor: '#334155', fontSize: 12 }} />
                <Legend />
                {selectedItems.map((item, idx) => (
                  <Radar
                    key={item.city.id}
                    name={item.city.name}
                    dataKey={item.city.name}
                    stroke={PALETTE[idx % PALETTE.length]}
                    fill={PALETTE[idx % PALETTE.length]}
                    fillOpacity={0.18}
                  />
                ))}
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
