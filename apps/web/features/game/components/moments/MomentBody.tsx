import { Skull } from 'lucide-react';
import type { PlayerView } from '@secret-hitler/core';
import { FlipIn, PolicyCard, VoteCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import type { Moment } from '../../utils/moments';
import { WIN_REASON, nameOf } from '../../utils/view';

const TITLE = 'font-display text-4xl leading-none font-black tracking-wide uppercase @3xl:text-7xl';
/** Text that lands after the cards have turned over. */
const AFTER_FLIP = 'transition-opacity duration-300 delay-700 starting:opacity-0';

/** What each beat shows. No headings, so it never competes with the page's own. */
export function MomentBody({ moment, game }: { moment: Moment; game: PlayerView }) {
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
      return (
        <>
          <span className="transition-transform duration-500 ease-spring starting:-translate-y-16">
            <FlipIn size="lg" delayMs={200}>
              <PolicyCard policy={moment.policy} size="lg" />
            </FlipIn>
          </span>
          <span className={cn('flex flex-col items-center gap-2 text-center', AFTER_FLIP)}>
            <span className={TITLE}>{ROLE_META[moment.policy].label} policy enacted</span>
            {moment.chaos && (
              <span className="text-lg text-paper-muted">
                Three failed elections. The top policy goes in.
              </span>
            )}
          </span>
        </>
      );
    case 'execution':
      return (
        <span className="flex flex-col items-center gap-4 text-center transition-[opacity,scale] duration-500 ease-spring starting:scale-150 starting:opacity-0">
          <Skull aria-hidden className="size-24 text-fascist @3xl:size-40" strokeWidth={1.5} />
          <span className={TITLE}>{nameOf(game, moment.targetId)} was executed</span>
        </span>
      );
    case 'win': {
      const { icon: Icon, surface } = ROLE_META[moment.winner];
      return (
        <span
          className={cn(
            'flex w-full max-w-xl flex-col items-center gap-3 rounded-card border-2 px-6 py-10 text-center shadow-card',
            'transition-[opacity,translate] duration-700 ease-spring starting:translate-y-12 starting:opacity-0',
            surface,
          )}
        >
          <Icon aria-hidden className="size-16 @3xl:size-24" strokeWidth={1.75} />
          <span className={TITLE}>{moment.winner === 'liberal' ? 'Liberals' : 'Fascists'} win</span>
          <span className="text-lg">{WIN_REASON[moment.reason]}</span>
        </span>
      );
    }
  }
}
