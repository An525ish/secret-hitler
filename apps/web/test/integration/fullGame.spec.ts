import { expect, test, type Page } from '@playwright/test';
import {
  WINNER,
  createRoom,
  joinRoom,
  openPhone,
  playUntil,
  skipTutorial,
} from '../helpers/players';

const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];
const ROLE_CARD = /^Your role: (Liberal|Fascist|Hitler)$/;

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`five phones play a full game from the lobby to a winner (motion: ${reducedMotion})`, async ({
    browser,
  }) => {
    const phones = await Promise.all(NAMES.map(() => openPhone(browser, { reducedMotion })));
    const [host, ...guests] = phones as [Page, ...Page[]];

    const url = await createRoom(host, NAMES[0]!);
    for (const [i, phone] of guests.entries()) await joinRoom(phone, url, NAMES[i + 1]!);
    await expect(host.getByText('5 players in')).toBeVisible();
    await host.getByRole('button', { name: 'Start game' }).click();

    for (const phone of phones) {
      await skipTutorial(phone);
      const dialog = phone.getByRole('dialog', { name: 'Your role' });
      await expect(dialog).toBeVisible();
      const card = dialog.getByRole('img', { name: ROLE_CARD });
      await expect(card, 'role stays hidden until held').toHaveCount(0);

      const cover = dialog.getByRole('button', { name: 'Hold to see your role' });
      await cover.focus();
      await phone.keyboard.down(' ');
      await expect(card).toBeVisible();
      await phone.keyboard.up(' ');
      await expect(card, 'role hides again on release').toHaveCount(0);
      await dialog.getByRole('button', { name: 'Close' }).click();
    }

    await playUntil(phones, () => host.getByRole('heading', { name: WINNER }).isVisible());

    const go = host.getByRole('button', { name: 'Continue', exact: true });
    await expect(go, 'the win plays as a big moment').toBeVisible({ timeout: 15_000 });
    await expect(go, 'keyboard players land on Continue').toBeFocused();
    await go.click();
    await expect(go).toBeHidden();

    for (const phone of phones) {
      await expect(phone.getByRole('heading', { name: WINNER })).toBeVisible();
      const grid = phone.getByRole('list', { name: 'Players' });
      await expect(
        grid.getByText('Hitler', { exact: true }),
        'roles revealed at the end',
      ).toHaveCount(1);
      await expect(phone.getByRole('heading', { name: 'Replay', exact: true })).toBeVisible();
      const replay = phone.getByRole('region', { name: 'Game replay' });
      await expect(replay).toBeVisible();
      await expect(replay.locator('p div'), 'no block inside a paragraph').toHaveCount(0);
    }

    const previous = host.getByRole('button', { name: 'Previous round' });
    await expect(previous, 'the replay starts at the first round').toBeDisabled();
    await host.getByRole('button', { name: 'Next round' }).click();
    await expect(previous, 'Next round moves along the strip').toBeEnabled();

    await host.getByRole('button', { name: 'Back to lobby' }).click();
    for (const phone of phones) {
      await expect(phone.getByRole('heading', { name: /Players/ })).toBeVisible();
    }
  });
}
