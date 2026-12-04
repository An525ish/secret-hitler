import { expect, test } from '@playwright/test';

test('an unknown page says so and leads back to the start', async ({ page }) => {
  const response = await page.goto('/nope');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Nothing here' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to start' }).click();
  await expect(page.getByRole('button', { name: 'Create room' })).toBeVisible();
});
