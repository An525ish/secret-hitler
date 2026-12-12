import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { adminRequest, errorFor } from '../../../../../features/admin/utils/api.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push(init === undefined ? { url } : { url, init });
    return handler(url, init);
  }) as typeof fetch;
  return calls;
}

test('errorFor: each status says what is wrong', () => {
  assert.equal(errorFor(401), 'badToken');
  assert.equal(errorFor(429), 'rateLimited');
  assert.equal(errorFor(403), 'blocked');
  assert.equal(errorFor(404), 'blocked');
  assert.equal(errorFor(500), 'failed');
});

test('adminRequest: sends the token as a Bearer header and reads the JSON', async () => {
  const calls = stubFetch(() => Response.json({ rooms: [] }));
  const result = await adminRequest('http://srv', 'tok', '/admin/rooms');
  assert.deepEqual(result, { ok: true, data: { rooms: [] } });
  assert.equal(calls[0]?.url, 'http://srv/admin/rooms');
  assert.deepEqual(calls[0]?.init?.headers, { authorization: 'Bearer tok' });
  assert.equal(calls[0]?.init?.cache, 'no-store');
});

test('adminRequest: a 204 is ok with no data', async () => {
  stubFetch(() => new Response(null, { status: 204 }));
  assert.deepEqual(await adminRequest('http://srv', 'tok', '/admin/rooms/ABCD/close', 'POST'), {
    ok: true,
    data: undefined,
  });
});

test('adminRequest: a status error maps through errorFor', async () => {
  stubFetch(() => new Response(null, { status: 401 }));
  assert.deepEqual(await adminRequest('http://srv', 'bad', '/admin/overview'), {
    ok: false,
    error: 'badToken',
  });
});

test('adminRequest: a CORS failure on a live server means admin is off or the site is not allowed', async () => {
  stubFetch((_url, init) => {
    if (init?.mode === 'no-cors') return new Response(null, { status: 200 });
    throw new TypeError('Failed to fetch');
  });
  assert.deepEqual(await adminRequest('http://srv', 'tok', '/admin/overview'), {
    ok: false,
    error: 'blocked',
  });
});

test('adminRequest: no answer at all means the server is down', async () => {
  stubFetch(() => {
    throw new TypeError('Failed to fetch');
  });
  assert.deepEqual(await adminRequest('http://srv', 'tok', '/admin/overview'), {
    ok: false,
    error: 'offline',
  });
});
