import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { io } from 'socket.io-client';

const ENTRY = fileURLToPath(new URL('../../src/index.ts', import.meta.url));

test('the real process exits cleanly on SIGTERM, even with a phone connected', async () => {
  const child = spawn(process.execPath, [ENTRY], {
    env: { ...process.env, PORT: '0', WEB_ORIGIN: 'https://sh.example' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const lines: Record<string, unknown>[] = [];
  let buffer = '';
  const listening = new Promise<number>((resolve, reject) => {
    child.once('exit', () => reject(new Error('exited before listening')));
    child.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      for (let nl = buffer.indexOf('\n'); nl >= 0; nl = buffer.indexOf('\n')) {
        const line = JSON.parse(buffer.slice(0, nl)) as Record<string, unknown>;
        buffer = buffer.slice(nl + 1);
        lines.push(line);
        if (line.msg === 'server listening') resolve(line.port as number);
      }
    });
  });

  const port = await listening;
  const phone = io(`http://localhost:${port}`, { transports: ['websocket'], reconnection: false });
  await new Promise<void>((resolve) => phone.once('connect', resolve));

  const started = Date.now();
  child.kill('SIGTERM');
  const [code] = await once(child, 'exit');
  phone.close();

  assert.equal(code, 0);
  assert.ok(Date.now() - started < 5_000, 'well inside the platform kill window');
  assert.ok(lines.some((l) => l.msg === 'shutting down' && l.signal === 'SIGTERM'));
  assert.ok(!lines.some((l) => 'seatToken' in l || 'token' in l), 'no secrets in any log line');
});
