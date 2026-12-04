'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Dialog } from '@/shared/components/ui';

const STEPS = [
  {
    title: 'Find Hitler',
    body: 'Liberals win with 5 Liberal policies or by executing Hitler. Fascists win with 6 Fascist policies or by electing Hitler Chancellor late in the game.',
  },
  {
    title: 'Your role is secret',
    body: 'Hold the Role button to peek. Let go and it hides. Fascists know each other. Liberals know nobody.',
  },
  {
    title: 'Elect a government',
    body: 'The President picks a Chancellor, then everyone votes Ja! or Nein. Three failed votes and a random policy goes in.',
  },
  {
    title: 'Pass a policy',
    body: 'Hold a card to see it. Swipe it up or tap the button under it to choose. Only the government sees the cards.',
  },
  {
    title: 'Say what you saw',
    body: 'After the session, tap what you got. You can lie. So can everyone else. Watch the votes and the claims.',
  },
] as const;

/** First game only. Dismissing or finishing marks it seen (the caller persists that). */
export function TutorialOverlay({ open, onDone }: { open: boolean; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const { title, body } = STEPS[step]!;
  const last = step === STEPS.length - 1;

  return (
    <Dialog open={open} onClose={onDone} title={title} description={body}>
      <p className="mb-4 text-sm text-paper-muted" aria-live="polite">
        {step + 1} of {STEPS.length}
      </p>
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
