import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadEnv } from '../../../src/config/env.ts';

describe('loadEnv', () => {
  it('applies defaults', () => {
    assert.deepEqual(loadEnv({}), {
      PORT: 4000,
      WEB_ORIGIN: ['http://localhost:3000'],
      MAX_ROOMS: 2000,
      TRUST_PROXY: 0,
    });
  });

  it('parses comma-separated origins and numeric strings', () => {
    const env = loadEnv({
      PORT: '8080',
      HOST: '127.0.0.1',
      WEB_ORIGIN: 'https://a.app, https://b.app',
      MAX_ROOMS: '5',
      TRUST_PROXY: '1',
    });
    assert.deepEqual(env, {
      PORT: 8080,
      HOST: '127.0.0.1',
      WEB_ORIGIN: ['https://a.app', 'https://b.app'],
      MAX_ROOMS: 5,
      TRUST_PROXY: 1,
    });
  });

  it('fails fast on bad config', () => {
    assert.throws(() => loadEnv({ PORT: 'abc' }));
    assert.throws(() => loadEnv({ PORT: '70000' }));
    assert.throws(() => loadEnv({ WEB_ORIGIN: 'not a url' }));
    assert.throws(() => loadEnv({ WEB_ORIGIN: ' , ' }));
    assert.throws(() => loadEnv({ MAX_ROOMS: '0' }));
    assert.throws(() => loadEnv({ HOST: '' }));
    assert.throws(() => loadEnv({ TRUST_PROXY: '-1' }));
  });
});
