import type { Power } from '@secret-hitler/core';
import type { Glyph } from './Emblem';
import { FlatInsignia } from './Insignia';

type Props = { className?: string };

function PeekGlyph({ className }: Props) {
  return <FlatInsignia name="peek" className={className} />;
}

function InvestigateGlyph({ className }: Props) {
  return <FlatInsignia name="investigate" className={className} />;
}

function SpecialElectionGlyph({ className }: Props) {
  return <FlatInsignia name="specialElection" className={className} />;
}

function ExecutionGlyph({ className }: Props) {
  return <FlatInsignia name="execution" className={className} />;
}

/** Each power's rail insignia, flat, as a text-sized glyph: the same shapes everywhere. */
export const POWER_GLYPH: Record<Power, Glyph> = {
  peek: PeekGlyph,
  investigate: InvestigateGlyph,
  specialElection: SpecialElectionGlyph,
  execution: ExecutionGlyph,
};
