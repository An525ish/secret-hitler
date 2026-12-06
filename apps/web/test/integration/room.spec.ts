import { expect, test } from '@playwright/test';
import { createRoom, joinRoom, openPhone } from '../helpers/players';

test('a refresh keeps your seat instead of adding a second one', async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const url = await createRoom(host, 'Ada');
  await joinRoom(guest, url, 'Ben');

  await guest.reload();
  await expect(guest.getByRole('heading', { name: /Players/ })).toBeVisible();
  await expect(host.getByRole('heading', { name: /Players/ })).toContainText('2/10');
  await expect(host.getByRole('listitem').getByText('Ben', { exact: true })).toHaveCount(1);
});

test('the host can kick a player, who is told why', async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const url = await createRoom(host, 'Ada');
  await joinRoom(guest, url, 'Ben');

  await host.getByRole('button', { name: 'Kick Ben' }).click();
  await host.getByRole('dialog').getByRole('button', { name: 'Kick', exact: true }).click();
  await expect(guest.getByRole('heading', { name: 'Removed' })).toBeVisible();
  await expect(host.getByRole('heading', { name: /Players/ })).toContainText('1/10');
});

test('a wrong code says so and offers a way back', async ({ browser }) => {
  const phone = await openPhone(browser);
  await phone.goto('/');
  await phone.getByLabel('Your name').fill('Ada');
  await phone.getByText('Join a game').click();
  await phone.getByLabel('Room code').fill('ZZZZ');
  await phone.getByRole('button', { name: 'Join room' }).click();
  await expect(phone.getByText('Room not found. Check the code.')).toBeVisible();
  await phone.getByRole('button', { name: 'Back home' }).click();
  await expect(phone.getByLabel('Room code')).toHaveValue('ZZZZ');
  await expect(phone.getByRole('button', { name: 'Join room' })).toBeVisible();
});

test('an empty name is caught before anything is sent', async ({ browser }) => {
  const phone = await openPhone(browser);
  await phone.goto('/');
  await phone.getByRole('button', { name: 'Create room' }).click();
  await expect(phone.getByText('Add your name first.')).toBeVisible();
  await expect(phone).toHaveURL(/\/$/);
});
