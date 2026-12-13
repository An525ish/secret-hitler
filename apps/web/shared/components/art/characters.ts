/**
 * One poster character per avatar slot. Shape is the main identifier; hue is a secondary cue.
 * `crown` is how far down the drawing the top of the head or hat sits, as a share of its height:
 * what sits over a head (the Host band) rests there, so it hugs every hat at any size.
 */
export const CHARACTERS = [
  { id: 'round-glasses', label: 'Round glasses', hue: 0, crown: 0.21 },
  { id: 'fedora', label: 'Fedora', hue: 150, crown: 0.09 },
  { id: 'cloche-hat', label: 'Cloche hat', hue: 300, crown: 0.17 },
  { id: 'bowler', label: 'Bowler', hue: 90, crown: 0.12 },
  { id: 'flat-cap', label: 'Flat cap', hue: 240, crown: 0.18 },
  { id: 'beret', label: 'Beret', hue: 30, crown: 0.12 },
  { id: 'pillbox-veil', label: 'Pillbox veil', hue: 180, crown: 0.11 },
  { id: 'bow-tie', label: 'Bow tie', hue: 330, crown: 0.2 },
  { id: 'headscarf', label: 'Headscarf', hue: 120, crown: 0.07 },
  { id: 'newsboy-cap', label: 'Newsboy cap', hue: 270, crown: 0.1 },
  { id: 'pipe-and-tweed', label: 'Pipe and tweed', hue: 60, crown: 0.25 },
  { id: 'pearl-necklace', label: 'Pearl necklace', hue: 210, crown: 0.2 },
] as const satisfies readonly { id: string; label: string; hue: number; crown: number }[];

export type CharacterInfo = (typeof CHARACTERS)[number];
