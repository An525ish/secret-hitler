import type { CSSProperties } from 'react';
import type { Policy, PlayerView } from '@secret-hitler/core';
import { InsigniaSvg } from '@/shared/components/art';
import { PolicyCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import type { Moment } from '../../utils/moments';
import { registerFor } from '../../utils/register';
import { RegisterTrack, TRACK_TOTAL } from './RegisterTrack';

type Props = { moment: Extract<Moment, { kind: 'enact' }>; game: PlayerView };

/** One beat at a time, in ms from the panel rising: all landed by about 1.6 s of the 4.5. */
const BEAT = { card: 200, headline: 550, well: 900, next: 1200 };

/** The faction as an accent only: its word in the headline, its emblem, the light behind the card. */
const ACCENT: Record<Policy, { text: string; glow: string }> = {
  liberal: { text: 'text-liberal', glow: '[--glow:var(--color-liberal-deep)]' },
  fascist: { text: 'text-fascist', glow: '[--glow:var(--color-fascist-deep)]' },
};

const OTHER: Record<Policy, Policy> = { liberal: 'fascist', fascist: 'liberal' };

const at = (ms: number) => ({ '--at': `${ms}ms` }) as CSSProperties;

/**
 * The enactment proclaimed from the rostrum: a lacquer panel with the tray's stepped brass crown,
 * the kicker on its plate. The card is set onto the panel in one move, a still capital headline
 * names who passed it, the policy's own track stamps its new well, then one line on a brass
 * medallion says what happens next. Phones stack it; a wide panel sets the card beside the text.
 */
export function Register({ moment, game }: Props) {
  const register = registerFor(game, moment);
  const { kicker, headline, round, veto, next } = register;
  const party = moment.policy;
  const other = OTHER[party];
  const { label, icon: Emblem } = ROLE_META[party];
  const accent = ACCENT[party];
  const win = next?.insignia === 'laurel';
  const cut = headline.lastIndexOf(label);

  return (
    <article
      style={at(0)}
      className={cn(
        'relative flex max-h-full w-full max-w-[58rem] flex-col overflow-hidden record-sheet register-rise @container',
        accent.glow,
      )}
    >
      <p className="shrink-0 tray-title">
        <span>{kicker}</span>
      </p>

      <div className="grid min-h-0 justify-items-center gap-y-[clamp(0.5rem,1.9dvh,1rem)] px-4 pt-[clamp(0.25rem,1.5dvh,1rem)] pb-[clamp(1rem,3dvh,2rem)] @2xl:grid-cols-[auto_minmax(0,1fr)] @2xl:items-center @2xl:gap-x-[clamp(1.5rem,5cqi,3rem)] @2xl:px-[clamp(1.5rem,5cqi,3rem)]">
        <figure aria-hidden className="relative isolate grid place-items-center px-6 py-2">
          {win && (
            <span className="absolute top-1/2 left-1/2 -z-10 sunburst [--u:0.3rem] @2xl:[--u:0.45rem]" />
          )}
          <span data-win={win || undefined} className="register-glow" />
          <span style={at(BEAT.card)} className="register-set">
            <PolicyCard
              policy={party}
              size="fluid"
              className="[--card-w:clamp(4.5rem,18dvh,9rem)] @2xl:[--card-w:clamp(6.5rem,min(30dvh,27cqi),16rem)]"
            />
          </span>
        </figure>

        <div className="flex w-full min-w-0 flex-col items-center gap-[clamp(0.5rem,1.9dvh,1rem)] text-center @2xl:items-start @2xl:text-left">
          <p
            style={at(BEAT.headline)}
            className="font-display text-[length:clamp(1.5rem,min(8.4cqi,5dvh),2.75rem)] leading-[1.02] font-black tracking-[0.04em] text-balance wrap-anywhere uppercase register-rise @2xl:text-[length:clamp(1.75rem,min(6.4cqi,7.4dvh),4rem)]"
          >
            {cut < 0 ? (
              headline
            ) : (
              <>
                {headline.slice(0, cut)}
                <span className={accent.text}>{label}</span>
                {headline.slice(cut + label.length)}
              </>
            )}
          </p>

          <span
            aria-hidden
            className="flex w-full max-w-[16rem] items-center gap-2 text-brass/55 @2xl:max-w-[20rem]"
          >
            <span className="h-px flex-1 bg-current" />
            <Emblem className={cn('size-[clamp(0.875rem,2.6dvh,1.125rem)]', accent.text)} />
            <span className="h-px flex-1 bg-current" />
          </span>

          <div className="flex flex-col items-center gap-[clamp(0.25rem,1dvh,0.5rem)] [--well:clamp(1.5rem,min(12cqi,7dvh),2.75rem)] @2xl:items-start @2xl:[--well:clamp(1.5rem,min(6.5cqi,8dvh),3.75rem)]">
            <RegisterTrack
              party={party}
              count={register[party]}
              powers={game.board.powers}
              vetoNow={veto}
              stampAt={BEAT.well}
            />
            <p className="flex flex-col font-display text-[0.6875rem] leading-snug font-bold tracking-[0.16em] uppercase @2xl:text-xs">
              <span className="text-paper">
                {label} {register[party]} of {TRACK_TOTAL[party]}
                {veto && <span className="text-fascist"> · Veto unlocked</span>}
              </span>
              <span className="text-paper-muted">
                {ROLE_META[other].label} {register[other]} of {TRACK_TOTAL[other]} · Round {round}
              </span>
            </p>
          </div>

          {next && (
            <p
              style={at(BEAT.next)}
              className="flex max-w-full items-center gap-[clamp(0.5rem,2cqi,0.875rem)] register-rise"
            >
              <InsigniaSvg
                name={next.insignia}
                className={cn(
                  'aspect-square shrink-0',
                  win ? 'w-[clamp(2.5rem,8dvh,4.25rem)]' : 'w-[clamp(2rem,6dvh,3.25rem)]',
                  next.skipped && 'opacity-40',
                )}
              />
              <span
                className={cn(
                  'min-w-0 text-balance',
                  win
                    ? 'font-display text-[length:clamp(1.75rem,min(9cqi,5.6dvh),3rem)] leading-none font-black tracking-[0.05em] uppercase foil'
                    : 'font-sans text-[length:clamp(1rem,min(4.6cqi,2.8dvh),1.5rem)] leading-snug font-semibold',
                  next.skipped && 'text-paper-muted',
                )}
              >
                {next.line}
              </span>
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
