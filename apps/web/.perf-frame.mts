import { Z, type Shot } from './features/game/utils/camera.ts';
import { framingFor } from './features/game/utils/framing.ts';
import { seatMap } from './features/game/utils/seats.ts';
const players = Array.from({ length: 10 }, (_, i) => ({ id: String.fromCharCode(97 + i) }));
for (const [o, w, h, cover] of [['portrait', 320, 637, 0.5], ['landscape', 787, 196, 0.42]] as const) {
  const seats = seatMap(players, 'a', o);
  const s: Shot = { key: 'k', target: { kind: 'seat', id: 'f' }, zoom: Z.seat, drift: false, grade: 'none', fromMoment: false, keep: ['a', 'f'] } as Shot;
  const t = performance.now();
  for (let i = 0; i < 500; i++) framingFor(s, seats, { orientation: o, cover, width: w, height: h, above: 56 });
  console.log(o, w, h, ((performance.now() - t) / 500).toFixed(3), 'ms/call');
}
