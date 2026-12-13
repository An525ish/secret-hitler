import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import { Lamp } from '@/shared/components/art';
import { FlipIn, VoteCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import type { Moment } from '../../utils/moments';
import { WIN_REASON, nameOf } from '../../utils/view';
import { TeamList } from '../replay/TeamList';
import { Register } from './Register';

const TITLE = 'font-display text-4xl leading-none font-black tracking-wide uppercase @3xl:text-7xl';
const HEADLINE =
  'font-display text-[2.75rem] leading-[1.02] font-black tracking-[0.04em] text-balance wrap-anywhere uppercase @3xl:text-7xl';
/** Text that lands after the cards have turned over. */
const AFTER_FLIP = 'transition-opacity duration-300 delay-700 starting:opacity-0';
const RISE =
  'transition-[opacity,translate] duration-700 ease-spring starting:translate-y-8 starting:opacity-0';

type Props = { moment: Moment; game: PlayerView; roster?: readonly LobbySeat[] | undefined };

/** What each beat shows. No headings, so it never competes with the page's own. */
export function MomentBody({ moment, game, roster = [] }: Props) {
  switch (moment.kind) {
    case 'vote': {
      const ballots = Object.entries(moment.votes);
      const ja = ballots.filter(([, v]) => v === 'ja').length;
      return (
        <>
          <span className="grid grid-cols-5 gap-x-2 gap-y-3 @3xl:gap-x-6">
            {ballots.map(([id, vote]) => (
              <span key={id} className="flex w-14 flex-col items-center gap-1 @3xl:w-24">
                <FlipIn size="sm" delayMs={250}>
                  <VoteCard vote={vote} size="sm" />
                </FlipIn>
                <span className="w-full truncate text-center text-xs @3xl:text-base">
                  {nameOf(game, id)}
                </span>
              </span>
            ))}
          </span>
          <span className={cn('flex flex-col items-center gap-2 text-center', AFTER_FLIP)}>
            <span className={TITLE}>{moment.passed ? 'Elected' : 'Vote failed'}</span>
            <span className="text-lg text-paper-muted">
              {ja} Ja, {ballots.length - ja} Nein
            </span>
          </span>
        </>
      );
    }
    case 'enact':
      return <Register moment={moment} game={game} />;
    case 'execution':
      return (
        <span
          className={cn(
            'flex w-full max-w-xl flex-col items-center gap-5 px-6 py-10 text-center deco-frame',
            RISE,
          )}
        >
          <Lamp className="w-28 opacity-35 @3xl:w-40" />
          <span className="h-px w-24 bg-brass/50" />
          <span className={HEADLINE}>{nameOf(game, moment.targetId)} was executed</span>
        </span>
      );
    case 'win': {
      const { icon: Icon, surface } = ROLE_META[moment.winner];
      const who = (id: PlayerId) => ({
        name: nameOf(game, id),
        avatar: roster.find((s) => s.id === id)?.avatar ?? 0,
      });
      return (
        <span
          className={cn(
            'relative isolate flex w-full max-w-xl flex-col items-center gap-4 text-center @3xl:gap-5',
            RISE,
          )}
        >
          <span aria-hidden className="absolute top-24 left-1/2 -z-10 sunburst [--u:0.5rem]" />
          <span
            className={cn(
              'grid size-20 shrink-0 place-items-center rounded-pill border-2 text-paper shadow-card outline-2 outline-offset-4 outline-brass/60 @3xl:size-32',
              surface,
            )}
          >
            <Icon className="size-11 @3xl:size-18" />
          </span>
          <span className={cn(HEADLINE, 'foil')}>
            {moment.winner === 'liberal' ? 'Liberals' : 'Fascists'} win
          </span>
          <span className="text-lg text-paper">{WIN_REASON[moment.reason]}</span>
          <span aria-hidden className="h-px w-24 shrink-0 bg-brass/50" />
          <TeamList
            players={game.players}
            who={who}
            className="w-full grid-cols-2 gap-x-4 rounded-card bg-ink-900 p-4 text-left text-sm text-paper @3xl:gap-x-8 @3xl:p-6 @3xl:text-base"
          />
        </span>
      );
    }
  }
}
