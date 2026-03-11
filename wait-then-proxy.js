/**
 * Waits for Evidence to be running on port 3000, then starts the auth proxy.
 * Run: Terminal 1 = npm run dev. Terminal 2 = npm run dev:auth.
 * You can run Terminal 2 first — it will wait until Evidence is ready.
 */

import net from 'net';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EVIDENCE_PORT = Number(process.env.EVIDENCE_PORT) || 3000;
const CHECK_INTERVAL_MS = 2000;

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const onError = () => {
      socket.destroy();
      resolve(false);
    };
    socket.setTimeout(500);
    socket.once('error', onError);
    socket.once('timeout', onError);
    socket.connect(port, '127.0.0.1', () => {
      socket.destroy();
      resolve(true);
    });
  });
}

async function waitForEvidence() {
  console.log('');
  console.log('  Waiting for Evidence app on port ' + EVIDENCE_PORT + '...');
  console.log('  (In another terminal run:  npm run dev)');
  console.log('');
  while (true) {
    if (await isPortOpen(EVIDENCE_PORT)) {
      console.log('  Evidence is ready. Starting auth proxy.');
      console.log('');
      break;
    }
    await new Promise((r) => setTimeout(r, CHECK_INTERVAL_MS));
  }
}

async function main() {
  await waitForEvidence();
  const child = spawn(
    process.execPath,
    ['--no-deprecation', path.join(__dirname, 'auth-proxy.js')],
    { stdio: 'inherit', env: { ...process.env, EVIDENCE_PORT: String(EVIDENCE_PORT) } }
  );
  child.on('exit', (code) => process.exit(code ?? 0));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
