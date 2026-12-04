import { AVATAR_COUNT } from '@secret-hitler/core';

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function firstGrapheme(word: string): string {
  return segmenter.segment(word)[Symbol.iterator]().next().value?.segment ?? '';
}

/** Up to two initials, grapheme-safe so emoji and accented names never split mid-character. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked
    .map((w) => firstGrapheme(w ?? ''))
    .join('')
    .toLocaleUpperCase();
}

/** Spreads the avatar slots evenly around the hue wheel. */
export function avatarHue(avatar: number): number {
  const slot = ((Math.trunc(avatar) % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT;
  return Math.round((slot * 360) / AVATAR_COUNT);
}
