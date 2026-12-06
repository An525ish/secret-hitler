'use client';

import { HoldButton, PolicyCard } from '@/shared/components/ui';
import { useGameActions } from '../../hooks/useGameActions';
import { HOLD_MS } from '../../utils/primary';

/**
 * The Chancellor asked for a veto. You no longer hold the two policies, so they stay face down
 * in the dispatch box. Hold "Agree to veto" here; "Refuse veto" is the caption's commit.
 */
export function VetoCloseUp() {
  const { act, pending } = useGameActions();
  return (
    <div className="@container flex w-full items-center justify-center gap-4">
      {/* Two 5:7 backs as tall as the tray's room leaves under the box's rim. */}
      <div
        aria-hidden
        className="flex shrink-0 gap-1.5 dispatch-box [--card-w:clamp(2.25rem,min((var(--room)_-_1.75rem)*5/7,14cqw),4.5rem)]"
      >
        <PolicyCard policy={null} size="fluid" />
        <PolicyCard policy={null} size="fluid" />
      </div>
      <div className="flex max-w-[18rem] min-w-0 flex-1 flex-col gap-2">
        <p className="text-xs/4 text-paper-muted">
          Agree and both policies are discarded. The election tracker moves one step.
        </p>
        <HoldButton
          variant="primary"
          durationMs={HOLD_MS.commit}
          disabled={pending}
          onConfirm={() => act({ type: 'respondVeto', accept: true })}
          className="w-full"
        >
          Agree to veto
        </HoldButton>
      </div>
    </div>
  );
}
