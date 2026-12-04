import { expect, test, type Locator } from '@playwright/test';
import { openPhone, playUntil, startGame } from '../helpers/players';

const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];

test('after a session, officers tap a claim chip and it lands in the game log', async ({
  browser,
}) => {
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
  const label = (await chip.textContent())?.trim() ?? '';
  await chip.click();

  await expect(chips!).toHaveCount(0);
  await expect(chips!.page().getByRole('region', { name: 'Game log' })).toContainText(
    new RegExp(`claims ${label.replace(/\s+/g, '\\s+')} as (President|Chancellor)`),
  );
});
