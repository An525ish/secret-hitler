import type { CSSProperties } from 'react';
import { characterOf } from '@/shared/utils/avatar';
import { cn } from '@/shared/utils/cn';
import { CHARACTER_PATHS } from './characterPaths';

type Props = { avatar: number; className?: string };

export function Character({ avatar, className }: Props) {
  const c = characterOf(avatar);
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('character-ink fill-current', className)}
      style={{ '--char-hue': c.hue } as CSSProperties}
      aria-hidden="true"
      focusable="false"
    >
      {CHARACTER_PATHS[c.id]}
    </svg>
  );
}
