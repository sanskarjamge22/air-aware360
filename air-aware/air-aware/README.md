# 🌍 AIR AWARE
### *"See the Air. Understand the Risk. Protect Your Health."*

AIR AWARE is a 3D real-time air quality, health risk, population exposure, and AI forecasting platform focused on Maharashtra (9 primary cities) alongside 6 national Indian comparison/reference cities.

---

## 1. Problem Statement
Raw AQI numbers rarely tell citizens *what pollutant is driving the risk*, *what is likely to happen next*, *which populations are most exposed*, or *what precautions to take*. AIR AWARE transforms real-time environmental and meteorological streams into clear, accessible, and scientifically honest public health intelligence.

---

## 2. Key Features
- **Interactive 3D Earth & AIRA Guide**: React Three Fiber / Three.js 3D globe with atmospheric particles, spherical city AQI beacons, automatic low-power/mobile degradation, reduced-motion support, and a 2D SVG fallback if WebGL is unavailable.
- **Live AQI Dashboard & Timeline**: US EPA AQI + India CPCB NAQI, all 6 pollutants (`PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO`, `O₃`), weather dispersion context, Past → Present → Prediction timeline, and opt-in browser threshold alerts.
- **Live Interactive Map (MapLibre GL JS)**: Point clustering, city search, AQI & pollutant filters, 6 toggleable layers (`AQI`, `PM2.5`, `PM10`, `Population`, `Health Risk`, `Monitoring Stations`), and a keyboard-accessible directory.
- **15 City Intelligence Pages**: 9 Maharashtra cities (`Mumbai`, `Pune`, `Nashik`, `Nagpur`, `Thane`, `Chhatrapati Sambhajinagar / Aurangabad`, `Kolhapur`, `Solapur`, `Navi Mumbai`) + 6 Comparison Cities (`Bengaluru`, `Delhi`, `Hyderabad`, `Chennai`, `Ahmedabad`, `Kolkata`).
- **Explainable AI Prediction Engine**: Time-aware walk-forward Gradient Boosted Decision Tree (GBDT) regressor evaluated on held-out future hours against a persistence baseline (`MAE`, `RMSE`, `R²`), 90% uncertainty intervals, and counterfactual feature attributions (*"Why is AQI predicted to change?"*).
- **Population Exposure & Data Transparency**: Explicit separation of official Census of India 2011 counts from UN World Urbanization Prospects 2025 projections, plus source attribution and automated data quality quarantine logs.

---

## 3. Architecture
```text
Open-Meteo / CPCB / Census Sources
        ↓
Data Ingestion Pipeline (parallel batched fetch + timeouts)
        ↓
Physical Validation & Quarantine (reject negative PM, AQI > 1000, invalid timestamps)
        ↓
Express REST API (Helmet, CORS, Rate Limiting, Zod, Signed Preferences)
        ↓
Relational DB (SQLite local / PostgreSQL production schema)
        ↓
Walk-Forward GBDT AI Engine (No leakage + Baseline comparison)
        ↓
Next.js Frontend (3D Globe, MapLibre GL, Recharts, AIRA Guide, WCAG 2.2 AA)
```

---

## 4. Tech Stack
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React
- **3D**: Three.js, React Three Fiber, Drei
- **Maps & Charts**: MapLibre GL JS, Recharts
- **Backend**: Node.js, Express 5, TypeScript, Zod, Helmet, `express-rate-limit`
- **Database**: SQLite (`node:sqlite` zero-config local) & PostgreSQL (`db/postgres/schema.sql`)
- **AI/ML**: Pure-TypeScript Gradient Boosted Decision Tree Regressor with walk-forward evaluation
- **Testing**: Node native test runner, Supertest, Playwright + `@axe-core/playwright`

---

## 5. Setup & Running Locally
```bash
# 1. Copy environment template
cp .env.example .env

# 2. Install all workspace dependencies
npm install

# 3. Build shared domain package
npm run build --workspace=@air-aware/shared

# 4. Run API (port 4000) and Web (port 3000) concurrently
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 6. Environment Variables
See `.env.example` for all supported variables:
- `PORT`: API server port (default `4000`)
- `ALLOWED_ORIGINS`: Comma-separated CORS origin allowlist
- `AUTH_SECRET`: HMAC signing key for anonymous alert preference cookies
- `DATABASE_URL`: Optional PostgreSQL connection string (uses local SQLite if omitted)
- `ENABLE_EXTERNAL_APIS`: `true` to ingest live Open-Meteo feeds, `false` to run strictly on verified fallback baselines
- `WAQI_API_TOKEN` / `OPENAQ_API_KEY`: Optional station feed tokens

---

## 7. API Endpoints
- `GET /api/health` — Service & pipeline health status
- `GET /api/aqi` — Current AQI across all cities (`?city=mumbai`, `?role=maharashtra`, or `?lat=...&lon=...`)
- `GET /api/cities` & `GET /api/cities/:id` — City metadata, stations, and health assessment
- `GET /api/pollutants` — Pollutant readings and monitoring station coordinates
- `GET /api/history?cityId=pune&range=24h|7d|30d|1y` — Historical time-series
- `GET /api/predictions?cityId=mumbai&horizon=24h|72h` — GBDT forecast, evaluation metrics, and drivers
- `GET /api/population` — Census 2011 & 2025 projections with exposure index
- `GET /api/health-risk` — Health risk categories & assessment
- `GET /api/sources` — Data sources & data-quality validation logs
- `GET/POST /api/preferences/alerts` — Signed anonymous alert threshold preferences

---

## 8. Testing
```bash
# Unit tests (AQI math, health risk, validation, Haversine)
npm run test:unit

# Backend API + ML + security integration tests
npm run test:integration

# End-to-end & accessibility tests (Playwright + axe-core)
npm run test:e2e
```

---

## 9. Deployment
- **Frontend**: Deploy `apps/web` to **Vercel** using root `vercel.json` (`NEXT_PUBLIC_API_URL` or `API_INTERNAL_URL` pointing to deployed backend).
- **Backend & PostgreSQL**: Deploy `apps/api` and PostgreSQL to **Render** using `render.yaml` and `db/postgres/schema.sql`.

---

## 10. Limitations & Disclaimers
- Live satellite/reanalysis feeds (Open-Meteo CAMS) can differ slightly from hyper-local roadside CPCB sensors; station coordinates are displayed alongside regional telemetry.
- When live external APIs are unavailable, AIR AWARE displays a clearly labeled **Fallback Baseline Dataset** (`isSimulated: true`) and never presents simulated values as live data.
- **Health Disclaimer**: Health interpretations are for public awareness and do not replace professional medical advice.
- **AI Disclaimer**: Predictions are statistical estimates based on available environmental data and should not be treated as guaranteed forecasts.
