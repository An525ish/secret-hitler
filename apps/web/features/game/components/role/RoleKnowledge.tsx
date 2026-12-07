import type { LobbySeat, PlayerId, PlayerView, PublicPlayer } from '@secret-hitler/core';
import { Avatar, Badge, PartyCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';

type Props = {
  game: PlayerView;
  youId: PlayerId;
  /** The room's seats, for your teammates' portraits. Without it they show by name only. */
  roster: readonly LobbySeat[];
};

const ALONE = {
  liberal: 'You know nobody. Find the Fascists and stop Hitler.',
  hitler: "Your Fascists know you. You don't know them.",
} as const;

/** A teammate: their portrait in a brass medallion, their name, their role. */
function Teammate({ player, avatar }: { player: PublicPlayer; avatar: number | undefined }) {
  return (
    <li className="flex min-w-0 flex-col items-center gap-1">
      {avatar !== undefined && (
        <span aria-hidden className="flex rounded-full p-0.5 shadow-card foil-surface">
          <Avatar avatar={avatar} dead={!player.alive} />
        </span>
      )}
      <span className="max-w-full truncate font-display text-sm/4 font-bold tracking-wide uppercase">
        {player.name}
      </span>
      <span className="sr-only">, </span>
      {player.role && <Badge kind={player.role} />}
    </li>
  );
}

/**
 * What your role lets you know, read off your view: your team, or the one line for a Liberal or
 * a Hitler who knows nobody, then the party cards you have investigated.
 */
export function RoleKnowledge({ game, youId, roster }: Props) {
  const me = game.players.find((p) => p.id === youId);
  const team = game.players.filter((p) => p.id !== youId && p.role);
  const checked = game.players.filter((p) => !p.role && p.party);
  const avatarOf = (id: PlayerId) => roster.find((s) => s.id === id)?.avatar;
  const alone = me?.role && me.role !== 'fascist' && team.length === 0 ? ALONE[me.role] : null;

  return (
    <div className="flex flex-col items-center gap-3 px-2">
      {team.length > 0 && (
        <ul
          aria-label="Your team"
          style={{ gridTemplateColumns: `repeat(${team.length}, minmax(0, 7rem))` }}
          className="grid w-full justify-center gap-3"
        >
          {team.map((p) => (
            <Teammate key={p.id} player={p} avatar={avatarOf(p.id)} />
          ))}
        </ul>
      )}
      {alone && <p className="max-w-64 text-center text-sm/5 text-balance text-paper">{alone}</p>}
      {checked.length > 0 && (
        <div className="flex max-w-full items-center gap-3">
          <span aria-hidden className="shrink-0 role-engraved text-[0.6875rem]">
            Investigated
          </span>
          <ul aria-label="Your investigations" className="flex min-w-0 gap-3">
            {checked.map((p) => (
              <li key={p.id} className="flex min-w-0 items-center gap-1.5">
                <span aria-hidden className="shrink-0">
                  {p.party && <PartyCard party={p.party} size="xs" />}
                </span>
                <span className="truncate text-sm font-medium">{p.name}</span>
                {p.party && <span className="sr-only">: {ROLE_META[p.party].label}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
