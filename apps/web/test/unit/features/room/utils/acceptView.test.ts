import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acceptView } from '../../../../../features/room/utils/acceptView.ts';
import { roomView } from '../../../../helpers/views.ts';

test('acceptView: takes the first view', () => {
  const next = roomView({ version: 3 });
  assert.equal(acceptView(null, next, false), next);
});

test('acceptView: keeps the newer view when an older one arrives late', () => {
  const current = roomView({ version: 5 });
  assert.equal(acceptView(current, roomView({ version: 4 }), false), current);
  assert.equal(acceptView(current, roomView({ version: 5 }), false), current);
  const newer = roomView({ version: 6 });
  assert.equal(acceptView(current, newer, false), newer);
});

test('acceptView: after a rejoin, accepts a lower version (server restarted the count)', () => {
  const restarted = roomView({ version: 1 });
  assert.equal(acceptView(roomView({ version: 9 }), restarted, true), restarted);
});

test('acceptView: a different room always replaces the current one', () => {
  const other = roomView({ code: 'WXYZ', version: 1 });
  assert.equal(acceptView(roomView({ version: 9 }), other, false), other);
});
