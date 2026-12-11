import assert from 'node:assert/strict';
import type { IncomingMessage } from 'node:http';
import { describe, it } from 'node:test';
import { clientIp, originAllowed } from '../../../src/socket/client.ts';

function request(forwardedFor?: string): IncomingMessage {
  return {
    socket: { remoteAddress: '10.0.0.1' },
    headers: forwardedFor === undefined ? {} : { 'x-forwarded-for': forwardedFor },
  } as unknown as IncomingMessage;
}

describe('originAllowed', () => {
  const allowed = ['https://play.app'];

  it('accepts listed origins and non-browser clients without an Origin', () => {
    assert.equal(originAllowed('https://play.app', allowed), true);
    assert.equal(originAllowed(undefined, allowed), true);
  });

  it('refuses any other origin', () => {
    assert.equal(originAllowed('https://evil.example', allowed), false);
    assert.equal(originAllowed('https://play.app.evil.example', allowed), false);
  });
});

describe('clientIp', () => {
  it('ignores x-forwarded-for unless a proxy is trusted', () => {
    assert.equal(clientIp(request('1.2.3.4'), 0), '10.0.0.1');
  });

  it('takes the entry the trusted proxy added, not ones the client sent', () => {
    assert.equal(clientIp(request('6.6.6.6, 1.2.3.4'), 1), '1.2.3.4');
    assert.equal(clientIp(request('6.6.6.6, 1.2.3.4, 172.16.0.9'), 2), '1.2.3.4');
  });

  it('falls back to the socket address when the header is short or missing', () => {
    assert.equal(clientIp(request(), 1), '10.0.0.1');
    assert.equal(clientIp(request('1.2.3.4'), 2), '10.0.0.1');
  });
});
