'use client';

import type { PlayerId, PlayerView } from '@secret-hitler/core';
import { Badge, Button, Dialog, PeekGuard, RoleCard } from '@/shared/components/ui';

type Props = { game: PlayerView; youId: PlayerId; open: boolean; onClose: () => void };

/** Everything secret this player knows, behind one press-and-hold. */
export function RoleDialog({ game, youId, open, onClose }: Props) {
  const me = game.players.find((p) => p.id === youId);
  const known = game.players.filter((p) => p.id !== youId && p.role);
  const investigated = game.players.filter((p) => !p.role && p.party);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Your role"
      description="Hold to look. Keep your screen away from the others."
    >
      <PeekGuard subject="your role" className="min-h-80 w-full">
        {me?.role && (
          <div className="flex flex-col items-center gap-4 p-2">
            <RoleCard role={me.role} size="md" />
            {known.length > 0 && (
              <ul aria-label="Your team" className="flex flex-wrap justify-center gap-2">
                {known.map((p) => (
                  <li key={p.id} className="flex items-center gap-1 text-sm">
                    {p.name} {p.role && <Badge kind={p.role} />}
                  </li>
                ))}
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
