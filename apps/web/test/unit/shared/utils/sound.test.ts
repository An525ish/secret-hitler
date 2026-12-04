import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canPlaySound, playSound } from '../../../../shared/utils/sound.ts';

const active = { userActivation: { hasBeenActive: true } };
const fresh = { userActivation: { hasBeenActive: false } };

test('canPlaySound: off by default, and never before the first user gesture', () => {
  assert.equal(canPlaySound(false, active), false);
  assert.equal(canPlaySound(true, fresh), false);
  assert.equal(canPlaySound(true, active), true);
  assert.equal(canPlaySound(true, null), false, 'no navigator (server render)');
  assert.equal(canPlaySound(true, {}), true, 'no userActivation API: the browser decides');
});

test('playSound: plays the named file only when allowed, and swallows a rejected play()', async () => {
  const played: string[] = [];
  const audio = (src: string) => ({
    volume: 1,
    play: () => {
      played.push(src);
      return Promise.reject(new Error('NotAllowedError'));
    },
  });
  playSound('win', false, active, audio);
  playSound('win', true, fresh, audio);
  playSound('win', true, active, audio);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(played, ['/sounds/win.wav']);
});
