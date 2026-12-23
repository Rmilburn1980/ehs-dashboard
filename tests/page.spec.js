// Tests for the EHS readiness dashboard. Run with: npm test
const { test, expect, open, reload, saved, download, fileMenu, commonTests } = require('./helpers');

const ISO = 'ehs_iso14001_2026_checklist_v1';
const HS = 'ehs_hs_popmar_checklist_v1';
const TABS = ['overview', 'safety', 'ehs', 'hs', 'roadmap'];
const tab = (page, name) => page.click(`.tab-btn[data-tab="${name}"]`);

commonTests({ tabs: TABS, tab, key: ISO });

const ticks = (page, box) => page.locator(`${box} input[type=checkbox]`);
const count = async (page, key) => Object.values((await saved(page, key)) || {}).filter(Boolean).length;

test('ticks are saved on each checklist and are still there after a reload', async ({ page }) => {
  await open(page);
  await tab(page, 'ehs');
  await ticks(page, '#clauseBlocks').nth(0).check();
  await ticks(page, '#clauseBlocks').nth(1).check();
  await tab(page, 'hs');
  await ticks(page, '#clauseBlocks-hs').nth(0).check();
  await reload(page);
  expect([await count(page, ISO), await count(page, HS)]).toEqual([2, 1]);
  await tab(page, 'ehs');
  await expect(ticks(page, '#clauseBlocks').nth(0)).toBeChecked();
  await expect(ticks(page, '#clauseBlocks').nth(2)).not.toBeChecked();
});

test('ticking a whole clause shows 100% and the score covers both checklists', async ({ page }) => {
  await open(page);
  await expect(page.locator('#heroValue')).toHaveText('Start');
  await tab(page, 'ehs');
  const block = page.locator('#clauseBlocks .clause-block').first();
  const n = await block.locator('input[type=checkbox]').count();
  for (let i = 0; i < n; i++) await block.locator('input[type=checkbox]').nth(i).check();
  await expect(block.locator('.clause-head .cpct')).toHaveText('100%');
  const total = await ticks(page, '#clauseBlocks').count() + await ticks(page, '#clauseBlocks-hs').count();
  await expect(page.locator('#heroValue')).toHaveText(`${Math.round((n / total) * 100)}%`);
});

test('reset clears one checklist only, and Undo puts it back', async ({ page }) => {
  await open(page);
  await tab(page, 'hs');
  await ticks(page, '#clauseBlocks-hs').nth(0).check();
  await tab(page, 'ehs');
  await ticks(page, '#clauseBlocks').nth(0).check();
  await page.click('#resetBtn');
  expect([await count(page, ISO), await count(page, HS)]).toEqual([0, 1]);
  await page.locator('#undoBar').getByRole('button', { name: 'Undo' }).click();
  expect([await count(page, ISO), await count(page, HS)]).toEqual([1, 1]);
  await expect(ticks(page, '#clauseBlocks').nth(0)).toBeChecked();
});

test('a backup can be cleared and loaded back', async ({ page }) => {
  await open(page);
  await tab(page, 'ehs');
  await ticks(page, '#clauseBlocks').nth(3).check();
  const before = await saved(page, ISO);
  expect(await count(page, ISO)).toBe(1);
  const file = await download(page, () => fileMenu(page, '#fmBackup'));
  await page.evaluate(() => localStorage.clear());
  await reload(page);
  expect(await count(page, ISO)).toBe(0);
  await page.setInputFiles('#fmFile', { name: file.name, mimeType: 'application/json', buffer: Buffer.from(file.text) });
  await expect.poll(() => saved(page, ISO)).toEqual(before);
});

test('a file that is not a backup is refused and changes nothing', async ({ page }) => {
  await open(page);
  await tab(page, 'ehs');
  await ticks(page, '#clauseBlocks').nth(0).check();
  await page.setInputFiles('#fmFile', { name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"something-else"}') });
  await expect(page.locator('#fMsg')).toContainText('not a backup');
  expect(await count(page, ISO)).toBe(1);
});

test('a tick is written to the change log', async ({ page }) => {
  await open(page);
  await tab(page, 'ehs');
  await ticks(page, '#clauseBlocks').nth(0).check();
  await expect(page.locator('#rmLogBox summary')).not.toHaveText(/\(0 entries\)/);
});
