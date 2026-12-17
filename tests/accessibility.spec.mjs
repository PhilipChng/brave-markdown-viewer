import AxeBuilder from '@axe-core/playwright';
import { test, expect, control } from './fixtures.mjs';

test('home, reading and theme controls pass automated accessibility checks', async ({ page }) => {
  async function check() {
    const report = await new AxeBuilder({ page }).analyze();
    const issues = report.violations.map(({ id, nodes }) => [
      id,
      nodes.map((node) => node.target).slice(0, 5),
    ]);
    expect(issues).toEqual([]);
  }

  await check();
  await control(page, 'Read example').click();
  await check();
  await control(page, 'Reading preferences').click();
  await control(page, 'Dark').click();
  await check();
  await control(page, 'Sepia').click();
  await check();
});
