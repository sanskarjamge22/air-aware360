'use client';

import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { HeartPulse, ShieldAlert, AlertTriangle } from 'lucide-react';
import {
  HEALTH_DISCLAIMER,
  HEALTH_RISK_CATEGORIES,
  evaluateHealthRisk
} from '@air-aware/shared';
import { useAirAware } from '@/context/AirAwareContext';
import { AqiBadge } from '@/components/AqiBadge';

export default function HealthRiskPage() {
  const { items, selectedCity, selectedReading } = useAirAware();
  const [simulatedAqi, setSimulatedAqi] = useState<number | null>(null);

  const activeAqi = simulatedAqi ?? selectedReading?.aqi ?? 115;
  const activePollutant = selectedReading?.dominantPollutant ?? 'pm25';
  const assessment = useMemo(
    () => evaluateHealthRisk(activeAqi, activePollutant),
    [activeAqi, activePollutant]
  );

  const cityRiskChart = items.map(({ city, reading }) => ({
    name: city.name,
    aqi: reading?.aqi ?? 0,
    pm25: reading?.pollutants.pm25 ?? 0
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-300">
            <HeartPulse className="h-4 w-4" aria-hidden="true" />
            <span>Public Health Interpretation Engine</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Health Risk &amp; Exposure Intelligence
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Evidence-based translation of AQI numbers into clear guidance for citizens and sensitive groups.
          </p>
        </div>

        <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-2.5 text-xs">
          <span>Test AQI Level:</span>
          <input
            type="range"
            min={15}
            max={400}
            value={activeAqi}
            onChange={(e) => setSimulatedAqi(Number(e.target.value))}
            aria-label="Simulate AQI level for health risk interpretation"
          />
          <span className="font-mono font-bold text-cyan-300">{activeAqi}</span>
          {simulatedAqi !== null && (
            <button
              type="button"
              onClick={() => setSimulatedAqi(null)}
              className="text-[11px] text-slate-400 underline hover:text-white"
            >
              Reset to {selectedCity?.name ?? 'Live'}
            </button>
          )}
        </div>
      </div>

      {/* Active Assessment */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs uppercase tracking-wider text-slate-400">
              {simulatedAqi === null ? `Live Assessment · ${selectedCity?.name ?? 'City'}` : 'Interactive Threshold Inspector'}
            </span>
            <h2 className="mt-1 text-2xl font-bold text-white">
              AQI {assessment.aqi} — {assessment.category.label}
            </h2>
          </div>
          <AqiBadge aqi={assessment.aqi} size="lg" />
        </div>

        <p className="mt-3 text-sm text-slate-200">{assessment.category.meaning}</p>
        <p className="mt-1 text-xs text-slate-400">{assessment.dominantPollutantNote}</p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="text-sm font-bold text-white">Who May Be Affected</h3>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-300">
              {assessment.category.affectedGroups.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="text-sm font-bold text-white">Practical Precautions</h3>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-300">
              {assessment.category.precautions.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-950/25 p-3 text-xs text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <span>{HEALTH_DISCLAIMER}</span>
        </div>
      </section>

      {/* All 6 AQI Categories Reference */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <h2 id="categories-heading" className="text-xl font-bold text-white">
          Standard AQI Health Risk Categories
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Object.values(HEALTH_RISK_CATEGORIES).map((cat) => (
            <div key={cat.key} className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${cat.badgeClass}`}>
                  {cat.label}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  AQI {cat.aqiMin}–{cat.aqiMax}
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-300">{cat.meaning}</p>
              <p className="mt-2 text-[11px] text-cyan-200">
                <ShieldAlert className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                {cat.outdoorActivityGuidance}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Health Dashboard Comparison Chart */}
      <section className="glass-panel rounded-2xl p-6">
        <h2 className="text-lg font-bold text-white">City-Wide AQI &amp; PM2.5 Exposure Overview</h2>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cityRiskChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="name" tick={{ fill: '#cbd5e1', fontSize: 10 }} angle={-20} textAnchor="end" height={55} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#091122', borderColor: '#334155', fontSize: 12 }} />
              <Bar dataKey="aqi" name="AQI" fill="#22d3ee" radius={[4, 4, 0, 0]} />
              <Bar dataKey="pm25" name="PM2.5 (µg/m³)" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
