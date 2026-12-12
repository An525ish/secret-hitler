import { expect, test } from '@playwright/test';

test('an unknown page says so and leads back to the start', async ({ page }) => {
  const response = await page.goto('/nope');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to start' }).click();
  await expect(page.getByRole('button', { name: 'Create room' })).toBeVisible();
});

test('the 404 hand turns up a new excuse each time', async ({ page }) => {
  await page.goto('/nope');
  const card = page.getByRole('button', { name: 'Turn over the face-down card' });
  const line = page.getByRole('status');
  await expect(line).toHaveText('The President drew three cards. None of them is this page.');

  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(line).toHaveText('Missing. Last seen at this link.');

  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await card.click();
  await expect(line).toHaveText("Vetoed. The Chancellor didn't want it either.");
});
