import { test, expect, control, paste, pick } from './fixtures.mjs';

test('the offline example opens with an illustration and a working outline', async ({
  page,
  reader,
}) => {
  await reader.context.setOffline(true);
  try {
    await control(page, 'Read example').click();
    await expect(page.getByRole('heading', { name: 'A morning on the headland' })).toBeVisible();
    await expect
      .poll(() => page.locator('article img').evaluate((image) => image.naturalWidth))
      .toBeGreaterThan(700);
    const heading = page.getByRole('link', { name: 'A little calculation' });
    await heading.click();
    await expect(heading).toHaveAttribute('aria-current', 'location');
    await expect(page).toHaveURL(/#a-little-calculation$/);
    const position = await page.evaluate(() => scrollY);
    expect(position).toBeGreaterThan(0);
    await control(page, 'Reader').click();
    expect(await page.evaluate(() => scrollY)).toBe(position);
    await control(page, 'Reading preferences').click();
    await control(page, 'Dark').click();
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => scrollY)).toBe(position);
    await control(page, 'Source').click();
    await expect(page.locator('.source pre')).toContainText('# A morning on the headland');
    await control(page, 'Reader').click();
    expect(await page.evaluate(() => scrollY)).toBe(position);
    await control(page, 'Back to top').click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  } finally {
    await reader.context.setOffline(false);
  }
});

test('opens the file picker, preserves the source and handles an empty replacement', async ({
  page,
}) => {
  const markdown = '# 工作笔记\n\nHello, **世界**!\n\n~~done~~\n';
  await pick(page, '会议笔记.MD', markdown);
  await expect(page).toHaveTitle('会议笔记.MD — Markshore');
  await expect(page.locator('article strong')).toHaveText('世界');
  await expect(page.locator('article del')).toHaveText('done');
  await control(page, 'Source').click();
  await expect(page.getByRole('article')).toBeHidden();
  expect(await page.locator('.source pre').textContent()).toBe(markdown);
  await control(page, 'Wrap lines').click();
  await expect(control(page, 'Wrap lines')).toHaveAttribute('aria-pressed', 'false');
  await control(page, 'Open').click();
  await pick(page, 'empty.md', '');
  await expect(page.getByText('This file is empty.')).toBeVisible();
  await expect(page.getByRole('navigation')).toBeHidden();
});

test('drag and drop reads one document locally and leaves a bad drop recoverable', async ({
  page,
}) => {
  await pick(page, 'photo.jpg', '\xff\xd8\0JFIF');
  await expect(page.getByRole('alert')).toContainText('Choose a Markdown');
  await page.waitForTimeout(6000);
  await expect(page.getByRole('alert')).toBeVisible();
  const transfer = await page.evaluateHandle(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(['## Ferry times'], 'schedule.markdown', { type: 'text/markdown' }));
    return dt;
  });
  await page.dispatchEvent('body', 'dragenter', { dataTransfer: transfer });
  await expect(page.getByText('Drop a Markdown file to open it')).toBeVisible();
  await page.dispatchEvent('body', 'drop', { dataTransfer: transfer });
  await expect(page.getByRole('heading', { name: 'Ferry times' })).toBeVisible();
  await expect(page.getByRole('alert')).toBeHidden();
});

test('pasted Markdown includes tables, tasks, alerts, footnotes, code and front matter', async ({
  page,
}) => {
  await paste(
    page,
    [
      '---',
      'title: Itinerary',
      '---',
      '',
      '# Packing',
      '',
      '- [x] Bag',
      '- [ ] Keys',
      '',
      '|Stop|Time|',
      '|---|---:|',
      '|Pier|08:00|',
      '',
      '> [!NOTE]',
      '> Board here.',
      '',
      '~~~js',
      'const port = "Pier";',
      '~~~',
      '',
      'Bring cash[^a].',
      '',
      '[^a]: No cash machine.',
    ].join('\n'),
  );
  await page.getByText('Front matter').click();
  await expect(page.getByText('title: Itinerary', { exact: true })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Time' })).toHaveCSS(
    'text-align',
    /^(?:-webkit-)?right$/,
  );
  await expect(page.getByRole('cell', { name: 'Pier' })).toBeVisible();
  const tasks = page.getByRole('checkbox');
  await expect(tasks).toHaveCount(2);
  await expect(tasks.first()).toBeChecked();
  await expect(tasks.last()).toBeDisabled();
  await expect(page.locator('blockquote')).toContainText('Board here.');
  await expect(page.locator('blockquote')).not.toContainText('[!NOTE]');
  await expect(page.locator('pre code span').first()).toHaveText('const');
  await page.getByRole('link', { name: '1', exact: true }).click();
  await expect(page).toHaveURL(/#footnote-a$/);
  await expect(
    page.getByRole('article').getByText('No cash machine.', { exact: false }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Back to reference' }).click();
  await expect(page).toHaveURL(/#footnote-ref-a$/);
});

test('copy buttons put the exact code or document on the clipboard', async ({ page }) => {
  const code = '  let name = "茶";';
  const markdown = '# Sample\n\n~~~ts\n' + code + '\n~~~\n';
  await paste(page, markdown);
  for (const [button, value] of [
    ['Copy code', code],
    ['Copy Markdown', markdown],
  ]) {
    if (button === 'Copy Markdown') await control(page, 'Source').click();
    await control(page, button).click();
    await expect(control(page, button)).toHaveText('Copied');
    await control(page, 'Open').click();
    await control(page, 'Paste Markdown').click();
    const field = page.getByRole('textbox');
    await field.fill('');
    await page.keyboard.press('ControlOrMeta+v');
    await expect(field).toHaveValue(value);
    await page.keyboard.press('Escape');
  }
});

test('the outline disambiguates headings and handles Unicode and punctuation', async ({ page }) => {
  await paste(page, '# 更新\n\n## Release\n\n## Release\n\n## 🍊\n\n## 🍊\n\n[回到顶部](#更新)');
  const links = page.getByRole('navigation').getByRole('link');
  await expect(links).toHaveCount(5);
  await expect(links.nth(1)).toHaveAttribute('href', '#release');
  await expect(links.nth(2)).toHaveAttribute('href', '#release-1');
  const targets = await links.evaluateAll((nodes) =>
    nodes.map((a) => decodeURIComponent(a.hash.slice(1))),
  );
  expect(new Set(targets).size).toBe(5);
  for (const id of targets)
    expect(await page.evaluate((id) => !!document.getElementById(id), id)).toBe(true);
  await links.nth(2).click();
  await expect(links.nth(2)).toHaveAttribute('aria-current', 'location');
  await links.first().click();
  expect(decodeURIComponent(new URL(page.url()).hash)).toBe('#更新');
});

test('preferences persist across tabs without saving the document', async ({ page, reader }) => {
  await paste(page, '# Private document');
  await control(page, 'Reading preferences').click();
  for (const setting of ['Sepia', 'Wide', 'Serif', 'Increase font size'])
    await control(page, setting).click();
  const next = await reader.context.newPage();
  try {
    await next.goto(reader.url);
    await expect(control(next, 'Open file')).toBeVisible();
    await control(next, 'Reading preferences').click();
    for (const setting of ['Sepia', 'Wide', 'Serif'])
      await expect(control(next, setting)).toHaveAttribute('aria-pressed', 'true');
    await expect(next.locator('output')).toHaveText('18 px');
    const saved = await next.evaluate(() => chrome.storage.local.get(null));
    expect(Object.keys(saved)).toEqual(['appearance']);
    expect(JSON.stringify(saved)).not.toContain('Private document');
    await control(next, 'Reset preferences').click();
    await expect(page.locator('output')).toHaveText('17 px');
  } finally {
    await next.close();
  }
});

test('small screens use a dismissible drawer and wide tables scroll within the article', async ({
  page,
}) => {
  await page.setViewportSize({ width: 340, height: 690 });
  await paste(
    page,
    '# Guide\n\n## Names\n\n| A | B |\n|---|---|\n|' +
      'long'.repeat(40) +
      '| Other |\n\n~~~txt\n' +
      'long'.repeat(60) +
      '\n~~~',
  );
  await expect(page.getByRole('navigation')).toBeHidden();
  await control(page, 'Toggle outline').click();
  await page.getByRole('link', { name: 'Names' }).click();
  await expect(page.getByRole('navigation')).toBeHidden();
  await expect(page).toHaveURL(/#names$/);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(340);
  await control(page, 'Toggle outline').click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('navigation')).toBeHidden();
});

test('print layout hides controls and keeps article content legible in dark mode', async ({
  page,
}) => {
  await control(page, 'Read example').click();
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await expect(page.locator('header')).toBeHidden();
  await expect(page.getByRole('navigation')).toBeHidden();
  await expect(page.locator('article h1')).toBeVisible();
  await expect(page.locator('article h1')).toHaveCSS('color', 'rgb(0, 0, 0)');
  await expect(control(page, 'Copy code')).toBeHidden();
  const pdf = await page.pdf({ format: 'A4' });
  expect(pdf.toString('ascii', 0, 4)).toBe('%PDF');
});

test('opens text files by content and restores the document after a reload', async ({ page }) => {
  await pick(page, 'README', '# No extension');
  await expect(page.getByRole('heading', { name: 'No extension' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveAttribute('lang', '');
  await control(page, 'Open').click();
  await pick(page, 'notes.md', Buffer.from('\ufeff# 宽松的编码', 'utf16le'));
  await expect(page.getByRole('heading', { name: '宽松的编码' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: '宽松的编码' })).toBeVisible();
  await expect(page).toHaveTitle('notes.md — Markshore');
});

test('errors stay until dismissed and closing the paste dialog keeps its text', async ({
  page,
}) => {
  await pick(page, 'image.png', '\0\0\0');
  await control(page, 'Dismiss').click();
  await expect(page.getByRole('alert')).toBeHidden();
  await control(page, 'Paste Markdown').click();
  await expect(page.getByRole('dialog')).toContainText('Ctrl + Enter to open');
  const field = page.getByRole('textbox', { name: 'Markdown' });
  await field.fill('# Draft');
  await page.keyboard.press('Escape');
  await control(page, 'Paste Markdown').click();
  await expect(field).toHaveValue('# Draft');
  await field.press('Control+Enter');
  await expect(page.getByRole('heading', { name: 'Draft' })).toBeVisible();
  await control(page, 'Open').click();
  await control(page, 'Paste Markdown').click();
  await expect(field).toHaveValue('');
});

test('large documents show a rendering status before the preview', async ({ page }) => {
  const markdown = '# Long file\n\n' + 'A line of steady prose.\n\n'.repeat(12_000);
  await page.evaluate(() => {
    window.statuses = [];
    new MutationObserver(() => {
      const text = document.querySelector('article')?.textContent ?? '';
      if (text.startsWith('Rendering')) window.statuses.push(text);
    }).observe(document.body, { subtree: true, childList: true });
  });
  await pick(page, 'long.md', markdown);
  await expect(page.getByRole('heading', { name: 'Long file' })).toBeVisible();
  await expect(page.getByRole('article')).not.toHaveAttribute('aria-busy');
  expect(await page.evaluate(() => window.statuses)).toContain('Rendering long.md…');
});

test('the default text size follows the browser font size', async ({ page, reader }) => {
  const next = await reader.context.newPage();
  try {
    const cdp = await reader.context.newCDPSession(next);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 20 } });
    await next.goto(reader.url);
    await control(next, 'Reading preferences').click();
    await expect(next.locator('output')).toHaveText('21 px');
  } finally {
    await next.close();
  }
});

test('panels fade in unless reduced motion is requested', async ({ page }) => {
  const panel = page.getByRole('region', { name: 'Reading preferences' });
  const animation = () => panel.evaluate((node) => getComputedStyle(node).animationName);
  await control(page, 'Reading preferences').click();
  expect(await animation()).toBe('pop-in');
  await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await control(page, 'Reading preferences').click();
  expect(await animation()).toBe('none');
});
