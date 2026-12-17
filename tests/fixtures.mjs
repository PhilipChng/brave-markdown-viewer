import { test as base, expect } from '@playwright/test';
import { launchReader } from '../scripts/browser.mjs';

export { expect };
export const test = base.extend({
  reader: [
    async ({}, use) => {
      const reader = await launchReader({
        viewport: { width: 1280, height: 800 },
        colorScheme: 'light',
      });
      try {
        await use(reader);
      } finally {
        await reader.context.close();
      }
    },
    { scope: 'worker' },
  ],

  page: async ({ reader }, use) => {
    const page = await reader.context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(reader.url);
    await page.getByRole('button', { name: 'Open file', exact: true }).waitFor();
    await page.evaluate(() => chrome.storage.local.clear());
    try {
      await use(page);
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  },
});

export function control(page, name) {
  return page.getByRole('button', { name, exact: true });
}

export async function paste(page, text) {
  await control(page, 'Paste Markdown').click();
  await page.getByRole('textbox', { name: 'Markdown' }).fill(text);
  await control(page, 'Open in reader').click();
  await expect(page.getByRole('article')).toBeVisible();
}

export async function pick(page, name, source) {
  const choosing = page.waitForEvent('filechooser');
  await control(page, 'Open file').click();
  const picker = await choosing;
  await picker.setFiles({
    name,
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(source),
  });
}
