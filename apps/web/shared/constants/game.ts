import type { LucideIcon } from 'lucide-react';
import { Bird, Crosshair, Crown, Eye, Search, Skull, UserPlus } from 'lucide-react';
import type { Power, Role } from '@secret-hitler/core';

export const ROLE_META: Record<Role, { label: string; icon: LucideIcon; surface: string }> = {
  liberal: { label: 'Liberal', icon: Bird, surface: 'surface-liberal' },
  fascist: { label: 'Fascist', icon: Skull, surface: 'surface-fascist' },
  hitler: { label: 'Hitler', icon: Crown, surface: 'surface-hitler' },
};

export const POWER_META: Record<Power, { label: string; icon: LucideIcon }> = {
  investigate: { label: 'Investigate loyalty', icon: Search },
  peek: { label: 'Policy peek', icon: Eye },
  specialElection: { label: 'Special election', icon: UserPlus },
  execution: { label: 'Execution', icon: Crosshair },
};
