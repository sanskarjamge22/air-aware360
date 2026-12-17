'use client';

import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { Users, Info } from 'lucide-react';
import { apiClient, type PopulationResponse } from '@/lib/api';

export default function PopulationExposurePage() {
  const [data, setData] = useState<PopulationResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .getPopulation()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const scatterData = (data?.cities ?? []).map((c) => ({
    name: c.name,
    density: c.populationDensityPerSqKm,
    pm25: c.currentPm25,
    aqi: c.currentAqi,
    popMillions: Math.round((c.estimated2025Population / 1_000_000) * 100) / 100
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>Demographic &amp; Exposure Intelligence</span>
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">
          Population Exposure Analysis
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Connecting urban density, municipal area, and air pollution exposure with strict separation between official census counts and statistical estimates.
        </p>
      </div>

      {data && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-400/30 bg-cyan-950/25 p-4 text-xs leading-relaxed text-cyan-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
          <p>{data.methodologyNote}</p>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-300">Loading population &amp; exposure metrics...</p>
      ) : (
        <>
          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white">
              Population Density (people/km²) vs PM2.5 (µg/m³)
            </h2>
            <p className="text-xs text-slate-400">
              Bubble size reflects estimated 2025 urban agglomeration population.
            </p>
            <div className="mt-4 h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                  <XAxis
                    type="number"
                    dataKey="density"
                    name="Density"
                    unit=" /km²"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="pm25"
                    name="PM2.5"
                    unit=" µg/m³"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <ZAxis type="number" dataKey="popMillions" range={[80, 600]} name="Est. Pop (M)" />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    contentStyle={{ backgroundColor: '#091122', borderColor: '#334155', fontSize: 12 }}
                    formatter={(val, name) => [`${val}`, name]}
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.name ?? ''}
                  />
                  <Scatter name="Cities" data={scatterData} fill="#22d3ee" fillOpacity={0.75} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="glass-panel overflow-hidden rounded-2xl">
            <div className="border-b border-slate-800 px-6 py-4">
              <h2 className="text-lg font-bold text-white">
                City Population &amp; Exposure Ledger
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">City</th>
                    <th className="px-4 py-3">Census 2011 (Official)</th>
                    <th className="px-4 py-3">2025 UA Estimate</th>
                    <th className="px-4 py-3">Area (km²)</th>
                    <th className="px-4 py-3">Density (/km²)</th>
                    <th className="px-4 py-3">PM2.5 / AQI</th>
                    <th className="px-4 py-3">Exposure Index</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-slate-200">
                  {(data?.cities ?? []).map((c) => (
                    <tr key={c.cityId} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3 font-semibold">
                        {c.name}
                        <div className="text-[10px] font-normal text-slate-400">
                          {c.state} {c.role === 'comparison' ? '· Reference' : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {c.census2011Population.toLocaleString()}
                        <div className="text-[10px] text-slate-500">Census 2011</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-cyan-200">
                        {c.estimated2025Population.toLocaleString()}
                        <div className="text-[10px] text-slate-500">UN WUP Projection</div>
                      </td>
                      <td className="px-4 py-3 font-mono">{c.areaSqKm}</td>
                      <td className="px-4 py-3 font-mono">{c.populationDensityPerSqKm.toLocaleString()}</td>
                      <td className="px-4 py-3 font-mono">
                        {c.currentPm25} µg/m³ · AQI {c.currentAqi}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-amber-300">{c.exposureIndex}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
