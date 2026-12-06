// Throwaway: gallery shots for the cards and rails. Delete after use; never git add.
import { chromium } from '@playwright/test';

const OUT = '/tmp/hud-shots';
const TAG = process.env.TAG ?? 'v1';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 448, height: 900 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 300)));
await page.goto('http://localhost:3000/dev/ui');
await page.addStyleTag({ content: 'section ~ div[class*="fixed"], .fixed { display: none !important; }' });
for (const [title, name] of [
  ['Cards', 'cards'],
  ['Policy rails', 'rails'],
] as const) {
  const h = page.getByRole('heading', { name: title, exact: true });
  await h.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.locator('section', { has: h }).first().screenshot({ path: `${OUT}/polish-gallery-${name}-${TAG}.png` });
}
// Close-ups of single pieces, for detail.
const lg = page.locator('section', { has: page.getByRole('heading', { name: 'Cards', exact: true }) });
await lg.locator('[role="img"][aria-label="Liberal policy"]').nth(3).screenshot({ path: `${OUT}/polish-card-lib-lg-${TAG}.png` });
await lg.locator('[role="img"][aria-label="Fascist policy"]').nth(3).screenshot({ path: `${OUT}/polish-card-fas-lg-${TAG}.png` });
await lg.locator('[role="img"][aria-label="Face-down policy"]').nth(3).screenshot({ path: `${OUT}/polish-card-back-lg-${TAG}.png` });
const rails = page.locator('section', { has: page.getByRole('heading', { name: 'Policy rails' }) });
const figs = rails.locator('figure');
for (const [fig, idx, name] of [
  [0, 2, 'phone-veto'],
  [0, 1, 'phone-mid'],
  [1, 4, 'pixel-fwin'],
  [2, 1, 'desk-mid'],
  [2, 2, 'desk-veto'],
] as const) {
  const pair = figs.nth(fig).locator('div.flex.items-center.gap-2').nth(idx);
  await pair.scrollIntoViewIfNeeded();
  await pair.screenshot({ path: `${OUT}/polish-rail-${name}-${TAG}.png` });
}
await browser.close();
