import { canPlaySound } from '../utils/sound.ts';

/**
 * Music from the official Secret Hitler trailer, credited in the footer and How to play. Its
 * licence is unconfirmed until Goat, Wolf & Cabbage reply; swap the track if they say no.
 */
const SRC = '/music/theme.mp3';
const VOLUME = 0.35;
const FADE_IN_S = 2.5;
export const FADE_OUT_MS = 1200;
/** Long enough for the next music screen to mount: the landing hands over to the lobby. */
export const RELEASE_MS = 1500;

export type MusicPlayer = { play(): Promise<void>; fadeOut(): void; pause(): void };

/** What the music needs from the browser, so tests can drive it without one. */
export type MusicDeps = {
  canPlay: () => boolean;
  hidden: () => boolean;
  /** Calls `retry` once on the next tap or key press. */
  onGesture: (retry: () => void) => void;
  createPlayer: () => MusicPlayer;
  /** Runs `fn` after `ms`; returns a cancel. */
  schedule: (fn: () => void, ms: number) => () => void;
};

const noop = () => {};

export function createMusic(deps: MusicDeps) {
  let player: MusicPlayer | null = null;
  let wanted = false;
  let cancelRelease = noop;
  let cancelPause = noop;

  const start = () => {
    if (!wanted || deps.hidden()) return;
    if (!deps.canPlay()) return deps.onGesture(start);
    cancelPause();
    player ??= deps.createPlayer();
    player.play().catch(() => deps.onGesture(start));
  };

  const stop = () => {
    cancelRelease();
    wanted = false;
    const current = player;
    if (!current) return;
    current.fadeOut();
    cancelPause();
    cancelPause = deps.schedule(() => current.pause(), FADE_OUT_MS);
  };

  return {
    /** A music screen is showing and sound is on. */
    play() {
      cancelRelease();
      wanted = true;
      start();
    },
    /** Sound was switched off: fade now. */
    stop,
    /** The music screen is leaving: fade unless the next one asks for music soon. */
    release() {
      cancelRelease();
      cancelRelease = deps.schedule(stop, RELEASE_MS);
    },
    /** A hidden tab goes quiet at once and picks up again when shown. */
    setHidden(hidden: boolean) {
      if (hidden) player?.pause();
      else start();
    },
  };
}

/** Faded through Web Audio, because iOS ignores `audio.volume`. */
function webAudioPlayer(): MusicPlayer {
  const audio = new Audio(SRC);
  audio.loop = true;
  const ctx = new AudioContext();
  const gain = ctx.createGain();
  gain.gain.value = 0;
  ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
  const ramp = (to: number, seconds: number) => {
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(to, now + seconds);
  };
  return {
    async play() {
      await ctx.resume();
      await audio.play();
      ramp(VOLUME, FADE_IN_S);
    },
    fadeOut: () => ramp(0, FADE_OUT_MS / 1000),
    pause: () => audio.pause(),
  };
}

export const music = createMusic({
  canPlay: () => canPlaySound(true),
  hidden: () => document.hidden,
  onGesture: (retry) => {
    window.addEventListener('pointerdown', retry, { once: true });
    window.addEventListener('keydown', retry, { once: true });
  },
  createPlayer: webAudioPlayer,
  schedule: (fn, ms) => {
    const id = setTimeout(fn, ms);
    return () => clearTimeout(id);
  },
});

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => music.setHidden(document.hidden));
}
