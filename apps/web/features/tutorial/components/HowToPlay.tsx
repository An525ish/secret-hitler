import type { ReactNode } from 'react';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{title}</h2>
      {children}
    </section>
  );
}

const LIST = 'flex list-disc flex-col gap-2 pl-5 text-paper-muted marker:text-brass';

/** The rules from docs/GAME_RULES.md, in table-talk words. Static: no client JS. */
export function HowToPlay() {
  return (
    <div className="flex flex-col gap-10">
      <Section title="The goal">
        <p className="text-paper-muted">
          5 to 10 players. Most of you are Liberals. A few are Fascists, and one of them is Hitler.
          Liberals don&apos;t know who anyone is. Fascists know each other.
        </p>
        <ul className={LIST}>
          <li>
            <strong className="text-liberal">Liberals win</strong> by enacting 5 Liberal policies or
            executing Hitler.
          </li>
          <li>
            <strong className="text-fascist">Fascists win</strong> by enacting 6 Fascist policies or
            getting Hitler elected Chancellor once 3 Fascist policies are down.
          </li>
        </ul>
      </Section>

      <Section title="Your role">
        <p className="text-paper-muted">
          Tap the envelope at your seat, then hold the seal to see your card. Let go and it seals
          again, so pass the phone around without worry. In 5 and 6 player games Hitler knows the
          Fascist. In bigger games Hitler knows nobody.
        </p>
      </Section>

      <Section title="Each round">
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-paper-muted marker:text-brass">
          <li>
            The President picks a Chancellor. Last round&apos;s government can&apos;t serve again.
          </li>
          <li>
            Everyone votes Ja! or Nein. Votes flip over together. More than half Ja and they&apos;re
            in.
          </li>
          <li>
            The President draws 3 policies, discards 1, and passes 2. The Chancellor discards 1 and
            enacts the other. Nobody else sees the cards.
          </li>
          <li>Afterwards, say what you saw. You can lie. Everyone else can too.</li>
        </ol>
      </Section>

      <Section title="Failed votes">
        <p className="text-paper-muted">
          Each failed vote moves the election tracker. Three in a row and the top policy goes in on
          its own, with no power.
        </p>
      </Section>

      <Section title="Fascist powers">
        <p className="text-paper-muted">
          Some Fascist policies hand the President a power. Which slots do what depends on the
          player count, and the board shows it.
        </p>
        <ul className={LIST}>
          <li>Investigate: see one player&apos;s party. Hitler shows as Fascist.</li>
          <li>Policy Peek: see the top 3 cards of the deck.</li>
          <li>Special Election: pick the next President.</li>
          <li>Execution: kill a player. If it&apos;s Hitler, Liberals win.</li>
          <li>Veto: after 5 Fascist policies, the Chancellor can ask to throw out both cards.</li>
        </ul>
      </Section>

      <Section title="Credits">
        <p className="text-paper-muted">
          Based on{' '}
          <a
            href="https://www.secrethitler.com"
            className="text-paper underline underline-offset-2"
          >
            Secret Hitler
          </a>{' '}
          by Goat, Wolf &amp; Cabbage, licensed{' '}
          <a
            href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
            className="text-paper underline underline-offset-2"
          >
            CC BY-NC-SA 4.0
          </a>
          . Music from the official Secret Hitler trailer. This app is free and non-commercial. No
          ads, ever.
        </p>
      </Section>
    </div>
  );
}
