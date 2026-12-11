import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Z } from '../../../../../features/game/utils/camera.ts';
import { cueLayout } from '../../../../../features/game/utils/cueLayout.ts';
import { seat, WIDE, caseOf, frame } from '../../../../helpers/framingCases.ts';
import { SCREENS } from '../../../../helpers/screens.ts';
import { shotOf } from '../../../../helpers/shots.ts';

const box = { width: 1000, height: 600 };
const flat = { x: 0, y: 0, z: 1 };

test('cueLayout: a whole-room shot puts the cue where the table middle lands', () => {
  const shot = shotOf(WIDE, Z.wide);
  const { top } = cueLayout({
    shot,
    framing: { x: 0, y: -10, z: 1.2 },
    cover: 0,
    box,
    actorAt: null,
  });
  assert.equal(top, 0.4 * box.height - 0.025 * box.height);
});

test('cueLayout: a close shot rides the top of what shows, clear of the tray', () => {
  const shot = shotOf(seat('b'), Z.seat);
  const { top } = cueLayout({ shot, framing: flat, cover: 0.4, box, actorAt: null });
  assert.ok(top < 80, `top=${top}`);
  const low = cueLayout({
    shot: shotOf(WIDE, Z.wide),
    framing: { x: 0, y: 40, z: 1 },
    cover: 0.4,
    box,
    actorAt: null,
  });
  assert.ok(low.top <= box.height * 0.6 - 64, `top=${low.top} ends under the tray`);
});

test('cueLayout: the compass points at the player the table waits on', () => {
  const shot = shotOf(WIDE, Z.wide);
  const at = (x: number, y: number) =>
    cueLayout({ shot, framing: flat, cover: 0, box, actorAt: { x, y } }).angle;
  assert.ok(Math.abs(at(90, 50)! - 0) < 3, 'right');
  assert.ok(Math.abs(at(50, 95)! - 90) < 1, 'below');
  assert.ok(Math.abs(Math.abs(at(10, 50)!) - 180) < 3, 'left');
});

test('cueLayout: no arrow for nobody, or for a player the cue already sits on', () => {
  const shot = shotOf(WIDE, Z.wide);
  assert.equal(cueLayout({ shot, framing: flat, cover: 0, box, actorAt: null }).angle, null);
  assert.equal(
    cueLayout({ shot, framing: flat, cover: 0, box, actorAt: { x: 52, y: 52 } }).angle,
    null,
  );
});

test('cueLayout: in every real wide frame the cue stays inside the box, centred on the table', () => {
  for (const screen of SCREENS) {
    for (const n of [5, 6, 10]) {
      const c = caseOf(screen, n, 0, shotOf(WIDE, Z.wide));
      const f = frame(c);
      const size = { width: c.viewport.width, height: c.viewport.height };
      const { top } = cueLayout({ shot: c.shot, framing: f, cover: 0, box: size, actorAt: null });
      assert.ok(top >= 64 && top <= size.height - 64, `${c.label}: top=${top}`);
    }
  }
});
