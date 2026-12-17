import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const npmBin = isWin ? 'npm.cmd' : 'npm';

function launch(name, args) {
  const child = spawn(npmBin, args, {
    stdio: 'inherit',
    shell: isWin
  });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  return child;
}

const api = launch('API', ['run', 'dev', '--workspace=@air-aware/api']);
const web = launch('WEB', ['run', 'dev', '--workspace=@air-aware/web']);

function shutdown() {
  api.kill('SIGTERM');
  web.kill('SIGTERM');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
