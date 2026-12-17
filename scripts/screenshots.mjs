import { mkdir } from 'node:fs/promises';
import { launchReader } from './browser.mjs';

await mkdir('docs/images', { recursive: true });
const { context, url } = await launchReader({
  colorScheme: 'light',
  viewport: { width: 1320, height: 832 },
  deviceScaleFactor: 1,
});

try {
  const page = await context.newPage();
  const button = (name) => page.getByRole('button', { name, exact: true });
  async function capture(name) {
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `docs/images/${name}.png`, animations: 'disabled' });
  }
  await page.goto(url);
  await button('Read example').click();
  await page.locator('article img').evaluate((img) => img.decode());
  await capture('reader');
  await button('Reading preferences').click();
  await button('Dark').click();
  await page.mouse.click(8, 8);
  await capture('reader-dark');
  const calculation = page.getByRole('link', { name: 'A little calculation' });
  await calculation.click();
  await page
    .locator('nav a[aria-current="location"]')
    .filter({ hasText: 'A little calculation' })
    .waitFor();
  await capture('code');
} finally {
  await context.close();
}
