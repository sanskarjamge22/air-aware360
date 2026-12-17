import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const config = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  allowedOrigins: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  authSecret:
    process.env.AUTH_SECRET ?? 'air-aware-dev-only-secret-change-in-production-32ch',
  databaseUrl: process.env.DATABASE_URL ?? '',
  sqlitePath:
    process.env.SQLITE_DB_PATH ??
    path.resolve(__dirname, '../../data/airaware.db'),
  enableExternalApis: (process.env.ENABLE_EXTERNAL_APIS ?? 'true').toLowerCase() !== 'false',
  pipelineTimeoutMs: Number(process.env.PIPELINE_TIMEOUT_MS ?? 6500),
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS ?? 600),
  waqiToken: process.env.WAQI_API_TOKEN ?? '',
  openAqKey: process.env.OPENAQ_API_KEY ?? ''
};
