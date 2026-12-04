#!/usr/bin/env node
// Runs the whole LightSync POC locally from production builds:
// four TCP microservices, the HTTP gateway and the Next.js web app.
// Usage: pnpm build && node scripts/run-all.mjs   (web: http://localhost:3000)
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, TCP_HOST: '127.0.0.1' };

const processes = [
  ['outage', ['services/outage-service/dist/main.js'], { TCP_PORT: '4101' }],
  ['schedule', ['services/schedule-service/dist/main.js'], { TCP_PORT: '4102' }],
  ['planner', ['services/planner-service/dist/main.js'], { TCP_PORT: '4103' }],
  ['research', ['services/research-service/dist/main.js'], { TCP_PORT: '4104' }],
  ['gateway', ['services/gateway/dist/main.js'], { PORT: '4000', HOST: '127.0.0.1' }],
  ['web', ['apps/web/node_modules/next/dist/bin/next', 'start', 'apps/web', '-p', process.env.WEB_PORT ?? '3000'], { GATEWAY_URL: 'http://127.0.0.1:4000' }],
];

const children = processes.map(([name, args, extra]) => {
  const child = spawn(process.execPath, args, { cwd: root, env: { ...env, ...extra }, stdio: ['ignore', 'pipe', 'pipe'] });
  const prefix = `[${name}]`.padEnd(11);
  const forward = (stream, out) =>
    stream.on('data', (chunk) => {
      for (const line of chunk.toString().split(/\r?\n/)) if (line.trim()) out.write(`${prefix} ${line}\n`);
    });
  forward(child.stdout, process.stdout);
  forward(child.stderr, process.stderr);
  child.on('exit', (code) => console.log(`${prefix} exited with code ${code}`));
  return child;
});

const stop = () => {
  for (const child of children) child.kill();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
