'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  MapPin,
  Map as MapIcon,
  Compass,
  BrainCircuit,
  Activity,
  ShieldCheck,
  Users,
  Layers,
  Cpu,
  ArrowRight,
  Wind
} from 'lucide-react';
import { useAirAware } from '@/context/AirAwareContext';
import { Globe3D } from '@/components/Globe3D';
import { AqiBadge } from '@/components/AqiBadge';
import { DataTransparencyBar } from '@/components/DataTransparencyBar';
import { HEALTH_RISK_CATEGORIES, classifyAqiCategory } from '@air-aware/shared';

const STORY_STEPS = [
  { step: 'STEP 1', question: 'What is the air like?', answer: 'Live & verified AQI across 9 Maharashtra cities and 6 national comparison hubs.', href: '/live' },
  { step: 'STEP 2', question: 'Where is pollution concentrated?', answer: 'Interactive MapLibre clusters, monitoring stations, and hotspot layers.', href: '/map' },
  { step: 'STEP 3', question: 'What pollutants are responsible?', answer: 'Full breakdown of PM2.5, PM10, NO₂, SO₂, CO, and O₃ against WHO guidelines.', href: '/cities' },
  { step: 'STEP 4', question: 'Who may be affected?', answer: 'Evidence-based health interpretation for children, older adults, and sensitive groups.', href: '/health' },
  { step: 'STEP 5', question: 'What could happen next?', answer: 'Time-aware GBDT AI forecasting for the next 24–72 hours with confidence bands.', href: '/predictions' },
  { step: 'STEP 6', question: 'What can citizens do?', answer: 'Practical precautions, exposure reduction, and clean-air citizen actions.', href: '/awareness' },
  { step: 'STEP 7', question: 'How can communities become more aware?', answer: 'Population exposure analytics and transparent open data sources.', href: '/population' }
];

export default function HomePage() {
  const {
    items,
    dataMode,
    lastRefreshedAt,
    loading,
    error,
    selectedCityId,
    setSelectedCityId,
    selectedCity,
    selectedReading,
    requestUserLocation,
    refreshData,
    reducedMotion
  } = useAirAware();

  const aqi = selectedReading?.aqi ?? 0;
  const catInfo = HEALTH_RISK_CATEGORIES[classifyAqiCategory(aqi)];
  const maharashtraCities = items.filter((i) => i.city.role === 'maharashtra');

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-8 sm:px-6 lg:py-12">
      {/* HERO SECTION */}
      <section aria-labelledby="hero-title" className="grid items-center gap-8 lg:grid-cols-12">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6 lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span>3D Environmental Intelligence Platform</span>
          </div>

          <div className="space-y-3">
            <h1
              id="hero-title"
              className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              AIR AWARE
            </h1>
            <p className="text-xl font-medium text-cyan-200 sm:text-2xl">
              &ldquo;See the Air. Understand the Risk. Protect Your Health.&rdquo;
            </p>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Turning real-time environmental data into clear, actionable health intelligence.
            </p>
          </div>

          {/* Live AQI Indicator Card */}
          <div className="glass-panel rounded-2xl p-5">
            {loading && !selectedReading ? (
              <p className="text-sm text-slate-300">Fetching the latest air-quality data...</p>
            ) : error ? (
              <p className="text-sm text-rose-300">Live data is temporarily unavailable. ({error})</p>
            ) : selectedCity && selectedReading ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-slate-400">
                      Active City Telemetry · {selectedCity.state}
                    </span>
                    <h2 className="text-xl font-bold text-white">{selectedCity.name}</h2>
                  </div>
                  <AqiBadge aqi={selectedReading.aqi} size="lg" />
                </div>

                <div className="grid grid-cols-3 gap-3 border-t border-slate-800 pt-3 text-xs">
                  <div>
                    <span className="text-slate-400">Dominant</span>
                    <div className="font-mono text-sm font-semibold uppercase text-slate-100">
                      {selectedReading.dominantPollutant}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">PM2.5</span>
                    <div className="font-mono text-sm font-semibold text-slate-100">
                      {selectedReading.pollutants.pm25} µg/m³
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Wind / Temp</span>
                    <div className="font-mono text-sm font-semibold text-slate-100">
                      {selectedReading.weather.windSpeedKmh} km/h · {selectedReading.weather.temperatureC}°C
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300">{catInfo.outdoorActivityGuidance}</p>
              </div>
            ) : null}
          </div>

          {/* Primary CTAs */}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={requestUserLocation}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>Use My Location</span>
            </button>
            <Link
              href="/cities"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-semibold text-white hover:border-cyan-400/50"
            >
              <Compass className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <span>Explore Cities</span>
            </Link>
            <Link
              href="/map"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-semibold text-white hover:border-cyan-400/50"
            >
              <MapIcon className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <span>View Live Map</span>
            </Link>
            <Link
              href="/predictions"
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-4 py-2.5 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/25"
            >
              <BrainCircuit className="h-4 w-4" aria-hidden="true" />
              <span>Air Quality Prediction</span>
            </Link>
          </div>
        </motion.div>

        <div className="lg:col-span-6">
          <Globe3D
            items={items}
            selectedCityId={selectedCityId}
            onSelectCity={setSelectedCityId}
            reducedMotion={reducedMotion}
          />
        </div>
      </section>

      <DataTransparencyBar
        sourceName={selectedReading?.sourceName ?? 'Open-Meteo Air Quality & Weather'}
        updatedAt={selectedReading?.timestamp ?? lastRefreshedAt}
        dataMode={dataMode}
        isSimulated={selectedReading?.isSimulated}
        onRefresh={refreshData}
        refreshing={loading}
      />

      {/* MAHARASHTRA LIVE SNAPSHOT STRIP */}
      <section aria-labelledby="mh-snapshot-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="mh-snapshot-heading" className="text-2xl font-bold text-white">
              Maharashtra Air Quality Pulse
            </h2>
            <p className="text-sm text-slate-400">
              Click any city to focus the 3D globe or open full city intelligence.
            </p>
          </div>
          <Link href="/compare" className="text-sm font-semibold text-cyan-300 hover:underline">
            Compare 2–4 Cities →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {maharashtraCities.map(({ city, reading }) => (
            <div
              key={city.id}
              className={`glass-panel rounded-xl p-4 transition-colors ${
                city.id === selectedCityId ? 'border-cyan-400/60' : 'hover:border-slate-600'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCityId(city.id)}
                  className="text-left"
                >
                  <div className="text-base font-bold text-white">{city.name}</div>
                  <div className="text-xs text-slate-400">
                    {city.alternateName ? `${city.alternateName} · ` : ''}
                    Pop. {(city.census2011Population / 1_000_000).toFixed(2)}M (2011 Census)
                  </div>
                </button>
                {reading && <AqiBadge aqi={reading.aqi} size="sm" />}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs text-slate-300">
                <span>
                  PM2.5: <strong>{reading?.pollutants.pm25 ?? '—'}</strong> µg/m³ · PM10:{' '}
                  <strong>{reading?.pollutants.pm10 ?? '—'}</strong>
                </span>
                <Link
                  href={`/cities/${city.id}`}
                  className="font-semibold text-cyan-300 hover:underline"
                >
                  Inspect →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* VISUAL STORYTELLING: 7 STEPS */}
      <section aria-labelledby="story-heading" className="space-y-6">
        <div>
          <h2 id="story-heading" className="text-2xl font-bold text-white">
            From Raw Readings to Citizen Action
          </h2>
          <p className="text-sm text-slate-400">
            Seven steps answering how the air behaves, why it changes, and how to protect your health.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {STORY_STEPS.map((item) => (
            <Link
              key={item.step}
              href={item.href}
              className="glass-panel group flex flex-col justify-between rounded-xl p-4 hover:border-cyan-400/50"
            >
              <div>
                <span className="font-mono text-[11px] font-bold tracking-wider text-cyan-300">
                  {item.step}
                </span>
                <h3 className="mt-1 text-base font-bold text-white group-hover:text-cyan-200">
                  {item.question}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.answer}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-300">
                Explore <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* HACKATHON JUDGE MODE: WHY AIR AWARE */}
      <section
        aria-labelledby="judge-mode-heading"
        className="rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-[#0a162b] via-[#091223] to-[#060c18] p-6 sm:p-8"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-200">
              30-Second Overview · Judge Mode
            </span>
            <h2 id="judge-mode-heading" className="mt-2 text-2xl font-bold text-white">
              Why Air Aware?
            </h2>
          </div>
          <Link
            href="/architecture"
            className="rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-cyan-200 hover:border-cyan-400/60"
          >
            View System Architecture &amp; Tech Stack →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <Activity className="h-5 w-5 text-rose-400" aria-hidden="true" />
            <h3 className="mt-2 font-bold text-white">Problem</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Air pollution affects millions daily, yet raw AQI numbers fail to explain dominant
              pollutants, near-term forecasts, or personal health risks.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <h3 className="mt-2 font-bold text-white">Solution</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Real-time environmental ingestion + explainable ML predictions + evidence-based health
              guidance across Maharashtra and benchmark Indian cities.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <BrainCircuit className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            <h3 className="mt-2 font-bold text-white">Innovation</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Interactive 3D Earth &amp; AIRA guide + MapLibre clustering + walk-forward GBDT
              forecasting with counterfactual &ldquo;Why is AQI changing?&rdquo; attribution.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <Users className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <h3 className="mt-2 font-bold text-white">Impact</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Empowers commuters, parents, schools, and vulnerable populations to plan outdoor
              activities safely with zero medical misinformation.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <Layers className="h-5 w-5 text-indigo-400" aria-hidden="true" />
            <h3 className="mt-2 font-bold text-white">Scalability</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Data-driven city &amp; station schema supports adding new cities, CPCB/WAQI feeds, or
              IoT sensors without rewriting frontend or ML pipelines.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <Cpu className="h-5 w-5 text-sky-400" aria-hidden="true" />
            <h3 className="mt-2 font-bold text-white">Technology</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Next.js, TypeScript, React Three Fiber, MapLibre GL, Recharts, Express API,
              SQLite/PostgreSQL, and walk-forward GBDT prediction engine.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
