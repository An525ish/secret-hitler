import type { CSSProperties } from 'react';
import { CENTER, FLOOR, PILES } from '../../utils/seats';
import { pointVars } from './TableObjects';

const CARPET = {
  ...pointVars({ portrait: CENTER, landscape: CENTER }),
  '--rx-p': FLOOR.portrait.rx,
  '--ry-p': FLOOR.portrait.ry,
  '--rx-l': FLOOR.landscape.rx,
  '--ry-l': FLOOR.landscape.ry,
} as CSSProperties;

const ROSTRUM = pointVars({ portrait: PILES.portrait.lamp, landscape: PILES.landscape.lamp });

/**
 * The chamber in session, the lobby's room drawn flat in stage percents: the checker floor
 * running past every edge of the room, the carpet the benches stand on, and the rays behind
 * the rostrum.
 */
export function ChamberFloor() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="floor-plane" />
      <div style={CARPET} className="seat-at floor-carpet" />
      <div style={ROSTRUM} className="seat-at sunburst [--u:1cqmin]" />
    </div>
  );
}
