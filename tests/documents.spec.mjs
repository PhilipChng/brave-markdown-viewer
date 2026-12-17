import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { test, expect, control, paste } from './fixtures.mjs';

const git = 'https://raw.githubusercontent.com/example/project/main/';
const contentSecurityPolicy = "default-src 'none'; style-src 'unsafe-inline'; sandbox";

test('direct local files keep relative links, images, Unicode and the original URL', async ({
  page,
}, info) => {
  const file = info.outputPath('旅行 notes.md');
  const img = info.outputPath('image.svg');
  const next = info.outputPath('next.md');
  await writeFile(img, '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="15"></svg>');
  await writeFile(next, '# Arrival');
  await writeFile(file, '# 出发\n\n[Next](./next.md)\n\n![Postcard](image.svg)');
  const url = pathToFileURL(file).href;
  await page.goto(url);
  await expect(page).toHaveURL(url);
  await expect(page).toHaveTitle('旅行 notes.md — Markshore');
  await expect(page.getByRole('heading', { name: '出发' })).toBeVisible();
  await expect
    .poll(() => page.getByRole('img', { name: 'Postcard' }).evaluate((img) => img.naturalWidth))
    .toBe(30);
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'Arrival' })).toBeVisible();
});

test('a raw document renders in place with query strings, fragments and no duplicate fetch', async ({
  page,
  reader,
}) => {
  const url = git + 'guide.MD?raw=1';
  let visits = 0;
  await page.route(git + '**', (route) => {
    visits++;
    return route.fulfill({
      contentType: 'text/plain; charset=utf-8',
      headers: { 'content-security-policy': contentSecurityPolicy },
      body:
        '# Notes\n\n' +
        'Paragraph here.\n\n'.repeat(35) +
        '## Anchor\n\n[Related](other.md)\n\n![Test](external.png)\n\n' +
        'End.\n\n'.repeat(25),
    });
  });
  await page.goto(url + '#anchor');
  const heading = page.getByRole('heading', { name: 'Anchor' });
  await expect(heading).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Related' })).toHaveAttribute(
    'href',
    git + 'other.md',
  );
  await expect(page.getByRole('link', { name: 'Test' })).toHaveAttribute(
    'href',
    git + 'external.png',
  );
  expect(visits).toBe(1);
  await control(page, 'Print document').click();
  await expect(page.getByText(/to print or save as PDF/)).toBeVisible();
  await page.keyboard.press('Escape');
  await control(page, 'Source').click();
  await expect(page.locator('.source pre')).toContainText('# Notes');
  const opened = reader.context.waitForEvent('page');
  await control(page, 'Open').click();
  const standalone = await opened;
  try {
    await expect(standalone).toHaveURL(reader.url);
    await expect(control(standalone, 'Open file')).toBeVisible();
  } finally {
    await standalone.close();
  }
});

test('HTML, unrelated text, misleading query strings and frames remain untouched', async ({
  page,
}) => {
  const cases = [
    [git + 'view.md', 'text/html', '<pre># Native HTML</pre>'],
    [git + 'index.txt?name=file.md', 'text/plain', '# Another file'],
    [git + 'view.mdx', 'text/plain', '# A different format'],
    ['https://other.example/notes.md', 'text/markdown', '# No automatic site access'],
  ];
  for (const [url, contentType, body] of cases) {
    await page.route(url, (route) => route.fulfill({ contentType, body }));
    await page.goto(url);
    await expect(page.locator('body')).not.toHaveAttribute('data-markshore');
    await expect(page.locator('body')).toContainText('#');
    await expect(page.getByRole('article')).toHaveCount(0);
  }
  await page.route(git + 'iframe.md', (route) =>
    route.fulfill({ contentType: 'text/markdown', body: '# An iframe' }),
  );
  await page.goto(git + 'view.md');
  await page.evaluate((src) => {
    const frame = document.createElement('iframe');
    frame.src = src;
    document.body.append(frame);
  }, git + 'iframe.md');
  await expect(page.frameLocator('iframe').locator('pre')).toHaveText('# An iframe');
});

test('HTML formatting is sanitized and external images wait for an explicit click', async ({
  page,
}) => {
  const requests = [];
  await page.route('https://images.example/**', (route) => {
    requests.push(route.request().url());
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"></svg>',
    });
  });
  await paste(
    page,
    [
      '# Article',
      '',
      '<details><summary>More</summary><kbd>Ctrl</kbd></details>',
      '',
      '<style>body { color: red }</style>',
      '<script>window.unwanted = true</script>',
      '',
      '<img src="https://images.example/from-html.png" alt="HTML" onload="window.unwanted=true">',
      '',
      '![Markdown](https://images.example/from-markdown.png)',
      '',
      '[![Badge](https://images.example/badge.svg)](https://docs.example/guide)',
      '',
      '[Disabled link](javascript:void(0))',
      '',
      '<div class="toolbar">An ordinary text block</div>',
    ].join('\n'),
  );
  await page.getByText('More', { exact: true }).click();
  await expect(page.locator('article kbd')).toHaveText('Ctrl');
  await expect(
    page.locator(
      'article script, article style, article [onload], article .toolbar, article a[href^="javascript:"]',
    ),
  ).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Badge' })).toHaveAttribute(
    'href',
    'https://docs.example/guide',
  );
  await expect(page.getByRole('link', { name: 'Badge' })).toHaveAttribute('rel', /noreferrer/);
  const prompts = control(page, 'Load image from images.example');
  await expect(prompts).toHaveCount(2);
  expect(requests).toEqual([]);
  await prompts.filter({ hasText: 'Markdown' }).click();
  await expect
    .poll(() => page.getByRole('img', { name: 'Markdown' }).evaluate((el) => el.naturalWidth))
    .toBe(32);
  expect(requests).toEqual(['https://images.example/from-markdown.png']);
  expect(await page.evaluate(() => window.unwanted)).toBeUndefined();
});

test('file settings lead to this installation in the browser settings', async ({
  page,
  reader,
}) => {
  await control(page, 'Read example').click();
  await control(page, 'Open').click();
  const opened = reader.context.waitForEvent('page');
  await control(page, 'File access settings').click();
  const settings = await opened;
  try {
    const id = new URL(reader.url).hostname;
    await expect
      .poll(() => settings.url())
      .toMatch(new RegExp('^(chrome|brave)://extensions/\\?id=' + id + '$'));
  } finally {
    await settings.close();
  }
});
