import type { Power, Role } from '@secret-hitler/core';
import { Dove, HitlerMark, Lizard, POWER_GLYPH, type Glyph } from '../components/art';

export const ROLE_META: Record<Role, { label: string; icon: Glyph; surface: string }> = {
  liberal: { label: 'Liberal', icon: Dove, surface: 'surface-liberal' },
  fascist: { label: 'Fascist', icon: Lizard, surface: 'surface-fascist' },
  hitler: { label: 'Hitler', icon: HitlerMark, surface: 'surface-hitler' },
};

/** `icon` is the power's rail insignia, flat (`POWER_GLYPH`), so a power looks the same everywhere. */
export const POWER_META: Record<Power, { label: string; icon: Glyph }> = {
  investigate: { label: 'Investigate loyalty', icon: POWER_GLYPH.investigate },
  peek: { label: 'Policy peek', icon: POWER_GLYPH.peek },
  specialElection: { label: 'Special election', icon: POWER_GLYPH.specialElection },
  execution: { label: 'Execution', icon: POWER_GLYPH.execution },
};
