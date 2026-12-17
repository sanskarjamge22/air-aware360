import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';
const npxBin = isWin ? 'npx.cmd' : 'npx';

const api = spawn('node', ['apps/api/dist/index.js'], {
  cwd: rootDir,
  env: { ...process.env, PORT: '4000', ENABLE_EXTERNAL_APIS: 'true' },
  stdio: 'inherit'
});

const web = spawn(npxBin, ['next', 'start', '-p', '3000'], {
  cwd: path.join(rootDir, 'apps/web'),
  env: { ...process.env, API_INTERNAL_URL: 'http://127.0.0.1:4000' },
  stdio: 'inherit',
  shell: isWin
});

function shutdown() {
  api.kill('SIGTERM');
  web.kill('SIGTERM');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
