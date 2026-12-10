import { test } from 'node:test';
import assert from 'node:assert/strict';
import { joinUrl, serverUrl } from '../../../../shared/utils/urls.ts';

test('joinUrl: the room route on the same origin, as the QR encodes it', () => {
  assert.equal(joinUrl('https://sh.example', 'ABCD'), 'https://sh.example/r/ABCD');
  assert.equal(joinUrl('http://192.168.1.4:3000', 'WXYZ'), 'http://192.168.1.4:3000/r/WXYZ');
});

const lan = { protocol: 'http:', hostname: '192.168.1.4' };

test('serverUrl: the configured game server wins', () => {
  assert.equal(serverUrl('https://game.sh.example', lan), 'https://game.sh.example');
});

test('serverUrl: unset or blank falls back to this host on port 4000, never the page itself', () => {
  assert.equal(serverUrl(undefined, lan), 'http://192.168.1.4:4000');
  assert.equal(serverUrl('', lan), 'http://192.168.1.4:4000', 'NEXT_PUBLIC_SERVER_URL= (blank)');
  assert.equal(serverUrl('  ', lan), 'http://192.168.1.4:4000');
});
