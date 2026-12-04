import { test } from 'node:test';
import assert from 'node:assert/strict';
import { joinUrl } from '../../../../shared/utils/urls.ts';

test('joinUrl: the room route on the same origin, as the QR encodes it', () => {
  assert.equal(joinUrl('https://sh.example', 'ABCD'), 'https://sh.example/r/ABCD');
  assert.equal(joinUrl('http://192.168.1.4:3000', 'WXYZ'), 'http://192.168.1.4:3000/r/WXYZ');
});
