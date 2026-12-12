import { expect, test } from '@playwright/test';
import { ADMIN_TOKEN } from '../helpers/admin';
import { createRoom, hold, openPhone } from '../helpers/players';

const TOKEN_FIELD = 'Paste the ADMIN_TOKEN from the server.';

test('a wrong token is turned away and asked for again', async ({ page }) => {
  await page.goto('/admin');
  await page.getByLabel(TOKEN_FIELD).fill('not-the-token-not-the-token-not-it');
  await page.getByRole('button', { name: 'Open panel' }).click();
  await expect(page.getByText(/That token doesn't work/)).toBeVisible();
  await expect(page.getByLabel(TOKEN_FIELD)).toBeVisible();
});

test('the panel shows a live room with its players, and closing it tells the phone', async ({
  browser,
  page,
}) => {
  const phone = await openPhone(browser);
  const code = (await createRoom(phone, 'Ada')).slice(-4);

  await page.goto('/admin');
  await page.getByLabel(TOKEN_FIELD).fill(ADMIN_TOKEN);
  await page.getByRole('button', { name: 'Open panel' }).click();

  await expect(page.getByRole('heading', { name: 'Admin', level: 1 })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Players online/ })).toBeVisible();
  const room = page.getByRole('listitem', { name: `Room ${code}` });
  await expect(room).toContainText('Ada');
  await expect(room).toContainText('Lobby');

  await hold(page, room.getByRole('button', { name: `Close ${code}` }), 1500);
  await expect(phone.getByRole('heading', { name: 'Room closed' })).toBeVisible();
  await expect(room).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Admin', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Lock' }).click();
  await expect(page.getByLabel(TOKEN_FIELD)).toBeVisible();
});
