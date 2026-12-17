import { chromium } from '@playwright/test';
import { resolve } from 'node:path';

export async function launchReader(options = {}) {
  const extension = resolve(process.env.EXTENSION_PATH ?? 'dist');
  const context = await chromium.launchPersistentContext('', {
    channel: process.env.BROWSER_PATH ? undefined : 'chromium',
    executablePath: process.env.BROWSER_PATH,
    headless: true,
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      '--no-first-run',
      '--disable-component-update',
    ],
    ...options,
  });
  const isReader = (worker) =>
    worker.url().endsWith('/background.js') && worker.url().startsWith('chrome-extension://');
  const worker =
    context.serviceWorkers().find(isReader) ??
    (await context.waitForEvent('serviceworker', { predicate: isReader, timeout: 12_000 }));
  const url = new URL('reader.html', worker.url()).href;
  return { context, worker, url };
}
