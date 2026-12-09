import { expect, test, type Locator } from '@playwright/test';
import { openPhone, playUntil, startGame } from '../helpers/players';

const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];

test('after a session, officers tap a claim and it lands in the game log', async ({ browser }) => {
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  await startGame(phones, NAMES);

  let chips: Locator | undefined;
  await playUntil(
    phones,
    async () => {
      for (const phone of phones) {
        const list = phone.getByRole('list', { name: 'Claim what you saw' });
        if (await list.isVisible()) {
          chips = list;
          return true;
        }
      }
      return false;
    },
    { claims: false, maxSteps: 80 },
  );

  const chip = chips!.getByRole('button').first();
  const label = (await chip.getAttribute('aria-label'))?.replace(/^Claim /, '') ?? '';
  await chip.click();

  await expect(chips!).toHaveCount(0);
  // The log draws a claim as a slip and reads it out Liberals first:
  // "2 Fascist, 1 Liberal" is "1 Liberal and 2 Fascist".
  const mixed = /^(\d) Fascist, (\d) Liberal$/.exec(label);
  const spoken = mixed ? `${mixed[2]} Liberal and ${mixed[1]} Fascist` : label;
  const page = chips!.page();
  await page.getByRole('button', { name: /^Game log/ }).click();
  const log = page.getByRole('dialog', { name: 'Game log' });
  await expect(log.getByRole('region', { name: 'Game log' })).toContainText(
    new RegExp(`claims ${spoken.replace(/\s+/g, '\\s+')} as (President|Chancellor)`),
  );
  await log.getByRole('button', { name: 'Close' }).click();
  await expect(log).toBeHidden();
});
