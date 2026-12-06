'use client';

import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import { Badge, Button, Dialog, PeekGuard, RoleCard } from '@/shared/components/ui';
import { Portrait } from './closeups/Portrait';

type Props = {
  game: PlayerView;
  youId: PlayerId;
  /** The room's seats, for your teammates' portraits. Without it they show by name only. */
  roster?: readonly LobbySeat[];
  open: boolean;
  onClose: () => void;
};

/** Everything secret this player knows, sealed in an envelope that opens while held. */
export function RoleDialog({ game, youId, roster = [], open, onClose }: Props) {
  const me = game.players.find((p) => p.id === youId);
  const known = game.players.filter((p) => p.id !== youId && p.role);
  const investigated = game.players.filter((p) => !p.role && p.party);
  const avatarOf = (id: PlayerId) => roster.find((s) => s.id === id)?.avatar;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Your role"
      description="Hold to look. Keep your screen away from the others."
      className="border-brass/35!"
    >
      <PeekGuard subject="your role" className="min-h-80 w-full">
        {me?.role && (
          <div className="flex flex-col items-center gap-3 px-2 pt-3 [--card-w:7.5rem]">
            <RoleCard role={me.role} size="fluid" />
            {known.length > 0 && (
              <ul aria-label="Your team" className="flex flex-wrap justify-center gap-3">
                {known.map((p) => {
                  const avatar = avatarOf(p.id);
                  return (
                    <li key={p.id} className="flex w-24 flex-col items-center gap-1">
                      {avatar !== undefined && <Portrait avatar={avatar} className="w-11" />}
                      <span className="max-w-full truncate font-display text-sm/4 font-bold tracking-wide uppercase">
                        {p.name}
                      </span>
                      {p.role && <Badge kind={p.role} />}
                    </li>
                  );
                })}
              </ul>
            )}
            {me.role !== 'fascist' && known.length === 0 && (
              <p className="text-center text-sm text-paper-muted">
                {me.role === 'liberal'
                  ? 'You know no one. Find the Fascists and stop Hitler.'
                  : 'Your Fascists know you. You do not know them.'}
              </p>
            )}
            {investigated.length > 0 && (
              <ul aria-label="Your investigations" className="flex flex-wrap justify-center gap-2">
                {investigated.map((p) => (
                  <li key={p.id} className="flex items-center gap-1 text-sm">
                    You investigated {p.name}: {p.party && <Badge kind={p.party} />}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </PeekGuard>
      <Button variant="secondary" onClick={onClose} className="mt-4 w-full">
        Close
      </Button>
    </Dialog>
  );
}
