import type { PlayerId, PlayerView, PublicPlayer, RoomView } from '@secret-hitler/core';
import { Avatar, Badge, type BadgeKind } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { lastVotes } from '../../utils/view';

/** The table has seats but no `youId`. */
type Seats = Pick<RoomView, 'seats'> & { youId?: PlayerId };

type Props = {
  room: Seats;
  game: PlayerView;
  /** Players the viewer can tap right now. Empty (the default) means the grid is read-only. */
  targets?: readonly PlayerId[];
  selected?: PlayerId | null;
  onSelect?: (id: PlayerId) => void;
  className?: string;
};

/** Public info only. Roles appear here only once the game is over and everyone can see them. */
function badgesFor(p: PublicPlayer, game: PlayerView, room: Seats): BadgeKind[] {
  const badges: BadgeKind[] = [];
  const over = game.phase === 'gameOver';
  if (over && p.role) badges.push(p.role);
  if (!p.alive) badges.push('dead');
  if (p.id === game.presidentId) badges.push('president');
  if (p.id === game.chancellorId) badges.push('chancellor');
  if (game.phase === 'nominating' && p.alive && p.termLimited) badges.push('termLimited');
  if (game.phase === 'voting' && p.hasVoted) badges.push('voted');
  const vote = lastVotes(game)?.[p.id];
  if (vote && !over) badges.push(vote);
  if (!room.seats.find((s) => s.id === p.id)?.connected) badges.push('away');
  return badges;
}

export function PlayerGrid({
  room,
  game,
  targets = [],
  selected = null,
  onSelect,
  className,
}: Props) {
  const picking = targets.length > 0;

  return (
    <ul aria-label="Players" className={cn('grid grid-cols-2 gap-2', className)}>
      {game.players.map((p) => {
        const seat = room.seats.find((s) => s.id === p.id);
        const canPick = targets.includes(p.id);
        const content = (
          <>
            <Avatar name={p.name} avatar={seat?.avatar ?? 0} size="sm" dead={!p.alive} />
            <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
              <span className="max-w-full truncate text-sm font-semibold">
                {p.name}
                {p.id === room.youId && (
                  <span className="font-normal text-paper-muted"> (you)</span>
                )}
              </span>
              <span className="flex max-w-full flex-wrap gap-1">
                {badgesFor(p, game, room).map((b) => (
                  <Badge key={b} kind={b} />
                ))}
              </span>
            </span>
          </>
        );
        const tile =
          'flex min-h-14 w-full items-center gap-2 rounded-card border p-2 text-left transition-[opacity,border-color,transform] duration-150';

        return (
          <li key={p.id}>
            {canPick ? (
              <button
                type="button"
                aria-pressed={selected === p.id}
                onClick={() => onSelect?.(p.id)}
                className={cn(
                  tile,
                  'active:scale-97',
                  selected === p.id
                    ? 'border-brass bg-ink-800 ring-2 ring-brass'
                    : 'border-ink-600 bg-ink-900 hover:border-paper-muted',
                )}
              >
                {content}
              </button>
            ) : (
              <div
                className={cn(
                  tile,
                  'border-ink-700 bg-ink-900',
                  picking && 'opacity-40',
                  !p.alive && 'opacity-60',
                )}
              >
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
