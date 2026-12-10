import type { ComponentType, ReactNode } from 'react';

export type Glyph = ComponentType<{ className?: string }>;

const DOVE = [
  'M3 13.6L5.2 12.6C5.6 11.4 7.4 10.9 8.6 11.9C10.4 13.3 13.4 13.6 16.2 13.6L21.4 12.2L20.6 14L21.4 15.8L16.4 15.6C13.6 17.4 9.4 17.6 7.2 15.8C6.4 15.1 5.8 14.3 5.2 14.1ZM6.1 12.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0Z',
  'M10.2 13.2C12 8.6 15.4 5 20.6 3.2Q20.6 5.4 18.9 6.2Q19.6 8.2 17.6 9Q18 11.2 15.4 14Z',
  'M12.4 13.6C12 10 10.4 6.6 6.4 4Q6.2 6.2 7.6 7Q7 8.8 8.6 9.8Q8.4 11.4 9.4 12.8Z',
  'M4 13.7C3.6 15.4 3.8 17 4.8 18.6L5.3 18.3C4.5 16.9 4.3 15.5 4.7 13.9Z',
  'M3.9 15.6Q2.4 15.2 1.6 16.6Q3 17 3.9 15.6Z',
  'M4.5 17Q5.8 16.2 6.9 17.6Q5.5 18.1 4.5 17Z',
  'M4.9 18.2Q5.8 19.4 4.6 20.8Q4 19.4 4.9 18.2Z',
] as const;

const LIZARD_BODY =
  'M12 1.5C12.6 1.5 14.4 3.5 14.5 4.7C14.5 5.6 13.3 6 13.3 6.6C13.3 7.4 14.9 8.2 14.9 10.4C14.9 12.4 13.8 13 13.8 14C13.8 18.4 15.1 20.7 17.6 20.7C19 20.7 20.3 20.3 21 19C20.8 21 19.6 22.3 17.6 22.4C13.5 22.6 10.1 19 10.2 14C10.2 13 9.1 12.4 9.1 10.4C9.1 8.2 10.7 7.4 10.7 6.6C10.7 6 9.5 5.6 9.5 4.7C9.6 3.5 11.4 1.5 12 1.5Z';

const LIZARD_LEGS =
  'M13.6 8.6L16.4 9.6L18 8.2M10.4 8.6L7.6 9.6L6 8.2M13.4 13L16.4 12.4L17.8 14.4M10.6 13L7.6 12.4L6.2 14.4';

const LIZARD_TOES =
  'M18 8.2L17.8 6.8M18 8.2L19.3 7.4M18 8.2L19.5 8.7M6 8.2L6.2 6.8M6 8.2L4.7 7.4M6 8.2L4.5 8.7M17.8 14.4L17.6 15.8M17.8 14.4L19.1 15.2M17.8 14.4L19.3 13.9M6.2 14.4L6.4 15.8M6.2 14.4L4.9 15.2M6.2 14.4L4.7 13.9';

const CROWN = 'M9.6 4.5L9.4 1.9L11.1 3.1L12 1.5L12.9 3.1L14.6 1.9L14.4 4.5Z';

function EmblemSvg({
  className,
  children,
}: {
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

function Shapes({ paths }: { paths: readonly string[] }) {
  return (
    <>
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </>
  );
}

export function Dove({ className }: { className?: string }) {
  return (
    <EmblemSvg className={className}>
      <Shapes paths={DOVE} />
    </EmblemSvg>
  );
}

function LizardShape() {
  return (
    <>
      <path d={LIZARD_BODY} />
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d={LIZARD_LEGS} strokeWidth="1.9" />
        <path d={LIZARD_TOES} strokeWidth="0.8" />
      </g>
    </>
  );
}

export function Lizard({ className }: { className?: string }) {
  return (
    <EmblemSvg className={className}>
      <LizardShape />
    </EmblemSvg>
  );
}

export function HitlerMark({ className }: { className?: string }) {
  return (
    <EmblemSvg className={className}>
      <path d={CROWN} />
      <g transform="translate(2.16 3.89) scale(0.82)">
        <LizardShape />
      </g>
    </EmblemSvg>
  );
}
