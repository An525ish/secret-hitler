import {
  CHARACTERS,
  Chamber,
  Character,
  Dove,
  HitlerMark,
  Lamp,
  Lizard,
} from '@/shared/components/art';
import type { Glyph } from '@/shared/components/art';
import { Section } from './Section';

const EMBLEMS: { label: string; Icon: Glyph; text: string; surface: string }[] = [
  { label: 'Liberal', Icon: Dove, text: 'text-liberal', surface: 'surface-liberal' },
  { label: 'Fascist', Icon: Lizard, text: 'text-fascist', surface: 'surface-fascist' },
  { label: 'Hitler', Icon: HitlerMark, text: 'text-hitler', surface: 'surface-hitler' },
];

export function ArtGallery() {
  return (
    <>
      <Section title="Characters">
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {CHARACTERS.map((c, i) => (
            <li key={c.id} className="flex flex-col items-center gap-1 text-center">
              <span className="overflow-hidden rounded-full border-2 border-paper/80 bg-ink-800">
                <Character avatar={i} className="size-20" />
              </span>
              <span className="text-xs text-paper-muted">{c.label}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          {CHARACTERS.map((c, i) => (
            <span
              key={c.id}
              className="overflow-hidden rounded-full border border-paper/60 bg-ink-800"
            >
              <Character avatar={i} className="size-8" />
            </span>
          ))}
        </div>
      </Section>

      <Section title="Emblems">
        <div className="grid grid-cols-3 gap-3">
          {EMBLEMS.map(({ label, Icon, text, surface }) => (
            <div key={label} className="flex flex-col items-center gap-2">
              <Icon className={`size-16 ${text}`} />
              <span className={`font-display text-sm tracking-wide uppercase ${text}`}>
                {label}
              </span>
              <span className={`grid size-20 place-items-center rounded-card ${surface}`}>
                <Icon className="size-12 text-paper" />
              </span>
              <span className={`flex items-end gap-2 ${text}`}>
                <Icon className="size-4" />
                <Icon className="size-6" />
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Lamp">
        <Lamp className="mx-auto w-40" />
      </Section>

      <Section title="Chamber">
        <Chamber
          benches={[
            { avatar: 0, name: 'Sam' },
            { avatar: 1, name: 'Alex', away: true },
            { avatar: 3, name: 'Priya' },
            null,
            null,
            null,
            null,
            null,
            null,
          ]}
          seat={{ avatar: 2, name: 'Grace' }}
          className="aspect-video w-full"
        />
        <Chamber
          benches={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((avatar) => ({ avatar }))}
          seat={{ avatar: null, name: 'Your seat' }}
          className="mx-auto aspect-[3/2] w-full max-w-sm"
        />
      </Section>
    </>
  );
}
