import type { CSSProperties } from 'react';
import { Gavel, Landmark } from 'lucide-react';
import type { BoardView, PlayerId, PlayerView, PublicPlayer, RoomView } from '@secret-hitler/core';
import { Avatar, Badge, type BadgeKind } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { lastVotes } from '../../utils/view';

/** The table has seats but no `youId`. */
type Seats = Pick<RoomView, 'seats'> & { youId?: PlayerId };

type Props = {
  room: Seats;
  game: PlayerView;
  /** Players the viewer can tap right now. Empty (the default) means the table is read-only. */
  targets?: readonly PlayerId[];
  selected?: PlayerId | null;
  onSelect?: (id: PlayerId) => void;
  className?: string;
};

/** Radii in % of the table (`cqw` / `cqh`) for the lamp; placards set theirs in classes (they shrink inward on big tables). */
const LAMP_R = { '--rx': '40', '--ry': '37' };
const CENTER_R = { '--rx': '0', '--ry': '0' };
const ROLES = new Set<BadgeKind>(['liberal', 'fascist', 'hitler']);

/** Public info only. Roles appear here only once the game is over and everyone can see them. */
function badgesFor(p: PublicPlayer, game: PlayerView, room: Seats): BadgeKind[] {
  const badges: BadgeKind[] = [];
  const over = game.phase === 'gameOver';
  if (over && p.role) badges.push(p.role);
  if (!p.alive) badges.push('dead');
  if (game.phase === 'nominating' && p.alive && p.termLimited) badges.push('termLimited');
  if (game.phase === 'voting' && p.hasVoted) badges.push('voted');
  const vote = lastVotes(game)?.[p.id];
  if (vote && !over) badges.push(vote);
  if (!room.seats.find((s) => s.id === p.id)?.connected) badges.push('away');
  return badges;
}

/** Who the table is waiting on, for the lamp. Mirrors `headline`; voting lights the whole table. */
function spotlightId(game: PlayerView): PlayerId | null {
  switch (game.phase) {
    case 'nominating':
    case 'legislativePresident':
    case 'vetoPending':
    case 'executive':
      return game.presidentId;
    case 'legislativeChancellor':
      return game.chancellorId;
    default:
      return null;
  }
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
  const n = game.players.length;
  const youIndex = Math.max(0, game.players.findIndex((p) => p.id === room.youId));
  /** You sit at the bottom (90deg), everyone else clockwise in seat order. */
  const at = (id: PlayerId | null, radii?: Record<string, string>) =>
    ({
      '--a': `${90 + ((game.players.findIndex((p) => p.id === id) - youIndex) * 360) / n}deg`,
      ...radii,
    }) as CSSProperties;
  const spotlight = spotlightId(game);

  return (
    <div className={cn('relative min-h-52 [container-type:size]', className)}>
      <div aria-hidden className="floor-pool absolute inset-x-[2%] inset-y-[4%]" />
      <div aria-hidden className="table-wood absolute inset-x-[15%] inset-y-[17%] rounded-[50%]">
        <div className="table-felt absolute inset-[3.5%] rounded-[50%]">
          <div className="absolute inset-[7%] rounded-[50%] border border-dashed border-brass/25" />
        </div>
      </div>
      <div
        aria-hidden
        className="lamp on-table pointer-events-none size-[75cqmin]"
        style={at(spotlight, spotlight ? LAMP_R : CENTER_R)}
      />
      <Piles board={game.board} />

      <ul aria-label="Players" className="absolute inset-0">
        {game.players.map((p) => {
          const seat = room.seats.find((s) => s.id === p.id);
          const canPick = targets.includes(p.id);
          const isYou = p.id === room.youId;
          const badges = badgesFor(p, game, room);
          const role = badges.find((b) => ROLES.has(b));
          const content = (
            <>
              <span
                className={cn(
                  'relative rounded-pill bg-ink-950 p-[3px] shadow-card ring-1 ring-ink-600 transition-shadow duration-500',
                  p.id === spotlight && 'glow-brass ring-0',
                )}
              >
                <Avatar
                  name={p.name}
                  avatar={seat?.avatar ?? 0}
                  dead={!p.alive}
                  size="fluid"
                />
                <span className="absolute -top-1 left-[calc(100%-0.5rem)] flex flex-col gap-0.5">
                  {badges
                    .filter((b) => b !== role)
                    .map((b) => (
                      <Badge key={b} kind={b} iconOnly className="shadow-card" />
                    ))}
                </span>
              </span>
              <span
                className={cn(
                  'max-w-full truncate rounded-sm px-1.5 py-px text-xs font-semibold @md:text-sm @2xl:text-lg',
                  isYou ? 'bg-brass text-ink-950 shadow-card' : 'surface-paper',
                )}
              >
                {p.name}
                {isYou && <span className="sr-only"> (you)</span>}
              </span>
              {p.id === game.presidentId && <span className="sr-only">President</span>}
              {p.id === game.chancellorId && <span className="sr-only">Chancellor</span>}
              {role && <Badge kind={role} className="shadow-card" />}
            </>
          );
          const tile =
            'flex w-full flex-col items-center gap-1 rounded-card border-2 p-1 text-center transition-[opacity,scale,border-color] duration-150';

          return (
            <li key={p.id} style={at(p.id)} className="seat-at z-10 w-[clamp(3.75rem,20cqw,10rem)]">
              {canPick ? (
                <button
                  type="button"
                  aria-pressed={selected === p.id}
                  onClick={() => onSelect?.(p.id)}
                  className={cn(
                    tile,
                    'active:scale-97',
                    selected === p.id
                      ? 'border-brass bg-brass/15'
                      : 'border-dashed border-brass/50 hover:border-brass',
                  )}
                >
                  {content}
                </button>
              ) : (
                <div
                  className={cn(
                    tile,
                    'border-transparent',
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

      {game.presidentId && <Placard office="president" style={at(game.presidentId)} />}
      {game.chancellorId && (
        <Placard office="chancellor" style={at(game.chancellorId)} />
      )}
    </div>
  );
}

/** The physical placards: they slide to the next seat when the office passes. */
function Placard({ office, style }: { office: 'president' | 'chancellor'; style: CSSProperties }) {
  const Icon = office === 'president' ? Landmark : Gavel;
  return (
    <span
      aria-hidden
      style={style}
      className={cn(
        'on-table z-20 [--rx:30] [--ry:24] @xl:[--rx:24] @xl:[--ry:19] flex items-center gap-1 rounded-sm px-2 py-1 font-display text-xs font-bold tracking-widest uppercase starting:scale-150 starting:opacity-0',
        office === 'president' ? 'bg-brass text-ink-950 shadow-card' : 'surface-paper',
      )}
    >
      <Icon className="size-3.5" strokeWidth={2.5} />
      {office}
    </span>
  );
}

function Piles({ board }: { board: BoardView }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-[4cqw]">
      <Pile label="Deck" count={board.drawCount} />
      <Pile label="Discard" count={board.discardCount} />
    </div>
  );
}

function Pile({ label, count }: { label: string; count: number }) {
  return (
    <p className="flex flex-col items-center gap-1 text-badge text-paper-muted">
      <span
        aria-hidden
        className={cn(
          'surface-back aspect-5/7 w-[8cqmin] rounded-sm border shadow-[2px_2px_0_var(--color-ink-950),4px_4px_0_var(--color-ink-700)]',
          count === 0 && 'opacity-30 shadow-none',
        )}
      />
      <span>
        {label} {count}
      </span>
    </p>
  );
}
