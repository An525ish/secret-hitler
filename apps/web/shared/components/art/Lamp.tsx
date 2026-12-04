const CHAIN_BEADS = [49.6, 52.2, 54.8, 57.4, 60] as const;

const BASE_SIDE =
  'M32 66.3L37 70.7Q38 71.6 38 73L38 78Q38 80 36.5 78.7L31.4 74.3Q30 73 30 71L30 67.8Q30 65.6 32 66.3Z';

export function Lamp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 10 140 80" aria-hidden="true" focusable="false" className={className}>
      <ellipse className="fill-brass/10" cx="72" cy="80" rx="64" ry="8.5" />
      <ellipse className="fill-brass/15" cx="74" cy="79" rx="44" ry="5.5" />

      <path className="fill-brass-strong" d={BASE_SIDE} />
      <path className="fill-ink-950/25" d={BASE_SIDE} />
      <path
        className="fill-brass"
        d="M33 65L92 65Q94 65 95.5 66.3L100.5 70.7Q102 72 99.5 72L40.5 72Q38.5 72 37 70.7L32 66.3Q30.8 65 33 65Z"
      />
      <path
        className="fill-brass-strong"
        d="M38 72L102 72L102 77.5Q102 80 99.5 80L40.5 80Q38 80 38 77.5Z"
      />
      <rect className="fill-paper/30" x="39" y="72" width="62" height="0.8" />
      <ellipse className="fill-brass-strong" cx="64" cy="69" rx="6.5" ry="2.4" />

      <path className="fill-brass" d="M61.8 70Q59.6 55 70.6 46.2L73.4 49.8Q64.4 57 66.2 70Z" />

      {CHAIN_BEADS.map((cy) => (
        <circle key={cy} className="fill-brass" cx="104" cy={cy} r="1" />
      ))}
      <rect className="fill-brass" x="102.4" y="61.4" width="3.2" height="5.5" rx="1.6" />

      <path
        className="fill-lamp-shade"
        d="M36 46L116 46C116 32.74 112.37 20.39 107.9 18.4L27.9 18.4C23.43 16.41 19.8 25.54 19.8 38.8Z"
      />
      <path className="fill-paper/10" d="M28 18.4L108 18.4C110.4 19.5 112.4 22.4 113.6 27L30 27Z" />
      <path className="fill-ink-950/15" d="M35 33L115 33C115.6 35.8 115.9 38.4 116 40L35.6 40Z" />
      <path className="fill-ink-950/30" d="M36 46L116 46C116 43.5 115.9 40.8 115.6 38L35.6 38Z" />
      <path className="fill-paper/35" d="M30 21.8Q68 19.8 108 21.8Q68 23.6 30 21.8Z" />
      <path className="fill-paper/70" d="M37 46L115 46Q76 54 37 46Z" />

      <path
        className="fill-brass"
        d="M36 46C36 32.74 32.37 20.39 27.9 18.4C23.43 16.41 19.8 25.54 19.8 38.8Z"
      />
      <path
        className="fill-ink-950/20"
        d="M34 43.25C34 33.3 31.28 24.04 27.93 22.55C24.57 21.06 21.85 27.9 21.85 37.85Z"
      />
      <circle className="fill-brass" cx="27.6" cy="33" r="1.8" />
      <path
        className="fill-brass"
        d="M116 46C116 32.74 112.37 20.39 107.9 18.4L105.4 18.4C109.6 20.39 113.2 32.74 113.2 46Z"
      />
      <rect className="fill-brass-strong" x="66" y="44.5" width="14" height="5" rx="2.5" />
    </svg>
  );
}
