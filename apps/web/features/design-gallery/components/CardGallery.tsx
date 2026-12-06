'use client';

import { useState, type CSSProperties } from 'react';
import type { Role } from '@secret-hitler/core';
import { PartyCard, PolicyCard, RoleCard, VoteCard, type CardSize } from '@/shared/components/ui';
import { Section } from './Section';

const SIZES: CardSize[] = ['xs', 'sm', 'md', 'lg'];
/** `--card-w` for the hand's fluid cards: a 320 phone, a Pixel 7 and a desktop tray. */
const FLUID = ['4.5rem', '6.5rem', '9rem'];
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
      <div className="flex flex-col gap-2">
        <Label>Policies, every size</Label>
        {(['liberal', 'fascist', null] as const).map((policy) => (
          <div key={policy ?? 'back'} className="flex flex-wrap items-end gap-3">
            {SIZES.map((size) => (
              <PolicyCard key={size} policy={policy} size={size} />
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <Label>Policies, fluid (the hand)</Label>
        <div className="flex flex-wrap items-end gap-3">
          {FLUID.map((w) => (
            <div key={w} className="flex gap-2" style={{ '--card-w': w } as CSSProperties}>
              <PolicyCard policy="liberal" size="fluid" />
              <PolicyCard policy="fascist" size="fluid" />
              <PolicyCard policy={null} size="fluid" />
            </div>
          ))}
        </div>
      </div>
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
