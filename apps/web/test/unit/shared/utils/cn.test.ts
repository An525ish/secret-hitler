import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cn } from '../../../../shared/utils/cn.ts';

test('cn: joins truthy classes and drops falsy ones', () => {
  assert.equal(cn('a', false, null, undefined, '', 'b'), 'a b');
  assert.equal(cn(), '');
});
