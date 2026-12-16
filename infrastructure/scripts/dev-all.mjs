import { spawn } from 'node:child_process';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '../..');

const processes = [
  { name: 'auth-service', cmd: 'node', args: ['services/auth-service/src/server.js'] },
  { name: 'user-service', cmd: 'node', args: ['services/user-service/src/server.js'] },
  { name: 'catalog-service', cmd: 'node', args: ['services/service-catalog-service/src/server.js'] },
  { name: 'notification-service', cmd: 'node', args: ['services/notification-service/src/server.js'] },
  { name: 'booking-service', cmd: 'node', args: ['services/booking-service/src/server.js'] },
  { name: 'payment-service', cmd: 'node', args: ['services/payment-service/src/server.js'] },
  { name: 'api-gateway', cmd: 'node', args: ['apps/api-gateway/src/server.js'] },
  { name: 'web', cmd: 'npm', args: ['--workspace=@safetrue/web', 'run', 'dev'], shell: true },
  { name: 'admin', cmd: 'npm', args: ['--workspace=@safetrue/admin', 'run', 'dev'], shell: true },
  { name: 'employee', cmd: 'npm', args: ['--workspace=@safetrue/employee', 'run', 'dev'], shell: true },
];

const children = processes.map((proc) => {
  const child = spawn(proc.cmd, proc.args, {
    cwd: rootDir,
    shell: Boolean(proc.shell),
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => {
    process.stdout.write(`[${proc.name}] ${chunk}`);
  });
  child.stderr.on('data', (chunk) => {
    process.stderr.write(`[${proc.name}] ${chunk}`);
  });
  child.on('exit', (code) => {
    console.log(`[${proc.name}] exited with code ${code}`);
  });

  return child;
});

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
