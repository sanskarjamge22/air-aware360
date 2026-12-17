'use client';

import { RefreshCw, Radio, Database } from 'lucide-react';
import type { DataMode } from '@air-aware/shared';

interface DataTransparencyBarProps {
  sourceName: string;
  updatedAt?: string | null;
  dataMode: DataMode;
  isSimulated?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function DataTransparencyBar({
  sourceName,
  updatedAt,
  dataMode,
  isSimulated,
  onRefresh,
  refreshing
}: DataTransparencyBarProps) {
  const isFallback = dataMode === 'fallback_reference' || isSimulated;
  const formattedTime = updatedAt
    ? new Date(updatedAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : 'Pending';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
        isFallback
          ? 'border-amber-400/35 bg-amber-950/30 text-amber-100'
          : 'border-emerald-400/25 bg-emerald-950/20 text-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          {isFallback ? (
            <>
              <Database className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>Fallback Baseline Dataset (Live API Offline)</span>
            </>
          ) : (
            <>
              <Radio className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>{dataMode === 'live' ? 'Live Verified Feed' : 'Cached Live Feed'}</span>
            </>
          )}
        </span>
        <span className="text-slate-400">|</span>
        <span>
          <strong className="text-slate-100">Source:</strong> {sourceName}
        </span>
        <span className="text-slate-400">|</span>
        <span>
          <strong className="text-slate-100">Updated:</strong> {formattedTime}
        </span>
      </div>

      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/60 bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-slate-100 hover:border-cyan-400/60 hover:text-cyan-200 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{refreshing ? 'Refreshing...' : 'Refresh Feed'}</span>
        </button>
      )}
    </div>
  );
}
