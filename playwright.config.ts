import { defineConfig, devices } from '@playwright/test';

/**
 * Runs against a local production server by default, or against any deployment
 * when BASE_URL is set (the capy-web validate script and the E2E workflow do this).
 * Protected Vercel previews need VERCEL_AUTOMATION_BYPASS_SECRET.
 */
const baseURL = process.env.BASE_URL ?? 'http://localhost:3100';
const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    // The site dates puzzles by the player's time zone (the cg_tz cookie, else
    // Vercel's IP guess). Pinning both to UTC keeps every run on the same day
    // and stops TimeZoneSync from re-rendering pages mid-test.
    timezoneId: 'UTC',
    // Pop-in animations would otherwise be sampled half-faded by axe.
    reducedMotion: 'reduce',
    storageState: {
      cookies: [
        {
          name: 'cg_tz',
          value: 'UTC',
          domain: new URL(baseURL).hostname,
          path: '/',
          expires: -1,
          httpOnly: false,
          secure: false,
          sameSite: 'Lax',
        },
      ],
      origins: [],
    },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    extraHTTPHeaders: bypassSecret
      ? { 'x-vercel-protection-bypass': bypassSecret, 'x-vercel-set-bypass-cookie': 'true' }
      : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'pnpm start --port 3100',
        url: baseURL,
        reuseExistingServer: !isCI,
        timeout: 120_000,
      },
});
