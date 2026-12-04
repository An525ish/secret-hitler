/** One poster character per avatar slot. Shape is the main identifier; hue is a secondary cue. */
export const CHARACTERS = [
  { id: 'round-glasses', label: 'Round glasses', hue: 0 },
  { id: 'fedora', label: 'Fedora', hue: 150 },
  { id: 'cloche-hat', label: 'Cloche hat', hue: 300 },
  { id: 'bowler', label: 'Bowler', hue: 90 },
  { id: 'flat-cap', label: 'Flat cap', hue: 240 },
  { id: 'beret', label: 'Beret', hue: 30 },
  { id: 'pillbox-veil', label: 'Pillbox veil', hue: 180 },
  { id: 'bow-tie', label: 'Bow tie', hue: 330 },
  { id: 'headscarf', label: 'Headscarf', hue: 120 },
  { id: 'newsboy-cap', label: 'Newsboy cap', hue: 270 },
  { id: 'pipe-and-tweed', label: 'Pipe and tweed', hue: 60 },
  { id: 'pearl-necklace', label: 'Pearl necklace', hue: 210 },
] as const satisfies readonly { id: string; label: string; hue: number }[];

export type CharacterInfo = (typeof CHARACTERS)[number];
