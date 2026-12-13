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

  it('admin: a blank token means off, a short one refuses to start', () => {
    const token = 'a'.repeat(32);
    assert.equal(loadEnv({ ADMIN_TOKEN: '' }).ADMIN_TOKEN, undefined);
    assert.equal(loadEnv({ ADMIN_TOKEN: token }).ADMIN_TOKEN, token);
    assert.throws(() => loadEnv({ ADMIN_TOKEN: 'short' }));
    assert.equal(loadEnv({ STATS_FILE: '/tmp/stats.json' }).STATS_FILE, '/tmp/stats.json');
    assert.equal(loadEnv({ STATS_FILE: '' }).STATS_FILE, undefined);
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
