'use client';

import type { PlayerView } from '@secret-hitler/core';
import { Button, PeekGuard, PolicyCard } from '@/shared/components/ui';
import { useGameActions } from '../../hooks/useGameActions';

export function Peek({ game }: { game: PlayerView }) {
  const { act, pending } = useGameActions();
  return (
    <div className="flex flex-col gap-4">
      <PeekGuard subject="the top three policies" className="h-40 w-full">
        <ol aria-label="Top of the deck" className="flex h-full items-center justify-center gap-3">
          {(game.peek ?? []).map((policy, i) => (
            <li key={i}>
              <PolicyCard policy={policy} />
            </li>
          ))}
        </ol>
      </PeekGuard>
      <Button size="lg" loading={pending} onClick={() => act({ type: 'usePower', targetId: null })}>
        Done
      </Button>
    </div>
  );
}
