'use client';

import { useState } from 'react';
import type { Role } from '@secret-hitler/core';
import { PartyCard, PolicyCard, RoleCard, VoteCard, type CardSize } from '@/shared/components/ui';
import { Section } from './Section';

const SIZES: CardSize[] = ['xs', 'sm', 'md', 'lg'];
const ROLES: Role[] = ['liberal', 'fascist', 'hitler'];

function Label({ children }: { children: string }) {
  return (
    <h3 className="font-typewriter text-sm tracking-[0.2em] text-paper-muted uppercase">
      {children}
    </h3>
  );
}

export function CardGallery() {
  const [faceDown, setFaceDown] = useState(true);

  return (
    <Section title="Cards">
      {SIZES.map((size) => (
        <div key={size} className="flex flex-col gap-2">
          <Label>{size}</Label>
          <div className="flex flex-wrap items-end gap-3">
            <PolicyCard policy="liberal" size={size} />
            <PolicyCard policy="fascist" size={size} />
            <PolicyCard policy={null} size={size} />
            <VoteCard vote="ja" size={size} />
            <VoteCard vote="nein" size={size} />
            {ROLES.map((r) => (
              <RoleCard key={r} role={r} size={size} />
            ))}
            <PartyCard party="liberal" size={size} />
            <PartyCard party="fascist" size={size} />
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <Label>Tap to flip</Label>
        <button
          type="button"
          onClick={() => setFaceDown((v) => !v)}
          aria-label="Flip card"
          className="self-start"
        >
          <PolicyCard policy="liberal" faceDown={faceDown} />
        </button>
      </div>
    </Section>
  );
}
