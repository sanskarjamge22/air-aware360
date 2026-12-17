'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { HEALTH_RISK_CATEGORIES, classifyAqiCategory } from '@air-aware/shared';
import type { CityWithReading } from '@/lib/api';

const GLOBE_RADIUS = 2.05;

function latLonToVector3(lat: number, lon: number, radius: number): [number, number, number] {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return [x, y, z];
}

function createProceduralEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep ocean gradient
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, 512);
    oceanGrad.addColorStop(0, '#09152b');
    oceanGrad.addColorStop(0.5, '#071124');
    oceanGrad.addColorStop(1, '#09152b');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle lat/lon graticule
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Simplified continent silhouettes in equirectangular projection
    const drawPoly = (coords: Array<[number, number]>, fill: string, stroke: string) => {
      ctx.beginPath();
      coords.forEach(([lon, lat], i) => {
        const x = ((lon + 180) / 360) * 1024;
        const y = ((90 - lat) / 180) * 512;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    };

    const landFill = '#132742';
    const landStroke = 'rgba(56, 189, 248, 0.35)';

    // Eurasia + India + Middle East simplified silhouette
    drawPoly(
      [
        [-10, 36], [10, 54], [40, 66], [90, 72], [140, 66], [160, 58],
        [135, 38], [120, 22], [105, 10], [98, 16], [90, 22], [80, 8],
        [77, 8], [72, 20], [67, 24], [58, 25], [48, 30], [35, 32],
        [28, 38], [15, 38], [-5, 36]
      ],
      landFill,
      landStroke
    );

    // Highlight India & Maharashtra region clearly
    drawPoly(
      [
        [68, 24], [73, 34], [79, 31], [88, 27], [95, 28], [92, 22],
        [86, 20], [80, 14], [77, 8], [73, 15], [72, 21]
      ],
      '#183658',
      'rgba(34, 211, 238, 0.65)'
    );

    // Africa
    drawPoly(
      [
        [-17, 15], [-5, 35], [15, 32], [32, 31], [43, 12], [50, 10],
        [40, -10], [28, -33], [18, -34], [12, -16], [9, 4], [-8, 5]
      ],
      landFill,
      landStroke
    );

    // Americas
    drawPoly(
      [
        [-165, 65], [-130, 70], [-65, 62], [-55, 48], [-80, 25], [-98, 18],
        [-80, 8], [-50, 2], [-36, -6], [-52, -35], [-68, -54], [-75, -42],
        [-80, 0], [-105, 22], [-125, 45]
      ],
      landFill,
      landStroke
    );

    // Australia
    drawPoly(
      [
        [114, -22], [130, -12], [148, -18], [153, -28], [145, -38],
        [128, -33], [115, -34]
      ],
      landFill,
      landStroke
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function AtmosphericParticles({ count, reducedMotion }: { count: number; reducedMotion: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = GLOBE_RADIUS + 0.14 + (i % 7) * 0.055;
      const theta = (i * 2.399963) % (Math.PI * 2);
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.cos(phi);
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    if (!reducedMotion && pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.045;
      pointsRef.current.rotation.x += delta * 0.01;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.028}
        color="#38bdf8"
        transparent
        opacity={0.55}
        sizeAttenuation
      />
    </points>
  );
}

function CityMarker({
  item,
  selected,
  onSelect
}: {
  item: CityWithReading;
  selected: boolean;
  onSelect: (cityId: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const aqi = item.reading?.aqi ?? 80;
  const cat = HEALTH_RISK_CATEGORIES[classifyAqiCategory(aqi)];
  const pos = useMemo(
    () => latLonToVector3(item.city.latitude, item.city.longitude, GLOBE_RADIUS + 0.02),
    [item.city.latitude, item.city.longitude]
  );

  // Orient pillar outward from Earth center
  const quaternion = useMemo(() => {
    const normal = new THREE.Vector3(...pos).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
  }, [pos]);

  const height = 0.09 + Math.min(0.28, (aqi / 350) * 0.25);

  return (
    <group position={pos} quaternion={quaternion}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect(item.city.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
        position={[0, height / 2, 0]}
      >
        <cylinderGeometry args={[selected ? 0.028 : 0.018, 0.012, height, 10]} />
        <meshStandardMaterial
          color={cat.colorHex}
          emissive={cat.colorHex}
          emissiveIntensity={selected || hovered ? 1.4 : 0.7}
        />
      </mesh>

      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.026, selected ? 0.056 : 0.04, 16]} />
        <meshBasicMaterial
          color={item.city.role === 'maharashtra' ? '#22d3ee' : '#94a3b8'}
          side={THREE.DoubleSide}
          transparent
          opacity={selected ? 0.95 : 0.65}
        />
      </mesh>

      {(hovered || selected) && (
        <Html distanceFactor={3.2} position={[0, height + 0.08, 0]} center>
          <div className="pointer-events-none whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950/95 px-2.5 py-1 text-xs text-slate-100 shadow-xl">
            <div className="font-semibold">
              {item.city.name}{' '}
              <span className="text-[10px] text-slate-400">
                {item.city.role === 'comparison' ? '(Ref)' : '(MH)'}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: cat.colorHex }}
              />
              <span className="font-mono font-bold">AQI {aqi}</span>
              <span className="text-slate-300">· {cat.label}</span>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function EarthScene({
  items,
  selectedCityId,
  onSelectCity,
  reducedMotion,
  isLowPerf
}: {
  items: CityWithReading[];
  selectedCityId: string;
  onSelectCity: (id: string) => void;
  reducedMotion: boolean;
  isLowPerf: boolean;
}) {
  const globeRef = useRef<THREE.Group>(null);
  const earthTexture = useMemo(() => createProceduralEarthTexture(), []);

  // Rotate globe smoothly toward India (lon ~75E, lat ~20N) initially
  useEffect(() => {
    if (globeRef.current) {
      globeRef.current.rotation.y = -3.35;
      globeRef.current.rotation.x = 0.28;
    }
  }, []);

  useFrame((_, delta) => {
    if (!reducedMotion && globeRef.current) {
      globeRef.current.rotation.y += delta * 0.015;
    }
  });

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[6, 4, 6]} intensity={1.4} color="#e0f2fe" />
      <pointLight position={[-6, -3, -5]} intensity={0.45} color="#22d3ee" />

      {!isLowPerf && <Stars radius={45} depth={25} count={900} factor={2.4} fade speed={reducedMotion ? 0 : 0.4} />}

      <group ref={globeRef}>
        <mesh>
          <sphereGeometry args={[GLOBE_RADIUS, isLowPerf ? 36 : 64, isLowPerf ? 24 : 48]} />
          <meshStandardMaterial
            map={earthTexture}
            roughness={0.78}
            metalness={0.14}
          />
        </mesh>

        {/* Subtle atmospheric rim */}
        <mesh>
          <sphereGeometry args={[GLOBE_RADIUS * 1.04, 48, 32]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.09}
            side={THREE.BackSide}
          />
        </mesh>

        {items.map((item) => (
          <CityMarker
            key={item.city.id}
            item={item}
            selected={item.city.id === selectedCityId}
            onSelect={onSelectCity}
          />
        ))}
      </group>

      <AtmosphericParticles count={isLowPerf ? 90 : 260} reducedMotion={reducedMotion} />

      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={3.2}
        maxDistance={6.8}
        rotateSpeed={0.6}
        zoomSpeed={0.65}
      />
    </>
  );
}

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function Fallback2DGlobe({
  items,
  selectedCityId,
  onSelectCity
}: {
  items: CityWithReading[];
  selectedCityId: string;
  onSelectCity: (id: string) => void;
}) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between rounded-2xl border border-slate-700/70 bg-gradient-to-br from-[#081326] via-[#0b182e] to-[#06101e] p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
          2D Atmospheric Spatial Projection (Accessible / Low-Power Mode)
        </span>
      </div>
      <div className="relative my-3 flex-1 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60">
        <svg viewBox="0 0 400 300" className="h-full w-full" role="img" aria-label="India AQI spatial projection">
          <defs>
            <radialGradient id="indiaGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="rgba(34,211,238,0.18)" />
              <stop offset="100%" stopColor="rgba(15,23,42,0)" />
            </radialGradient>
          </defs>
          <rect width="400" height="300" fill="url(#indiaGlow)" />
          {items.map((item) => {
            const x = ((item.city.longitude - 68) / 24) * 340 + 30;
            const y = ((32 - item.city.latitude) / 24) * 260 + 20;
            const aqi = item.reading?.aqi ?? 75;
            const cat = HEALTH_RISK_CATEGORIES[classifyAqiCategory(aqi)];
            const isSelected = item.city.id === selectedCityId;
            return (
              <g
                key={item.city.id}
                transform={`translate(${x}, ${y})`}
                onClick={() => onSelectCity(item.city.id)}
                className="cursor-pointer"
              >
                <circle
                  r={isSelected ? 11 : 7}
                  fill={cat.colorHex}
                  fillOpacity={0.28}
                  stroke={isSelected ? '#22d3ee' : cat.colorHex}
                  strokeWidth={isSelected ? 2 : 1.5}
                />
                <circle r={3.5} fill={cat.colorHex} />
                <text
                  x={10}
                  y={3}
                  fill="#e2e8f0"
                  fontSize="9"
                  fontWeight={isSelected ? '700' : '500'}
                >
                  {item.city.name} ({aqi})
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-xs text-slate-400">
        Select any city beacon to inspect live pollutant breakdown and AI forecasts.
      </p>
    </div>
  );
}

export function Globe3D({
  items,
  selectedCityId,
  onSelectCity,
  reducedMotion
}: {
  items: CityWithReading[];
  selectedCityId: string;
  onSelectCity: (id: string) => void;
  reducedMotion: boolean;
}) {
  const [webglReady, setWebglReady] = useState(true);
  const [force2D, setForce2D] = useState(false);
  const [isLowPerf, setIsLowPerf] = useState(false);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }
    if (typeof window !== 'undefined') {
      const narrow = window.innerWidth < 768;
      const lowCores = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 4) <= 2;
      setIsLowPerf(narrow || lowCores);
    }
  }, []);

  const fallbackView = (
    <Fallback2DGlobe items={items} selectedCityId={selectedCityId} onSelectCity={onSelectCity} />
  );

  return (
    <div className="relative h-[400px] w-full overflow-hidden rounded-2xl border border-slate-700/70 bg-[#050a16] sm:h-[480px]">
      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setForce2D((v) => !v)}
          className="rounded-lg border border-slate-700/80 bg-slate-900/85 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-400/60"
        >
          {force2D || !webglReady ? 'Switch to 3D Globe' : '2D Fallback View'}
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-[11px] text-slate-300">
        Drag to rotate · Scroll to zoom · Click a beacon to inspect city
      </div>

      {!webglReady || force2D ? (
        fallbackView
      ) : (
        <WebGLErrorBoundary fallback={fallbackView}>
          <Canvas
            dpr={isLowPerf ? [1, 1.25] : [1, 2]}
            camera={{ position: [0, 0.25, 5.2], fov: 42 }}
            gl={{ antialias: !isLowPerf, powerPreference: 'high-performance' }}
          >
            <EarthScene
              items={items}
              selectedCityId={selectedCityId}
              onSelectCity={onSelectCity}
              reducedMotion={reducedMotion}
              isLowPerf={isLowPerf}
            />
          </Canvas>
        </WebGLErrorBoundary>
      )}
    </div>
  );
}
