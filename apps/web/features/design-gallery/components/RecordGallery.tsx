'use client';

import { useState } from 'react';
import { RecordSheet } from '@/features/game';
import { Button } from '@/shared/components/ui';
import { RECORD_ROSTER, RECORD_STORIES, type RecordStory } from '../utils/records';
import { Section } from './Section';

/** Dev only: one seven-seat game's records at five points, opened like a bench tap. */
export function RecordGallery() {
  const [open, setOpen] = useState<RecordStory | null>(null);
  return (
    <Section title="Records">
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3">
        {RECORD_STORIES.map((story) => (
          <Button key={story.label} variant="secondary" onClick={() => setOpen(story)}>
            {story.label}
          </Button>
        ))}
      </div>
      {open && (
        <RecordSheet
          game={open.game}
          playerId={open.playerId}
          roster={RECORD_ROSTER}
          onClose={() => setOpen(null)}
        />
      )}
    </Section>
  );
}
