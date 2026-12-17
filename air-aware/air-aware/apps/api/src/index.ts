import { config } from './config.js';
import { createApp } from './app.js';

const { app, pipeline } = createApp();

// Warm environmental data cache asynchronously on boot
pipeline.ensureFreshData(false).catch((err) => {
  console.warn('[Pipeline] Initial warm-up fell back to baseline:', err);
});

const server = app.listen(config.port, () => {
  console.log(`[AIR AWARE API] Listening on http://127.0.0.1:${config.port}`);
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
