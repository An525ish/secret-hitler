import type { ComponentProps } from 'react';
import type { Office } from '@secret-hitler/core';
import { Gavel, Landmark } from 'lucide-react';
import { cn } from '../../utils/cn';

/** The desk signs' looks: brass for the President, ivory for the Chancellor. */
const TAG: Record<Office, { label: string; icon: typeof Landmark; look: string; sign: string }> = {
  president: {
    label: 'President',
    icon: Landmark,
    look: 'foil-surface',
    sign: 'desk-sign-president',
  },
  chancellor: {
    label: 'Chancellor',
    icon: Gavel,
    look: 'bg-paper ring-1 ring-ink-950/25',
    sign: 'desk-sign-chancellor',
  },
};

const SIZE = {
  sm: 'inline-flex rounded-sm tracking-wider gap-0.5 px-1 py-px text-[0.625rem] [&>svg]:size-2.5',
  md: 'inline-flex rounded-sm tracking-wider gap-1 px-1.5 py-0.5 text-xs [&>svg]:size-3',
  /** The sign over a bench, in the caller's `font-size` (`desk-sign`, which `benchBox.ts` measures). */
  sign: 'desk-sign [&>svg]:size-[1em]',
} as const;

type Props = Omit<ComponentProps<'span'>, 'children'> & {
  office: Office;
  /** Up for a vote: the sign's dashed brass outline and "Nominee". */
  nominee?: boolean;
  /** A pick not yet made: the dashed outline, faded, under the office's own name. */
  ghost?: boolean;
  size?: keyof typeof SIZE;
};

/** A small office tag, the bench's desk sign in miniature. Its text is the label. */
export function OfficeTag({
  office,
  nominee = false,
  ghost = false,
  size = 'sm',
  className,
  ...rest
}: Props) {
  const { label, icon: Icon, look, sign } = TAG[office];
  return (
    <span
      {...rest}
      className={cn(
        'shrink-0 items-center font-display leading-none font-bold whitespace-nowrap text-ink-950 uppercase',
        SIZE[size],
        size === 'sign' ? sign : look,
        (nominee || ghost) && 'outline-1 outline-offset-1 outline-brass outline-dashed',
        ghost && 'opacity-60',
        className,
      )}
    >
      <Icon aria-hidden strokeWidth={2.5} />
      {nominee ? 'Nominee' : label}
    </span>
  );
}
