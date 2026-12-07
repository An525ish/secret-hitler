'use client';

import { useState } from 'react';
import { RoleDialog } from '@/features/game';
import { Button } from '@/shared/components/ui';
import { ROLE_ROSTER, ROLE_STORIES, type RoleStory } from '../utils/roles';
import { Section } from './Section';

/** Dev only: the role sheet for each thing it must say, opened like the envelope on your desk. */
export function RoleGallery() {
  const [open, setOpen] = useState<RoleStory | null>(null);
  return (
    <Section title="Your role">
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3">
        {ROLE_STORIES.map((story) => (
          <Button key={story.label} variant="secondary" onClick={() => setOpen(story)}>
            {story.label}
          </Button>
        ))}
      </div>
      <RoleDialog
        game={open?.game ?? ROLE_STORIES[0]!.game}
        youId={open?.youId ?? ROLE_STORIES[0]!.youId}
        roster={ROLE_ROSTER}
        open={open !== null}
        onClose={() => setOpen(null)}
      />
    </Section>
  );
}
