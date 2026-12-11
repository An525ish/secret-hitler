import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { setLogSilent } from '../../../src/utils/logger.ts';
import { safely } from '../../../src/utils/safely.ts';

setLogSilent(true);

describe('safely', () => {
  it('runs the callback', () => {
    let ran = false;
    safely('test', () => (ran = true))();
    assert.equal(ran, true);
  });

  it('swallows a throw so a timer cannot crash the process', () => {
    assert.doesNotThrow(
      safely('test', () => {
        throw new Error('boom');
      }),
    );
  });
});
