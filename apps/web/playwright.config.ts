import { defineConfig } from '@playwright/test';
import { ADMIN_TOKEN } from './test/helpers/admin';

const SERVER_PORT = 4100;
const WEB_PORT = 3100;

/** Smoke-test a deployment: `BASE_URL=https://… npx playwright test fullGame`. No local servers. */
const LIVE_URL = process.env.BASE_URL;

/** Real game server + production web build on their own ports, so a running `npm run dev` is untouched. */
export default defineConfig({
  testDir: 'test/integration',
  workers: 1,
  timeout: 180_000,
  // A stuck page or server can outlive the per-test timeout; the whole run never does.
  globalTimeout: 30 * 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: LIVE_URL ?? `http://localhost:${WEB_PORT}`,
    // ponytail: uses the locally installed Chrome; CI needs `npx playwright install chrome`.
    channel: 'chrome',
    trace: 'retain-on-failure',
    actionTimeout: 10_000,
  },
  webServer: LIVE_URL
    ? []
    : [
        {
          command: 'node ../server/src/index.ts',
          env: {
            PORT: String(SERVER_PORT),
            WEB_ORIGIN: `http://localhost:${WEB_PORT}`,
            ADMIN_TOKEN,
          },
          url: `http://localhost:${SERVER_PORT}/healthz`,
          reuseExistingServer: false,
        },
        {
          command: `next build && next start -p ${WEB_PORT}`,
          env: { NEXT_PUBLIC_SERVER_URL: `http://localhost:${SERVER_PORT}` },
          url: `http://localhost:${WEB_PORT}`,
          reuseExistingServer: false,
          timeout: 180_000,
        },
      ],
});
