import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGate } from '../../../../shared/lib/sessionGate.ts';

test('sessionGate: an open gate lets moves through at once', async () => {
  const gate = createGate();
  gate.set(true);
  assert.equal(await gate.wait(10), true);
});

test('sessionGate: a move sent while reconnecting goes out once the seat is back', async () => {
  const gate = createGate();
  const waiting = gate.wait(1_000);
  gate.set(true);
  assert.equal(await waiting, true);
});

test('sessionGate: gives up after the wait if the seat never comes back', async () => {
  const gate = createGate();
  assert.equal(await gate.wait(5), false);
  gate.set(true);
  assert.equal(await gate.wait(5), true, 'a timed-out waiter is not woken twice');
});
