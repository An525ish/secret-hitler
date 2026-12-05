const SHOULDERS = 'M13.9 52C16 47 23 45 32 45C41 45 48 47 50.1 52A27 27 0 0 1 13.9 52Z';
const COLLAR = 'M26 45L32 56L38 45Z';
const CROWN = 'M23 28C23 17 41 17 41 28Z';

/**
 * The app's mark: a suspect in a fedora on oxblood inside a gold ring, face in shadow but for
 * two glinting eyes. `app/icon.svg` is the same drawing in fixed colors; change both together.
 */
export function SuspectMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <circle className="fill-brass" cx="32" cy="32" r="31" />
      <circle className="fill-fascist-deep" cx="32" cy="32" r="27" />
      <g className="stroke-brass/70" strokeWidth="0.8">
        <path className="fill-ink-950" d={SHOULDERS} />
        <path className="fill-ink-800" stroke="none" d={COLLAR} />
        <ellipse className="fill-ink-950" stroke="none" cx="32" cy="35" rx="8" ry="9.5" />
        <path className="fill-ink-950" d={CROWN} />
        <rect className="fill-fascist" stroke="none" x="23" y="25" width="18" height="2.2" />
        <ellipse className="fill-ink-950" cx="32" cy="28.5" rx="15.5" ry="3.2" />
      </g>
      <circle className="fill-brass" cx="29" cy="34" r="1.1" />
      <circle className="fill-brass" cx="35" cy="34" r="1.1" />
      <circle className="fill-none stroke-brass/40" strokeWidth="0.6" cx="32" cy="32" r="25.5" />
    </svg>
  );
}
