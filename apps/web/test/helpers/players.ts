import { devices, expect, type Browser, type Locator, type Page } from '@playwright/test';

/** Each player is a separate phone: own context, own localStorage, own socket. */
export async function openPhone(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ ...devices['Pixel 7'] });
  return context.newPage();
}

export async function createRoom(page: Page, name: string): Promise<string> {
  await page.goto('/');
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Create room' }).click();
  await page.waitForURL(/\/r\/[A-Z]{4}$/);
  return page.url();
}

export async function joinRoom(page: Page, url: string, name: string): Promise<void> {
  await page.goto(url);
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Join room' }).click();
  await expect(page.getByRole('heading', { name: /Players/ })).toBeVisible();
}

/** Press and hold, like a thumb. Keyboard hold drives the same code path as a pointer hold. */
export async function hold(page: Page, target: Locator, ms: number): Promise<void> {
  await target.focus();
  await page.keyboard.down(' ');
  await page.waitForTimeout(ms);
  await page.keyboard.up(' ');
}

/** The action sheet title: what this phone is being asked to do right now. */
export function sheetTitle(page: Page): Locator {
  return page.locator('[data-sheet]').getByRole('heading', { level: 2 });
}
