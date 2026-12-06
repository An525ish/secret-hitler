import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FADE_OUT_MS,
  RELEASE_MS,
  createMusic,
  type MusicDeps,
} from '../../../../shared/lib/music.ts';

/** A fake browser: a manual clock, a recorded player, and switches for activation and hiding. */
function rig() {
  const log: string[] = [];
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  const gestures: (() => void)[] = [];
  const env = { now: 0, active: true, hidden: false, players: 0 };
  const deps: MusicDeps = {
    canPlay: () => env.active,
    hidden: () => env.hidden,
    onGesture: (retry) => gestures.push(retry),
    createPlayer: () => {
      env.players++;
      return {
        play: async () => void log.push('play'),
        fadeOut: () => log.push('fadeOut'),
        pause: () => log.push('pause'),
      };
    },
    schedule: (fn, ms) => {
      const timer = { at: env.now + ms, fn, live: true };
      timers.push(timer);
      return () => void (timer.live = false);
    },
  };
  const advance = (ms: number) => {
    env.now += ms;
    for (const t of timers) {
      if (t.live && t.at <= env.now) {
        t.live = false;
        t.fn();
      }
    }
  };
  const tap = () => gestures.splice(0).forEach((retry) => retry());
  return { music: createMusic(deps), log, env, advance, tap };
}

test('music: silent until the first tap, then plays; the track loads only then', () => {
  const r = rig();
  r.env.active = false;
  r.music.play();
  assert.deepEqual(r.log, []);
  assert.equal(r.env.players, 0, 'nothing downloaded before a gesture');
  r.env.active = true;
  r.tap();
  assert.deepEqual(r.log, ['play']);
});

test('music: the next screen keeps it going when it asks before the release runs out', () => {
  const r = rig();
  r.music.play();
  r.music.release();
  r.advance(RELEASE_MS - 1);
  r.music.play();
  r.advance(RELEASE_MS * 2);
  assert.deepEqual(r.log, ['play', 'play']);
  assert.equal(r.env.players, 1, 'one track, carried across');
});

test('music: with no music screen after the release, it fades, then pauses', () => {
  const r = rig();
  r.music.play();
  r.music.release();
  r.advance(RELEASE_MS);
  assert.deepEqual(r.log, ['play', 'fadeOut']);
  r.advance(FADE_OUT_MS);
  assert.deepEqual(r.log, ['play', 'fadeOut', 'pause']);
});

test('music: switching sound off fades at once, and back on before the pause cancels it', () => {
  const r = rig();
  r.music.play();
  r.music.stop();
  assert.deepEqual(r.log, ['play', 'fadeOut']);
  r.music.play();
  r.advance(FADE_OUT_MS * 2);
  assert.deepEqual(r.log, ['play', 'fadeOut', 'play'], 'never paused');
});

test('music: a hidden tab pauses, and picks up again only if music is still wanted', () => {
  const r = rig();
  r.music.play();
  r.music.setHidden(true);
  assert.deepEqual(r.log, ['play', 'pause']);
  r.music.setHidden(false);
  assert.deepEqual(r.log, ['play', 'pause', 'play']);
  r.music.stop();
  r.music.setHidden(true);
  r.music.setHidden(false);
  assert.equal(r.log.filter((e) => e === 'play').length, 2, 'no play after stop');
});

test('music: a page opened in a background tab waits until it is shown', () => {
  const r = rig();
  r.env.hidden = true;
  r.music.play();
  assert.equal(r.env.players, 0);
  r.env.hidden = false;
  r.music.setHidden(false);
  assert.deepEqual(r.log, ['play']);
});
