#!/usr/bin/env node
// Container entry point for the NestJS services.
// SERVICE is one name ("gateway") or a comma-separated list ("outage-service,schedule-service,planner-service").
// Every service still runs as its own process with its own TCP port; a list only shares one container,
// which keeps the free hosting plan within its service limit. If any process exits, the container exits
// too, so the platform restarts it.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TCP_PORTS = { 'outage-service': 4101, 'schedule-service': 4102, 'planner-service': 4103, 'research-service': 4104 };

const names = (process.env.SERVICE ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

if (names.length === 0) {
  console.error('SERVICE is empty: nothing to run');
  process.exit(1);
}

const children = names.map((name) => {
  const env = { ...process.env };
  if (TCP_PORTS[name] && (names.length > 1 || !env.TCP_PORT)) env.TCP_PORT = String(TCP_PORTS[name]);
  const child = spawn(process.execPath, [path.join(root, 'services', name, 'dist', 'main.js')], { env, stdio: 'inherit' });
  child.on('exit', (code, signal) => {
    console.error(`[run-services] ${name} exited (${signal ?? code}), stopping the container`);
    for (const other of children) if (other !== child) other.kill('SIGTERM');
    process.exit(code ?? 1);
  });
  return child;
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    for (const child of children) child.kill(signal);
  });
}
