'use client';

import { useState } from 'react';
import Link from 'next/link';
import { EyeOff, FileText, Gavel, Megaphone } from 'lucide-react';
import { HitlerMark, type Glyph } from '@/shared/components/art';
import { Button, Dialog } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

const STEPS: readonly { title: string; icon: Glyph; body: string }[] = [
  {
    title: 'Find Hitler',
    icon: HitlerMark,
    body: 'Liberals win with 5 Liberal policies or by executing Hitler. Fascists win with 6 Fascist policies or by electing Hitler Chancellor late in the game.',
  },
  {
    title: 'Your role is secret',
    icon: EyeOff,
    body: 'Tap the envelope at your seat, then hold the seal to look. Let go and it seals again. Fascists know each other. Liberals know nobody.',
  },
  {
    title: 'Elect a government',
    icon: Gavel,
    body: 'The President picks a Chancellor, then everyone votes Ja! or Nein. Three failed votes and a random policy goes in.',
  },
  {
    title: 'Pass a policy',
    icon: FileText,
    body: 'Hold a card to see it. Tap one to pick it, then hold the button or swipe it up. Only the government sees the cards.',
  },
  {
    title: 'Say what you saw',
    icon: Megaphone,
    body: 'After the session, tap what you got. You can lie. So can everyone else. Watch the votes and the claims.',
  },
];

/** First game only. Dismissing or finishing marks it seen (the caller persists that). */
export function TutorialOverlay({ open, onDone }: { open: boolean; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const { title, body, icon: Icon } = STEPS[step]!;
  const last = step === STEPS.length - 1;

  return (
    <Dialog
      open={open}
      onClose={onDone}
      persistent
      title={title}
      description={body}
      className="[&>p]:min-h-28"
      art={
        <span
          aria-hidden
          className="glow-brass mx-auto mt-3 mb-2 grid size-16 shrink-0 place-items-center rounded-pill bg-ink-950 text-brass"
        >
          <Icon className="size-8 [stroke-width:1.75]" />
        </span>
      }
    >
      <p className="sr-only" aria-live="polite">
        {step + 1} of {STEPS.length}
      </p>
      <ol aria-hidden className="mb-5 flex justify-center gap-0.5">
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            className={cn(
              'h-1.5 w-6 rounded-pill bg-brass transition-[scale,opacity] duration-300',
              i === step ? 'scale-x-100' : 'scale-x-25 opacity-30',
            )}
          />
        ))}
      </ol>
      <div className="flex flex-col gap-3">
        <Button size="lg" onClick={last ? onDone : () => setStep(step + 1)}>
          {last ? "Let's play" : 'Next'}
        </Button>
        {!last && (
          <Button variant="ghost" onClick={onDone}>
            Skip tutorial
          </Button>
        )}
        <Link
          href="/how-to-play"
          target="_blank"
          className="text-center text-sm text-paper-muted underline underline-offset-2"
        >
          Full rules
        </Link>
      </div>
    </Dialog>
  );
}
