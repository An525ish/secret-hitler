'use client';

import { HoldButton } from '@/shared/components/ui';
import { useGameActions } from '../../hooks/useGameActions';

export function VetoDecision() {
  const { act, pending } = useGameActions();
  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-sm text-paper-muted">
        Agree and both policies are discarded. The election tracker moves one step.
      </p>
      <HoldButton
        variant="primary"
        disabled={pending}
        onConfirm={() => act({ type: 'respondVeto', accept: false })}
      >
        Refuse veto
      </HoldButton>
      <HoldButton disabled={pending} onConfirm={() => act({ type: 'respondVeto', accept: true })}>
        Agree to veto
      </HoldButton>
    </div>
  );
}
