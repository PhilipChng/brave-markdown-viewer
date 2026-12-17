import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  reporter: 'list',
  timeout: 20_000,
  expect: { timeout: 4_000 },
  forbidOnly: !!process.env.CI,
});
