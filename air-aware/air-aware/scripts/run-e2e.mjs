import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';
const npxBin = isWin ? 'npx.cmd' : 'npx';

async function waitForUrl(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const api = spawn('node', ['apps/api/dist/index.js'], {
  cwd: rootDir,
  env: { ...process.env, ENABLE_EXTERNAL_APIS: 'false', PORT: '4000' },
  stdio: 'inherit'
});

const web = spawn(npxBin, ['next', 'start', '-p', '3000'], {
  cwd: path.join(rootDir, 'apps/web'),
  env: { ...process.env, API_INTERNAL_URL: 'http://127.0.0.1:4000' },
  stdio: 'inherit',
  shell: isWin
});

function cleanup() {
  try {
    if (isWin) {
      spawn('taskkill', ['/pid', String(api.pid), '/f', '/t']);
      spawn('taskkill', ['/pid', String(web.pid), '/f', '/t']);
    } else {
      api.kill('SIGTERM');
      web.kill('SIGTERM');
    }
  } catch {
    // ignore
  }
}

try {
  await waitForUrl('http://127.0.0.1:4000/api/health');
  await waitForUrl('http://127.0.0.1:3000/');

  const exitCode = await new Promise((resolve) => {
    const pw = spawn(npxBin, ['playwright', 'test'], {
      cwd: rootDir,
      stdio: 'inherit',
      shell: isWin
    });
    pw.on('exit', (code) => resolve(code ?? 1));
  });

  cleanup();
  process.exit(exitCode);
} catch (err) {
  console.error(err);
  cleanup();
  process.exit(1);
}
