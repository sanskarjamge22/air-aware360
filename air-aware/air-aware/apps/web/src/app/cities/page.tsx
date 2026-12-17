'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowUpRight } from 'lucide-react';
import { useAirAware } from '@/context/AirAwareContext';
import { AqiBadge } from '@/components/AqiBadge';

export default function CitiesDirectoryPage() {
  const { items, loading } = useAirAware();
  const [roleFilter, setRoleFilter] = useState<'all' | 'maharashtra' | 'comparison'>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'aqi_desc' | 'aqi_asc' | 'pop_desc' | 'name'>('aqi_desc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter(({ city }) => {
        if (roleFilter !== 'all' && city.role !== roleFilter) return false;
        if (!q) return true;
        return (
          city.name.toLowerCase().includes(q) ||
          (city.alternateName?.toLowerCase().includes(q) ?? false) ||
          city.state.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'aqi_desc') return (b.reading?.aqi ?? 0) - (a.reading?.aqi ?? 0);
        if (sortBy === 'aqi_asc') return (a.reading?.aqi ?? 0) - (b.reading?.aqi ?? 0);
        if (sortBy === 'pop_desc') return b.city.census2011Population - a.city.census2011Population;
        return a.city.name.localeCompare(b.city.name);
      });
  }, [items, roleFilter, search, sortBy]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Supported Cities Directory</h1>
        <p className="mt-1 text-sm text-slate-400">
          9 primary Maharashtra cities plus 6 major Indian cities clearly marked as Comparison / Reference benchmarks.
        </p>
      </div>

      <div className="glass-panel grid gap-3 rounded-2xl p-4 md:grid-cols-4">
        <label className="md:col-span-2">
          <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-300">
            <Search className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Search city or state
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Pune, Mumbai, Aurangabad, Delhi..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-semibold text-slate-300">Category</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="all">All 15 Cities</option>
            <option value="maharashtra">Maharashtra (9)</option>
            <option value="comparison">Comparison / Reference (6)</option>
          </select>
        </label>

        <label>
          <span className="mb-1 block text-xs font-semibold text-slate-300">Sort By</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="aqi_desc">Highest AQI First</option>
            <option value="aqi_asc">Cleanest AQI First</option>
            <option value="pop_desc">Largest Census Population</option>
            <option value="name">Alphabetical</option>
          </select>
        </label>
      </div>

      {loading && items.length === 0 ? (
        <p className="text-sm text-slate-300">Fetching the latest air-quality data...</p>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-300">
          No cities match your search query.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(({ city, reading }) => (
            <Link
              key={city.id}
              href={`/cities/${city.id}`}
              className="glass-panel group flex flex-col justify-between rounded-2xl p-5 hover:border-cyan-400/60"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        city.role === 'maharashtra'
                          ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
                          : 'bg-slate-800 text-slate-300 border border-slate-700'
                      }`}
                    >
                      {city.role === 'maharashtra' ? 'Maharashtra Primary' : 'Comparison / Reference'}
                    </span>
                    <h2 className="mt-2 text-xl font-bold text-white group-hover:text-cyan-200">
                      {city.name}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {city.alternateName ? `${city.alternateName} · ` : ''}
                      {city.state}
                    </p>
                  </div>
                  {reading && <AqiBadge aqi={reading.aqi} size="sm" />}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  {city.regionDescription}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-800 pt-3 text-xs">
                <div>
                  <span className="text-slate-400">PM2.5</span>
                  <div className="font-mono font-semibold text-slate-100">
                    {reading?.pollutants.pm25 ?? '—'} µg/m³
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Density</span>
                  <div className="font-mono font-semibold text-slate-100">
                    {city.populationDensityPerSqKm.toLocaleString()}/km²
                  </div>
                </div>
                <div className="flex items-end justify-end">
                  <span className="inline-flex items-center gap-1 font-semibold text-cyan-300">
                    Open <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
