'use client';

import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { BrainCircuit, ArrowUpRight, ArrowDownRight, Minus, AlertCircle } from 'lucide-react';
import { useAirAware } from '@/context/AirAwareContext';
import { apiClient } from '@/lib/api';
import { AqiBadge } from '@/components/AqiBadge';
import { DataTransparencyBar } from '@/components/DataTransparencyBar';
import type { CityPredictionResponse, PollutionReading } from '@air-aware/shared';

export default function PredictionsPage() {
  const { items, selectedCityId, setSelectedCityId } = useAirAware();
  const [horizon, setHorizon] = useState<'24h' | '72h'>('72h');
  const [prediction, setPrediction] = useState<CityPredictionResponse | null>(null);
  const [recentHistory, setRecentHistory] = useState<PollutionReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      apiClient.getPrediction(selectedCityId, horizon),
      apiClient.getHistory(selectedCityId, '24h')
    ])
      .then(([pred, hist]) => {
        if (!active) return;
        setPrediction(pred);
        setRecentHistory(hist.series);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Not enough historical data is available to generate a reliable prediction.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCityId, horizon]);

  const combinedChartData = [
    ...recentHistory.slice(-10).map((r) => ({
      time: new Date(r.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      actualAqi: r.aqi,
      predictedAqi: null as number | null,
      band: null as [number, number] | null
    })),
    ...(prediction?.predictions ?? []).map((p) => ({
      time: `+${p.horizonHours}h`,
      actualAqi: null as number | null,
      predictedAqi: p.predictedAqi,
      band: [p.lowerBoundAqi, p.upperBoundAqi] as [number, number]
    }))
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-300">
            <BrainCircuit className="h-4 w-4" aria-hidden="true" />
            <span>Explainable Time-Series ML Engine</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            AI Air Quality Prediction
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Walk-forward Gradient Boosted forecasting with confidence intervals, baseline validation, and factor attribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select city for prediction"
            value={selectedCityId}
            onChange={(e) => setSelectedCityId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white"
          >
            {items.map(({ city }) => (
              <option key={city.id} value={city.id}>
                {city.name} ({city.state})
              </option>
            ))}
          </select>

          <div className="flex rounded-xl border border-slate-700 bg-slate-900 p-1">
            {(['24h', '72h'] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizon(h)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  horizon === h ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Next {h}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-300">
          Training walk-forward prediction model on latest city telemetry...
        </div>
      ) : error || !prediction ? (
        <div className="glass-panel rounded-2xl border-rose-500/40 p-8 text-center text-sm text-rose-200">
          {error ?? 'Not enough historical data is available to generate a reliable prediction.'}
        </div>
      ) : (
        <>
          <DataTransparencyBar
            sourceName={`${prediction.evaluation.modelName}`}
            updatedAt={prediction.generatedAt}
            dataMode={prediction.dataMode}
            isSimulated={prediction.isSimulated}
          />

          {/* Prediction Chart */}
          <section className="glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Actual vs Predicted AQI ({prediction.cityName})
                </h2>
                <p className="text-xs text-slate-400">
                  Shaded range shows empirical uncertainty bounds (10th–90th validation residual spread)
                </p>
              </div>
              <AqiBadge aqi={prediction.currentAqi} size="md" />
            </div>

            <div className="mt-5 h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={combinedChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#091122', borderColor: '#334155', fontSize: 12 }} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="band"
                    name="Uncertainty Range"
                    fill="#6366f1"
                    stroke="none"
                    fillOpacity={0.2}
                  />
                  <Line
                    type="monotone"
                    dataKey="actualAqi"
                    name="Observed AQI"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="predictedAqi"
                    name="Predicted AQI"
                    stroke="#818cf8"
                    strokeDasharray="6 4"
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* AI Explanation: Why is AQI predicted to change? */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="glass-panel rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white">Why is AQI predicted to change?</h2>
              <p className="mt-2 rounded-xl border border-indigo-400/30 bg-indigo-950/30 p-3.5 text-sm leading-relaxed text-indigo-100">
                {prediction.explanationSummary}
              </p>

              <div className="mt-4 space-y-2.5">
                {prediction.drivers.map((d) => (
                  <div
                    key={d.feature}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                        {d.direction === 'up' ? (
                          <ArrowUpRight className="h-4 w-4 text-rose-400" aria-hidden="true" />
                        ) : d.direction === 'down' ? (
                          <ArrowDownRight className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Minus className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        )}
                        <span>{d.label}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{d.explanation}</p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-slate-200">
                      {d.impactAqi > 0 ? `+${d.impactAqi}` : d.impactAqi} AQI
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Evaluation Metrics & Validation Strategy */}
            <section className="glass-panel rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white">Model Evaluation &amp; Validation</h2>
              <p className="mt-1 text-xs text-slate-400">{prediction.evaluation.validationStrategy}</p>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[11px] text-slate-400">Model MAE</div>
                  <div className="font-mono text-xl font-bold text-cyan-300">
                    {prediction.evaluation.mae}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[11px] text-slate-400">Model RMSE</div>
                  <div className="font-mono text-xl font-bold text-cyan-300">
                    {prediction.evaluation.rmse}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[11px] text-slate-400">Validation R²</div>
                  <div className="font-mono text-xl font-bold text-emerald-300">
                    {prediction.evaluation.r2}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[11px] text-slate-400">Baseline MAE</div>
                  <div className="font-mono text-lg font-semibold text-slate-200">
                    {prediction.evaluation.baselineMae}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[11px] text-slate-400">Baseline RMSE</div>
                  <div className="font-mono text-lg font-semibold text-slate-200">
                    {prediction.evaluation.baselineRmse}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[11px] text-slate-400">vs Baseline</div>
                  <div className="font-mono text-lg font-semibold text-indigo-300">
                    {prediction.evaluation.improvementOverBaselinePercent > 0 ? '+' : ''}
                    {prediction.evaluation.improvementOverBaselinePercent}%
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                <div>
                  <strong>Training Window:</strong> {prediction.evaluation.trainingWindowHours} hourly readings ({prediction.evaluation.sampleCount} supervised samples)
                </div>
                <div>
                  <strong>Baseline Reference:</strong> {prediction.evaluation.baselineModelName}
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-950/25 p-3 text-xs text-amber-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <p>{prediction.disclaimer}</p>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
