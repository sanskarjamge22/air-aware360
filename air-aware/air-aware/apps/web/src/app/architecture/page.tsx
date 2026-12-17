import { ArrowDown, Cpu, Layers } from 'lucide-react';

const ARCH_LAYERS = [
  { name: 'Data Sources', detail: 'Open-Meteo CAMS Air Quality, Open-Meteo Weather, CPCB/MPCB Station Specs, Census 2011, UN WUP' },
  { name: 'Data Ingestion Pipeline', detail: 'Parallel batched HTTP ingestion with AbortController timeouts & unit normalization' },
  { name: 'Validation & Quarantine', detail: 'Zod schemas + physical bounds validator (reject negative PM2.5, AQI > 1000, invalid timestamps)' },
  { name: 'Backend APIs (Express + TypeScript)', detail: 'Helmet security headers, CORS allowlist, rate limiting, HMAC cookie preferences, REST endpoints' },
  { name: 'Relational Database', detail: 'Node built-in SQLite (local zero-config) + PostgreSQL schema (production cloud DB)' },
  { name: 'AI Prediction Engine', detail: 'Time-aware walk-forward Gradient Boosted Decision Tree (GBDT) + Persistence baseline evaluation + counterfactual attribution' },
  { name: 'Frontend Visualization', detail: 'Next.js App Router, React Three Fiber 3D Earth & AIRA guide, MapLibre GL clusters, Recharts analytics' },
  { name: 'Citizen Insights', detail: 'Actionable health guidance, city comparisons, population exposure, and browser alerts' }
];

const TECH_STACK = [
  { layer: 'Frontend Framework', stack: 'Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4' },
  { layer: '3D Experience', stack: 'Three.js, React Three Fiber, Drei, procedural Earth canvas & GLSL atmosphere' },
  { layer: 'Interactive Maps', stack: 'MapLibre GL JS with GeoJSON point clustering & 6 layer modes' },
  { layer: 'Data Visualization', stack: 'Recharts (Line, Area, Bar, Radar, Composed Confidence Band, Scatter)' },
  { layer: 'Motion & Icons', stack: 'Framer Motion (with reduced-motion support), Lucide React' },
  { layer: 'Backend API', stack: 'Node.js, Express 5, TypeScript, Zod, Helmet, express-rate-limit' },
  { layer: 'Database', stack: 'SQLite (built-in node:sqlite) locally + PostgreSQL schema (db/postgres/schema.sql)' },
  { layer: 'AI / ML', stack: 'TypeScript Gradient Boosted Regression Trees (walk-forward validation, MAE/RMSE/R²)' },
  { layer: 'Testing & QA', stack: 'Node native test runner, Supertest API integration tests, Playwright E2E + @axe-core/playwright' },
  { layer: 'Deployment Ready', stack: 'Vercel (Frontend) + Render / Railway (Backend & PostgreSQL)' }
];

export default function ArchitecturePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <Layers className="h-4 w-4" aria-hidden="true" />
          <span>System Engineering Blueprint</span>
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">
          Architecture &amp; Tech Stack
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          End-to-end data flow from environmental ingestion to verified citizen intelligence, listing only technologies actually implemented in this repository.
        </p>
      </div>

      {/* Visual Architecture Pipeline */}
      <section aria-labelledby="arch-flow-heading" className="glass-panel rounded-2xl p-6">
        <h2 id="arch-flow-heading" className="text-xl font-bold text-white">
          End-to-End Platform Architecture
        </h2>
        <div className="mx-auto mt-6 max-w-3xl space-y-2">
          {ARCH_LAYERS.map((layer, idx) => (
            <div key={layer.name}>
              <div className="rounded-xl border border-slate-700/80 bg-slate-950/75 p-4">
                <div className="text-sm font-bold text-cyan-300">{layer.name}</div>
                <p className="mt-1 text-xs text-slate-300">{layer.detail}</p>
              </div>
              {idx < ARCH_LAYERS.length - 1 && (
                <div className="flex justify-center py-1">
                  <ArrowDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Tech Stack */}
      <section aria-labelledby="tech-stack-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          <h2 id="tech-stack-heading" className="text-xl font-bold text-white">
            Verified Technology Stack
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {TECH_STACK.map((item) => (
            <div key={item.layer} className="glass-panel rounded-xl p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                {item.layer}
              </div>
              <div className="mt-1 text-sm text-slate-200">{item.stack}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
