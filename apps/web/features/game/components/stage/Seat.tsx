import type { PlayerView, PublicPlayer } from '@secret-hitler/core';
import { Avatar, Badge } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { BALLOT_LABEL } from '../../utils/primary';
import { lastVotes } from '../../utils/view';

type Props = {
  player: PublicPlayer;
  game: PlayerView;
  avatar: number;
  away: boolean;
  /** `off`: nobody is picking. `dim`: the viewer is picking, not this seat. */
  pick: 'off' | 'dim' | 'target' | 'selected';
  /** Rings the pick in crimson instead of brass. */
  execution: boolean;
  onPick?: () => void;
};

const TILE =
  'flex min-h-11 w-full flex-col items-center gap-1 rounded-card border-2 p-1 text-center transition-[opacity,scale] duration-150';

/** The ballot in front of the seat, for screen readers: the world layer is `aria-hidden`. */
function voteFact(player: PublicPlayer, game: PlayerView): string | null {
  if (game.phase === 'gameOver') return null;
  if (game.phase === 'voting') return player.hasVoted ? 'voted' : null;
  const vote = lastVotes(game)?.[player.id];
  return vote ? `voted ${BALLOT_LABEL[vote]}` : null;
}

/** Public facts only. Roles appear only at game over, as a visible badge. */
function factsFor(
  player: PublicPlayer,
  game: PlayerView,
  away: boolean,
  termLimited: boolean,
): string[] {
  return [
    player.id === game.presidentId && 'President',
    player.id === game.chancellorId && 'Chancellor',
    voteFact(player, game),
    termLimited && 'term-limited',
    !player.alive && 'executed',
    away && 'away',
  ].filter((fact): fact is string => typeof fact === 'string');
}

function tone(pick: Props['pick'], execution: boolean): string {
  switch (pick) {
    case 'off':
    case 'dim':
      return 'border-transparent';
    case 'target':
      return 'border-dashed border-brass/50 hover:border-brass active:scale-97';
    case 'selected':
      return cn(
        'active:scale-97',
        execution ? 'border-fascist bg-fascist/20' : 'border-brass bg-brass/15',
      );
    default: {
      const unreachable: never = pick;
      return unreachable;
    }
  }
}

/** One seat at the table: medallion, name tag, status badges, and the tap target when picking. */
export function Seat({ player, game, avatar, away, pick, execution, onPick }: Props) {
  const isYou = player.id === game.viewerId;
  const role = game.phase === 'gameOver' ? player.role : null;
  const termLimited = game.phase === 'nominating' && player.alive && player.termLimited;
  const facts = factsFor(player, game, away, termLimited);
  const className = cn(
    TILE,
    tone(pick, execution),
    pick === 'dim' ? 'opacity-40' : !player.alive && 'opacity-60',
  );

  const content = (
    <>
      <span className="relative inline-flex rounded-pill shadow-card">
        <Avatar avatar={avatar} dead={!player.alive} size="fluid" />
        {(away || termLimited) && (
          <span
            aria-hidden
            className="absolute -top-1 left-[calc(100%-0.5rem)] flex flex-col gap-0.5"
          >
            {away && <Badge kind="away" iconOnly className="shadow-card" />}
            {termLimited && <Badge kind="termLimited" iconOnly className="shadow-card" />}
          </span>
        )}
      </span>
      <span
        className={cn(
          'max-w-full truncate rounded-sm px-1.5 py-px text-xs font-semibold @md:text-sm @2xl:text-lg',
          isYou ? 'bg-brass text-ink-950 shadow-card' : 'surface-paper',
        )}
      >
        {player.name}
        {isYou && <span className="sr-only"> (you)</span>}
      </span>
      {role && <Badge kind={role} className="shadow-card" />}
      {facts.length > 0 && <span className="sr-only">, {facts.join(', ')}</span>}
    </>
  );

  if (pick === 'target' || pick === 'selected') {
    return (
      <button
        type="button"
        aria-pressed={pick === 'selected'}
        onClick={() => {
          haptic('tap');
          onPick?.();
        }}
        className={className}
      >
        {content}
      </button>
    );
  }
  return <div className={className}>{content}</div>;
}
