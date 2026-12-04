import { expect, test, type Page } from '@playwright/test';
import { createRoom, joinRoom, openPhone } from '../helpers/players';

const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];

test('the first-game tutorial shows once, then never again on that phone', async ({ browser }) => {
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  const [host, ...guests] = phones as [Page, ...Page[]];
  const url = await createRoom(host, NAMES[0]!);
  for (const [i, phone] of guests.entries()) await joinRoom(phone, url, NAMES[i + 1]!);
  await host.getByRole('button', { name: 'Start game' }).click();

  const tutorial = host.getByRole('dialog', { name: 'Find Hitler' });
  await expect(tutorial).toBeVisible();
  await expect(host.getByRole('dialog', { name: 'Your role' }), 'role waits').toBeHidden();

  for (let step = 0; step < 4; step++) await host.getByRole('button', { name: 'Next' }).click();
  await expect(host.getByRole('dialog', { name: 'Say what you saw' })).toBeVisible();
  await host.getByRole('button', { name: "Let's play" }).click();
  await expect(host.getByRole('dialog', { name: 'Your role' }), 'then the role').toBeVisible();

  await host.reload();
  await expect(host.getByRole('dialog', { name: 'Your role' })).toBeVisible();
  await expect(host.getByRole('dialog', { name: 'Find Hitler' }), 'remembered').toBeHidden();

  const guest = guests[0]!;
  await expect(guest.getByRole('dialog', { name: 'Find Hitler' }), 'per phone').toBeVisible();
  await guest.getByRole('button', { name: 'Skip tutorial' }).click();
  await guest.reload();
  await expect(guest.getByRole('dialog', { name: 'Your role' })).toBeVisible();
  await expect(guest.getByRole('dialog', { name: 'Find Hitler' }), 'skip counts').toBeHidden();
});
