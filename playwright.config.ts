import { defineConfig } from '@playwright/test'

const url = 'http://127.0.0.1:4339'
export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: url,
    channel: 'chrome',
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4339 --ignore-lock',
    url,
    env: { ASTRO_TELEMETRY_DISABLED: '1' },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 820 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true } },
  ],
})
