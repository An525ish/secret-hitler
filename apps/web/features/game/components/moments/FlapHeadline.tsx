import type { CSSProperties } from 'react';
import { cn } from '@/shared/utils/cn';

type Props = {
  text: string;
  /** Milliseconds before the first letter starts to turn. */
  startMs: number;
  /** A word inked in the page's `--press` colour instead of black: the policy. */
  accent?: string;
  className?: string;
};

const PASSING = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** However long the line, the last letter lands in about this long. */
const TICK_MS = 1600;
const STEP_MAX_MS = 45;
/** The two passing letters and the landing, as timed in `boards.css`. */
const LAND_MS = 340;

const graphemes = (word: string) =>
  [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word)].map(
    (s) => s.segment,
  );

const stepMs = (letters: number) => Math.min(STEP_MAX_MS, Math.round(TICK_MS / letters));

/** When the last letter of `text` has landed, if the board starts turning at `startMs`. */
export function flapDoneMs(text: string, startMs: number): number {
  const letters = graphemes(text.replaceAll(' ', '')).length;
  return startMs + letters * stepMs(letters) + LAND_MS;
}

/** Each word's letters with their slot on the board, counted left to right across the line. */
function slots(text: string): { word: string; letters: { letter: string; slot: number }[] }[] {
  let next = 0;
  return text.split(' ').map((word) => ({
    word,
    letters: graphemes(word).map((letter) => ({ letter, slot: next++ })),
  }));
}

/** Two letters a flap passes before it settles. Fixed per slot, so a re-render shows the same. */
function passing(letter: string, slot: number): [string, string] {
  const seed = (letter.codePointAt(0) ?? 0) + slot * 7;
  return [PASSING.charAt(seed % 26), PASSING.charAt((seed * 3 + 11) % 26)];
}

/**
 * A line on split-flap type that ticks in left to right: each tile flaps through two letters
 * and lands on its own. Words wrap whole; sized to the widest word, so a long name still fits
 * a phone. Screen readers get the plain line. Reduced motion shows it complete.
 */
export function FlapHeadline({ text, startMs, accent, className }: Props) {
  const words = slots(text);
  const count = words.reduce((n, w) => n + w.letters.length, 0);
  const widest = Math.max(...words.map((w) => w.letters.length));
  const style = {
    '--flap-start': `${startMs}ms`,
    '--flap-step': `${stepMs(count)}ms`,
    '--widest': widest,
  } as CSSProperties;

  return (
    <p className={cn('w-full @container', className)}>
      <span className="sr-only">{text}</span>
      <span
        aria-hidden
        style={style}
        className="flex flex-wrap justify-center gap-x-[0.4em] gap-y-[0.22em] text-[length:min(3rem,8cqi,5dvh,calc(100cqi/(var(--widest)*1.1)))] uppercase"
      >
        {words.map(({ word, letters }, w) => (
          <span key={w} className={cn('flex gap-[0.07em]', word === accent && 'text-(--press)')}>
            {letters.map(({ letter, slot }) => (
              <span
                key={slot}
                style={{ '--i': slot } as CSSProperties}
                className="h-[1.3em] w-[0.98em] press-tile"
              >
                {passing(letter, slot).map((glyph, k) => (
                  <span key={k} style={{ '--k': k } as CSSProperties} className="flap-pass">
                    {glyph}
                  </span>
                ))}
                <span className="flap-land">{letter}</span>
              </span>
            ))}
          </span>
        ))}
      </span>
    </p>
  );
}
