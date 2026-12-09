import type { Power } from '@secret-hitler/core';

/** The insignia set: the powers, the win's laurel, the veto's cross and the frame's menu and log. */
export type InsigniaName = Power | 'laurel' | 'veto' | 'menu' | 'log';

/** One insignia's geometry in a 24-unit box: foil lines, foil solids, and extra engraved grooves. */
export type Art = { lines?: string; solids?: string; grooves?: string };
type Pt = readonly [number, number];

export const r = (n: number) => Math.round(n * 100) / 100;
const circle = (cx: number, cy: number, rad: number) =>
  `M${cx} ${cy - rad}a${rad} ${rad} 0 1 0 0 ${2 * rad}a${rad} ${rad} 0 1 0 0 ${-2 * rad}Z`;

/** A leaf from `base` along `dir`: an almond `len` long. */
function leaf(base: Pt, dir: Pt, len: number, w: number): string {
  const tip: Pt = [base[0] + dir[0] * len, base[1] + dir[1] * len];
  const mid: Pt = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2];
  const n: Pt = [-dir[1] * w, dir[0] * w];
  return `M${r(base[0])} ${r(base[1])}Q${r(mid[0] + n[0])} ${r(mid[1] + n[1])} ${r(tip[0])} ${r(tip[1])}Q${r(mid[0] - n[0])} ${r(mid[1] - n[1])} ${r(base[0])} ${r(base[1])}Z`;
}

/** The wreath's left branch, a cubic from the knot up to the crown's side. */
const STEM: readonly Pt[] = [
  [11, 21.4],
  [6.4, 20.6],
  [3.4, 16.8],
  [3.8, 10.8],
];

function onStem(t: number): { at: Pt; tan: Pt } {
  const [a, b, c, d] = STEM as [Pt, Pt, Pt, Pt];
  const u = 1 - t;
  const at = (i: 0 | 1) =>
    u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  const dt = (i: 0 | 1) =>
    3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  const len = Math.hypot(dt(0), dt(1));
  return { at: [at(0), at(1)], tan: [dt(0) / len, dt(1) / len] };
}

/** Leaves along both branches: outer ones every step, smaller inner ones between, one at the tip. */
const LEAVES = (() => {
  const cos = Math.cos(0.7);
  const sin = Math.sin(0.7);
  const out: string[] = [];
  const add = (at: Pt, dir: Pt, len: number, w: number) => {
    out.push(leaf(at, dir, len, w), leaf([24 - at[0], at[1]], [-dir[0], dir[1]], len, w));
  };
  const along = (t: number, side: 1 | -1, len: number, w: number) => {
    const { at, tan } = onStem(t);
    const n: Pt = [tan[1], -tan[0]];
    add(at, [tan[0] * cos + side * n[0] * sin, tan[1] * cos + side * n[1] * sin], len, w);
  };
  [0.16, 0.4, 0.64, 0.86].forEach((t) => along(t, 1, 3.7, 1.05));
  [0.28, 0.52, 0.76].forEach((t) => along(t, -1, 2.9, 0.85));
  const tip = onStem(1);
  add(tip.at, tip.tan, 3, 0.9);
  return out.join('');
})();

export const ART: Record<InsigniaName, Art> = {
  peek: {
    lines: 'M2.6 12C5.8 6.6 18.2 6.6 21.4 12C18.2 17.4 5.8 17.4 2.6 12Z',
    solids: circle(12, 12, 3.6),
    grooves: circle(12, 12, 0.9),
  },
  investigate: {
    lines: circle(10, 10, 6.2),
    solids: 'M14.2 16.4L19.6 21.8L21.8 19.6L16.4 14.2Z',
    grooves: 'M16.6 16.6L19.8 19.8M6.4 8.8A3.9 3.9 0 0 1 8.8 6.4',
  },
  specialElection: {
    lines: 'M19 3.6V10.4M15.6 7H22.4',
    solids: `${circle(9.6, 7.4, 3.7)}M2.6 21.4C2.6 15.8 5.6 13 9.6 13C13.6 13 16.6 15.8 16.6 21.4Z`,
    grooves: 'M7.6 13.6L9.6 16.2L11.6 13.6',
  },
  execution: {
    lines: `${circle(12, 12, 6.8)}M12 1.6V7.6M12 16.4V22.4M1.6 12H7.6M16.4 12H22.4`,
    solids: circle(12, 12, 1.5),
  },
  laurel: {
    lines: 'M11 21.4C6.4 20.6 3.4 16.8 3.8 10.8M13 21.4C17.6 20.6 20.6 16.8 20.2 10.8',
    solids: `${LEAVES}M7.8 13.4L7 8L9.8 10.2L12 6.6L14.2 10.2L17 8L16.2 13.4ZM12 20.2L13.9 22.9L12 22.1L10.1 22.9Z`,
    grooves: 'M8.2 11.9H15.8',
  },
  veto: { lines: 'M7 7L17 17M17 7L7 17' },
  menu: {
    lines: 'M8.6 6.4H20M8.6 12H20M8.6 17.6H20',
    solids: `${circle(4.4, 6.4, 1.5)}${circle(4.4, 12, 1.5)}${circle(4.4, 17.6, 1.5)}`,
  },
  log: {
    lines:
      'M5.4 2.8H14.6L19.2 7.4V21.2H5.4ZM14.6 2.8V7.4H19.2M8.8 11.6H15.8M8.8 15H15.8M8.8 18.2H12.8',
  },
};
