import { Crosshair, Eye, Search, UserPlus } from 'lucide-react';
import type { Power, Role } from '@secret-hitler/core';
import { Dove, HitlerMark, Lizard, type Glyph } from '../components/art';

export const ROLE_META: Record<Role, { label: string; icon: Glyph; surface: string }> = {
  liberal: { label: 'Liberal', icon: Dove, surface: 'surface-liberal' },
  fascist: { label: 'Fascist', icon: Lizard, surface: 'surface-fascist' },
  hitler: { label: 'Hitler', icon: HitlerMark, surface: 'surface-hitler' },
};

export const POWER_META: Record<Power, { label: string; icon: Glyph }> = {
  investigate: { label: 'Investigate loyalty', icon: Search },
  peek: { label: 'Policy peek', icon: Eye },
  specialElection: { label: 'Special election', icon: UserPlus },
  execution: { label: 'Execution', icon: Crosshair },
};
