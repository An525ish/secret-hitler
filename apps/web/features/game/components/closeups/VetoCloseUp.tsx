'use client';

import { HoldButton, PolicyCard } from '@/shared/components/ui';
import { useGameActions } from '../../hooks/useGameActions';
import { HOLD_MS } from '../../utils/primary';

/**
 * The Chancellor asked for a veto. You no longer hold the two policies, so they stay face down.
 * Hold "Agree to veto" here; "Refuse veto" is the bottom bar's commit.
 */
export function VetoCloseUp() {
  const { act, pending } = useGameActions();
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-3">
        <div aria-hidden className="flex shrink-0 gap-1">
          <PolicyCard policy={null} size="sm" />
          <PolicyCard policy={null} size="sm" />
        </div>
        <p className="text-sm text-paper-muted">
          Agree and both policies are discarded. The election tracker moves one step.
        </p>
      </div>
      <HoldButton
        variant="primary"
        durationMs={HOLD_MS.commit}
        disabled={pending}
        onConfirm={() => act({ type: 'respondVeto', accept: true })}
        className="w-full max-w-[18rem]"
      >
        Agree to veto
      </HoldButton>
    </div>
  );
}
