'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Sparkles, X, ShieldAlert, Info } from 'lucide-react';
import { HEALTH_RISK_CATEGORIES, classifyAqiCategory } from '@air-aware/shared';
import { useAirAware } from '@/context/AirAwareContext';

type AiraState = 'idle' | 'pointing' | 'explaining' | 'warning';

function AiraOrbMesh({
  colorHex,
  state,
  reducedMotion
}: {
  colorHex: string;
  state: AiraState;
  reducedMotion: boolean;
}) {
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (coreRef.current) {
      const breath = 1 + Math.sin(t * (state === 'warning' ? 3.2 : 1.6)) * 0.06;
      coreRef.current.scale.setScalar(breath);
      coreRef.current.rotation.y = t * 0.4;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * (state === 'explaining' ? 1.1 : 0.45);
      ringRef.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.6) * 0.12;
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <pointLight position={[2, 2, 3]} intensity={1.4} color={colorHex} />
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[0.72, 2]} />
        <meshStandardMaterial
          color={colorHex}
          emissive={colorHex}
          emissiveIntensity={0.5}
          wireframe={state === 'explaining'}
          roughness={0.25}
          metalness={0.6}
        />
      </mesh>
      <mesh ref={ringRef}>
        <torusGeometry args={[1.05, 0.04, 12, 48]} />
        <meshStandardMaterial color="#38bdf8" emissive="#22d3ee" emissiveIntensity={0.4} />
      </mesh>
    </>
  );
}

export function AiraGuide() {
  const { selectedCity, selectedReading, airaOpen, setAiraOpen, reducedMotion } = useAirAware();
  const [topic, setTopic] = useState<'aqi' | 'pm25' | 'risk' | 'prediction'>('aqi');

  const aqi = selectedReading?.aqi ?? 85;
  const cat = HEALTH_RISK_CATEGORIES[classifyAqiCategory(aqi)];
  const airaState: AiraState = useMemo(() => {
    if (aqi > 150) return 'warning';
    if (topic === 'prediction' || topic === 'pm25') return 'explaining';
    if (topic === 'risk') return 'pointing';
    return 'idle';
  }, [aqi, topic]);

  const explanation = useMemo(() => {
    const cityName = selectedCity?.name ?? 'your selected city';
    if (topic === 'aqi') {
      return `${cityName} currently records AQI ${aqi} (${cat.label}), driven primarily by ${selectedReading?.dominantPollutant.toUpperCase() ?? 'PM2.5'}. ${cat.meaning}`;
    }
    if (topic === 'pm25') {
      const pm25 = selectedReading?.pollutants.pm25 ?? 0;
      const pm10 = selectedReading?.pollutants.pm10 ?? 0;
      return `In ${cityName}, fine PM2.5 is ${pm25} µg/m³ (WHO 24h guideline: 15 µg/m³) and coarse PM10 is ${pm10} µg/m³. PM2.5 particles are smaller than 2.5 microns, allowing deeper airway penetration than coarse road dust.`;
    }
    if (topic === 'risk') {
      return `Guidance for ${cityName}: ${cat.outdoorActivityGuidance} Sensitive groups (${cat.affectedGroups[0]}) should take precautions such as pacing outdoor exertion.`;
    }
    return `AIR AWARE forecasts short-term AQI shifts using a time-aware Gradient Boosted model combining recent AQI trends, wind speed (${selectedReading?.weather.windSpeedKmh ?? 10} km/h), humidity (${selectedReading?.weather.humidityPercent ?? 55}%), and diurnal cycles.`;
  }, [selectedCity, selectedReading, aqi, cat, topic]);

  if (!airaOpen) {
    return (
      <button
        type="button"
        onClick={() => setAiraOpen(true)}
        aria-label="Open AIRA environmental guide"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-cyan-400/50 bg-[#081224]/95 px-4 py-2.5 text-xs font-semibold text-cyan-200 shadow-2xl hover:border-cyan-300 hover:bg-cyan-950/80"
      >
        <Sparkles className="h-4 w-4 text-cyan-400" aria-hidden="true" />
        <span>Ask AIRA · AQI {aqi}</span>
      </button>
    );
  }

  return (
    <aside
      aria-label="AIRA Environmental Guide"
      className="fixed bottom-5 right-5 z-40 w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-700/80 bg-[#070e1d]/95 p-4 text-slate-100 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
            <Canvas camera={{ position: [0, 0, 3.1], fov: 42 }}>
              <AiraOrbMesh colorHex={cat.colorHex} state={airaState} reducedMotion={reducedMotion} />
            </Canvas>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-wide text-cyan-300">AIRA</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                {airaState}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Environmental Awareness Guide · {selectedCity?.name ?? 'India'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAiraOpen(false)}
          aria-label="Close AIRA guide"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {(
          [
            ['aqi', 'Explain AQI'],
            ['pm25', 'PM2.5 vs PM10'],
            ['risk', 'Health Risk'],
            ['prediction', 'AI Forecast']
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTopic(k)}
            className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium ${
              topic === k
                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs leading-relaxed text-slate-200">
        {airaState === 'warning' && (
          <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-orange-300">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Elevated AQI Advisory</span>
          </div>
        )}
        <p>{explanation}</p>
        <p className="mt-2 flex items-center gap-1 text-[10px] text-slate-400">
          <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
          Educational guidance only — not medical diagnosis.
        </p>
      </div>
    </aside>
  );
}
