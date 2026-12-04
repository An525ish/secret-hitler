import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrateIdentity } from '../../../../../features/identity/utils/migrateIdentity.ts';

test('migrateIdentity: wraps a v1 avatar beyond the character list and keeps the rest', () => {
  assert.deepEqual(migrateIdentity({ avatar: 14, name: 'Sam', seats: {} }), {
    avatar: 2,
    name: 'Sam',
    seats: {},
  });
});

test('migrateIdentity: an avatar already in range is unchanged', () => {
  assert.deepEqual(migrateIdentity({ avatar: 5, name: 'Ada' }), { avatar: 5, name: 'Ada' });
});

test('migrateIdentity: a missing or non-numeric avatar becomes 0', () => {
  assert.deepEqual(migrateIdentity({ name: 'Ada' }), { avatar: 0, name: 'Ada' });
  assert.deepEqual(migrateIdentity({ avatar: '7' }), { avatar: 0 });
});

test('migrateIdentity: non-object storage yields only a default avatar', () => {
  assert.deepEqual(migrateIdentity(null), { avatar: 0 });
  assert.deepEqual(migrateIdentity('junk'), { avatar: 0 });
  assert.deepEqual(migrateIdentity(42), { avatar: 0 });
});
