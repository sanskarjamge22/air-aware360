'use client';

import React, { useEffect, useState } from 'react';
import { Database, ExternalLink, ShieldCheck } from 'lucide-react';
import { apiClient, type SourcesResponse } from '@/lib/api';

const PIPELINE_STEPS = [
  { step: '1. Data Ingestion', desc: 'Open-Meteo CAMS Air Quality & Weather APIs (plus optional WAQI/OpenAQ).' },
  { step: '2. Cleaning & Validation', desc: 'Reject negative pollutants, impossible AQI (>1000), or invalid timestamps.' },
  { step: '3. Storage', desc: 'Indexed SQLite / PostgreSQL time-series tables & data quality logs.' },
  { step: '4. Analysis', desc: 'US EPA AQI, India CPCB NAQI, and WHO 24h guideline alignment.' },
  { step: '5. AI Prediction', desc: 'Time-aware walk-forward GBDT training with zero future leakage.' },
  { step: '6. Citizen Insights', desc: '3D globe, MapLibre clusters, health interpretation, and transparent alerts.' }
];

export default function DataSourcesPage() {
  const [data, setData] = useState<SourcesResponse | null>(null);

  useEffect(() => {
    apiClient.getSources().then(setData).catch(() => setData(null));
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
          <Database className="h-4 w-4" aria-hidden="true" />
          <span>Source Transparency &amp; Data Governance</span>
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">Data &amp; Sources</h1>
        <p className="mt-1 text-sm text-slate-400">
          Every dataset displayed in AIR AWARE carries explicit attribution, update cadence, and automated quality validation.
        </p>
      </div>

      {/* How this data works */}
      <section className="glass-panel rounded-2xl p-6">
        <h2 className="text-xl font-bold text-white">How This Data Works</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {PIPELINE_STEPS.map((s) => (
            <div key={s.step} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
              <div className="text-xs font-bold text-cyan-300">{s.step}</div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sources Directory */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-white">Authoritative Datasets &amp; APIs</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {(data?.sources ?? []).map((src) => (
            <article key={src.id} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-white">{src.name}</h3>
                  <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-cyan-300">
                    {src.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-300">{src.dataType}</p>
                <p className="mt-2 text-xs text-slate-400">{src.notes}</p>
              </div>
              <div className="mt-4 space-y-1 border-t border-slate-800 pt-3 text-[11px] text-slate-400">
                <div><strong>Update Frequency:</strong> {src.updateFrequency}</div>
                <div><strong>License / Terms:</strong> {src.licenseOrTerms}</div>
                <div className="pt-1">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:underline"
                  >
                    Official Documentation <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Data Quality Validation Log */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          <h2 className="text-lg font-bold text-white">Automated Data Quality Audit Log</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Records quarantined or flagged by validation rules (negative concentrations, extreme AQI, or upstream fallback triggers).
        </p>
        <div className="mt-4 space-y-2 text-xs">
          {(data?.qualityLogs ?? []).length === 0 ? (
            <p className="text-slate-400">All recent ingestion records passed validation checks cleanly.</p>
          ) : (
            data!.qualityLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
              >
                <span>
                  <strong className="uppercase text-amber-300">[{log.severity}]</strong>{' '}
                  {log.cityId ?? 'global'} · {log.reason}
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {new Date(log.loggedAt).toLocaleString('en-IN')}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
