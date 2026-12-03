import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  process.loadEnvFile(path.join(root, '.env'));
} catch {
  // No local environment file; rely on environment variables.
}

const children = [];
let shuttingDown = false;

function startService(name, args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' });
  children.push(child);
  child.on('error', (error) => {
    console.error(`${name} failed to start:`, error);
    shutdown(1);
  });

  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      console.error(`${name} exited (${signal || `code ${code}`}).`);
      shutdown(code ?? 1);
    }
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  process.exitCode = exitCode;
  children.forEach((child) => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  });
}

async function isBackendAvailable() {
  try {
    const port = process.env.PORT || getConfiguredApiPort() || 5000;
    const response = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: AbortSignal.timeout(1000),
    });
    if (!response.ok) return false;
    const health = await response.json();
    return health.service === 'pethub-backend';
  } catch {
    return false;
  }
}

function getConfiguredApiPort() {
  try {
    const apiUrl = new URL(process.env.VITE_API_URL);
    if (['localhost', '127.0.0.1'].includes(apiUrl.hostname) && apiUrl.port) {
      return Number(apiUrl.port);
    }
  } catch {
    // Use the default backend port when no local API URL is configured.
  }
  return null;
}

process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());

if (!(await isBackendAvailable())) {
  startService('PetHub backend', [path.join(root, 'PetHub Backend', 'server.js')]);
} else {
  console.log('PetHub backend is already running on port 5000.');
}

startService('Vite frontend', [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')]);
