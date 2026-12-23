import { defineConfig, devices } from '@playwright/test'

const port = 5199

/**
 * Browser smoke tests: they play the real app in Chromium, on the dev server
 * except where a test says otherwise.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  timeout: 60_000,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${port}`,
    viewport: { width: 1280, height: 800 },
  },
  webServer: [
    {
      command: `npm run dev -- --port ${port} --strictPort`,
      url: `http://localhost:${port}`,
      reuseExistingServer: true,
    },
    {
      // The production build, for the tests that need it (`smoke.e2e.ts`).
      // Never reused: an older build would pass or fail for the wrong reason.
      command: 'npm run build && npm run preview -- --port 5198 --strictPort',
      url: 'http://localhost:5198',
      reuseExistingServer: false,
    },
  ],
})
