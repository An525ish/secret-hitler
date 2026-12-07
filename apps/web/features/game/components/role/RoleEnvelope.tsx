'use client';

import { useId, type ReactNode } from 'react';
import { PolicyCard } from '@/shared/components/ui';
import { usePeekHold } from '@/shared/hooks/usePeekHold';
import { cn } from '@/shared/utils/cn';
import { FlapDown, FlapUp, Pocket, SealFace } from './EnvelopeArt';

type Props = {
  /** The role card, a `fluid` card (the envelope sets `--card-w`). Mounted only while held. */
  card: ReactNode;
  /** The engraved line under the sealed envelope. */
  hint: string;
  /** What you know besides your role. Mounted only while held, under the envelope. */
  children: ReactNode;
};

/** The two halves of the seal: they overlap a little, so the whole seal shows no seam. */
const HALVES = ['role-seal-left', 'role-seal-right'] as const;

/**
 * Your sealed dossier envelope. Hold it (or hold Space) and the seal breaks, the flap folds up
 * and the card slides out, with what you know beneath; let go and the card turns face down,
 * slides back and the envelope reseals. Nothing secret is mounted unless held (`usePeekHold`),
 * and release, blur, a cancelled pointer or leaving the app all hide it.
 */
export function RoleEnvelope({ card, hint, children }: Props) {
  const { revealed, handlers } = usePeekHold();
  const cardId = useId();
  const knownId = useId();

  return (
    <>
      <div data-open={revealed || undefined} className="role-envelope">
        <span aria-hidden className="role-flap-up motion-essential">
          <FlapUp />
        </span>
        <span aria-hidden className="role-inside" />
        <div id={cardId} aria-live="polite" className="role-card motion-essential">
          <span aria-hidden className="block">
            <PolicyCard policy={null} size="fluid" />
          </span>
          {revealed && <div className="absolute inset-0">{card}</div>}
        </div>
        <span aria-hidden className="role-pocket">
          <Pocket />
        </span>
        <span aria-hidden className="role-flap-down motion-essential">
          <FlapDown />
        </span>
        <span aria-hidden className="role-rim" />
        <span aria-hidden data-seal className="role-seal">
          {HALVES.map((half) => (
            <span key={half} className={cn(half, 'motion-essential')}>
              <SealFace />
            </span>
          ))}
        </span>
        <button
          type="button"
          aria-label="Hold to see your role"
          aria-expanded={revealed}
          aria-controls={`${cardId} ${knownId}`}
          {...handlers}
          className="no-callout role-hold touch-none select-none"
        />
      </div>
      <div className="grid h-38 w-full shrink-0 place-items-center *:[grid-area:1/1]">
        <p
          aria-hidden
          className={cn(
            'max-w-64 text-center text-balance role-engraved transition-opacity duration-150 motion-essential',
            revealed && 'opacity-0',
          )}
        >
          {hint}
        </p>
        <div id={knownId} aria-live="polite" className="w-full">
          {revealed && (
            <div className="transition-opacity delay-150 duration-200 motion-essential starting:opacity-0">
              {children}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
