import { CLOSEUP_COVER, DRIFT, Z, coverFor, type Shot, type ShotTarget } from './features/game/utils/camera.ts';
import { FOG_TOP, benchesOf, framingFor, labelScale, type Viewport } from './features/game/utils/framing.ts';
import { benchEm } from './features/game/utils/benchBox.ts';
import { seatGap, seatMap, type Orientation } from './features/game/utils/seats.ts';

const ROWS: [string, string, Orientation, number, number, number, number, number][] = [
  ['320x568', 'compact', 'portrait', 320, 568, 52, 134, 38],
  ['375x667', 'compact', 'portrait', 375, 667, 56, 146, 42.8],
  ['pixel7', 'compact', 'portrait', 412, 839, 56, 146, 46],
  ['768x1024', 'medium', 'portrait', 768, 1024, 60, 156, 64],
  ['915x412', 'medium', 'landscape', 915, 412, 60, 156, 64],
  ['1280x800', 'wide', 'landscape', 1280, 800, 60, 112, 84],
  ['1440x900', 'wide', 'landscape', 1440, 900, 60, 112, 84],
];
const only = process.env.ONLY;
const shot = (target: ShotTarget, zoom: number, extra: Partial<Shot> = {}): Shot =>
  ({ key: 'k', target, zoom, drift: false, grade: 'none', fromMoment: false, keep: [], ...extra }) as Shot;

for (const [label, tier, o, W, H, top, cap, rail] of ROWS) {
  if (only && !label.includes(only)) continue;
  const width = W - 2 * rail, height = H - top - cap;
  const covers = CLOSEUP_COVER[tier as 'compact'];
  const claims = coverFor('claims', tier as 'compact', 'legislativePresident', height);
  const lines: string[] = [];
  let bad2 = 0, badKeep = 0, fogBad = 0, total = 0, minZ = 9, worstFog = 0;
  for (let n = 5; n <= 10; n++) {
    const players = Array.from({ length: n }, (_, i) => ({ id: String.fromCharCode(97 + i) }));
    const seats = seatMap(players, 'a', o);
    const ids = [...seats.keys()];
    const vp = (cover: number, badges = false): Viewport => ({ orientation: o, cover, width, height, above: top, left: rail, right: rail, badges });
    const wide = framingFor(shot({ kind: 'wide' }, Z.wide), seats, vp(0));
    const go = framingFor(shot({ kind: 'crane' }, Z.wide), seats, vp(covers.gameOver, true));
    for (const [name, f, v] of [['wide', wide, vp(0)], ['gameover', go, vp(covers.gameOver, true)]] as const) {
      const sTop = (-top / height) * 100;
      const world = f.focus.y + (sTop - (50 + f.y + f.z * (f.focus.y - 50))) / f.z;
      if (world < FOG_TOP - 1e-6) lines.push(`  ${name} FOG world=${world.toFixed(1)}`);
      const vis = 100 * (1 - v.cover);
      const off = benchesOf(seats, v).filter((b) => {
        const cx = 50 + f.x + f.z * (b.at.x - 50), cy = 50 + f.y + f.z * (b.at.y - 50), k = labelScale(f.z);
        return !(cx - k * b.left >= -1e-6 && cx + k * b.right <= 100 + 1e-6 && cy - k * b.top >= -1e-6 && cy + k * b.bottom <= vis + 1e-6);
      });
      if (off.length) lines.push(`  ${name} RULE3 off=${off.map((b) => b.id).join('')}`);
    }
    for (const [name, f, v] of [['wide', wide, vp(0)], ['gameover', go, vp(covers.gameOver, true)]] as const) {
      const sTop = (-top / height) * 100;
      const world = f.focus.y + (sTop - (50 + f.y + f.z * (f.focus.y - 50))) / f.z;
      if (world < FOG_TOP - 1e-6) lines.push(`  ${name} FOG world=${world.toFixed(1)}`);
      const vis = 100 * (1 - v.cover);
      const off = benchesOf(seats, v).filter((b) => {
        const cx = 50 + f.x + f.z * (b.at.x - 50), cy = 50 + f.y + f.z * (b.at.y - 50), k = labelScale(f.z);
        return !(cx - k * b.left >= -1e-6 && cx + k * b.right <= 100 + 1e-6 && cy - k * b.top >= -1e-6 && cy + k * b.bottom <= vis + 1e-6);
      });
      if (off.length) lines.push(`  ${name} RULE3 off=${off.map((b) => b.id).join('')}`);
    }
    const gap = seatGap(n, o);
    const em = benchEm(o, { width, height }, gap, 50, false);
    const fillOf = (f: typeof wide, v: Viewport) => {
      const bs = benchesOf(seats, v);
      const xs = bs.flatMap((b) => [50 + f.x + f.z * (b.at.x - 50) - labelScale(f.z) * b.left, 50 + f.x + f.z * (b.at.x - 50) + labelScale(f.z) * b.right]);
      const ys = bs.flatMap((b) => [50 + f.y + f.z * (b.at.y - 50) - labelScale(f.z) * b.top, 50 + f.y + f.z * (b.at.y - 50) + labelScale(f.z) * b.bottom]);
      return `x[${Math.min(...xs).toFixed(0)},${Math.max(...xs).toFixed(0)}] y[${Math.min(...ys).toFixed(0)},${Math.max(...ys).toFixed(0)}]`;
    };
    lines.push(`   wide fill ${fillOf(wide, vp(0))}  gameover fill ${fillOf(go, vp(covers.gameOver, true))} vis=${(100 * (1 - covers.gameOver)).toFixed(0)}`);
    lines.push(`n=${n} wide z=${wide.z.toFixed(2)} (${wide.x.toFixed(1)},${wide.y.toFixed(1)}) benchW@y50=${(5 * em * labelScale(wide.z)).toFixed(0)}px you=${(5 * benchEm(o, { width, height }, gap, 83, true) * labelScale(wide.z)).toFixed(0)}px | gameover z=${go.z.toFixed(2)} y=${go.y.toFixed(1)}`);
    const keeps = [['a'], ...ids.slice(1).map((b) => ['a', b]), ...ids.slice(1, -1).map((b, i) => ['a', b, ids[i + 2]!])];
    for (const cover of [0, covers.turn, claims]) for (const keep of keeps) {
      const targets: [ShotTarget, number][] = [[{ kind: 'deck' }, Z.deck], ...keep.map((id): [ShotTarget, number] => [{ kind: 'seat', id }, Z.seat])];
      if (keep[1] && keep[2]) targets.push([{ kind: 'pair', a: keep[1], b: keep[2] }, Z.pairMax]);
      for (const [target, zoom] of targets) for (const drift of [false, true]) {
        const s = shot(target, zoom, { keep, drift });
        const v = vp(cover);
        const f = framingFor(s, seats, v);
        total++;
        minZ = Math.min(minZ, f.z);
        const vis = 100 * (1 - cover);
        const benches = benchesOf(seats, v);
        const growths = drift ? [1, 1 + DRIFT] : [1];
        for (const b of benches) {
          const xs: number[] = [], ys: number[] = [];
          for (const g of growths) {
            const at = (p: number, t: number, f0: number) => { const q = (u: number) => 50 + t + f.z * (u - 50); return q(f0) + g * (q(p) - q(f0)); };
            const cx = at(b.at.x, f.x, f.focus.x), cy = at(b.at.y, f.y, f.focus.y);
            const k = g * labelScale(f.z);
            xs.push(cx - k * b.left, cx + k * b.right); ys.push(cy - k * b.top, cy + k * b.bottom);
          }
          const [l, r, t, bt] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
          const e = 1e-6;
          const rx = (rail / width) * 100, ty = (top / height) * 100;
          const out = r <= -rx + e || l >= 100 + rx - e || bt <= -ty + e || t >= vis - e;
          const inside = l >= -e && r <= 100 + e && t >= -e;
          if (!out && !inside) { bad2++; if (bad2 < 4) lines.push(`  RULE2 n=${n} cover=${cover} keep=${keep} ${JSON.stringify(target)} drift=${drift} z=${f.z.toFixed(2)} ${b.id} [${l.toFixed(1)},${r.toFixed(1)}]x[${t.toFixed(1)},${bt.toFixed(1)}]`); }
          if ((drift || keep.includes(b.id)) && !(l >= -e && r <= 100 + e && t >= -e && bt <= vis + e)) { badKeep++; if (badKeep < 4) lines.push(`  KEEP n=${n} cover=${cover} keep=${keep} ${JSON.stringify(target)} drift=${drift} z=${f.z.toFixed(2)} ${b.id}`); }
        }
        for (const g of growths) {
          const sTop = (-top / height) * 100;
          const atF = 50 + f.y + f.z * (f.focus.y - 50);
          const world = f.focus.y + (sTop - atF) / (g * f.z);
          worstFog = Math.min(worstFog, world);
          if (world < FOG_TOP - 1e-6) { fogBad++; if (fogBad < 3) lines.push(`  FOG world=${world.toFixed(1)} n=${n} cover=${cover} ${JSON.stringify(target)}`); }
        }
      }
    }
  }
  console.log(`== ${label} box ${width}x${height} cases=${total} rule2=${bad2} keep=${badKeep} fog=${fogBad} worstTop=${worstFog.toFixed(1)} minZ=${minZ.toFixed(2)}`);
  console.log(lines.join('\n'));
}
