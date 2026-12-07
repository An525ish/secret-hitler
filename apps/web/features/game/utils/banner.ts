import type { PlayerView } from '@secret-hitler/core';
import { headline, turnActions } from './view.ts';

/** `turn` is loud (your move, or the result at game over); `wait` is quiet. */
export type BannerTone = 'turn' | 'wait';

/** A run of the banner's text; `name` runs are a player's name, lit while you wait. */
export type BannerPart = { text: string; name: boolean };

export type Banner = { text: string; tone: BannerTone; parts: BannerPart[] };

const WORD = /[\p{L}\p{N}]/u;

const isWordAt = (text: string, i: number) => WORD.test(text.charAt(i));

/**
 * Splits `text` into runs, marking each whole-word occurrence of a name. Longer names win, so
 * "Ada Lovelace" is one run even when "Ada" also plays.
 */
export function bannerParts(text: string, names: readonly string[]): BannerPart[] {
  const sorted = [...new Set(names)].filter(Boolean).sort((a, b) => b.length - a.length);
  const parts: BannerPart[] = [];
  let plain = '';
  let i = 0;
  while (i < text.length) {
    const name = sorted.find(
      (n) => text.startsWith(n, i) && !isWordAt(text, i - 1) && !isWordAt(text, i + n.length),
    );
    if (name) {
      if (plain) parts.push({ text: plain, name: false });
      parts.push({ text: name, name: true });
      plain = '';
      i += name.length;
    } else {
      plain += text.charAt(i);
      i += 1;
    }
  }
  if (plain) parts.push({ text: plain, name: false });
  return parts;
}

/** The turn banner for this viewer: `headline()` (the same redacted line), its tone and runs. */
export function bannerFor(game: PlayerView): Banner {
  const text = headline(game, game.viewerId);
  const tone: BannerTone =
    game.phase === 'gameOver' || turnActions(game).length > 0 ? 'turn' : 'wait';
  return {
    text,
    tone,
    parts: bannerParts(
      text,
      game.players.map((p) => p.name),
    ),
  };
}
