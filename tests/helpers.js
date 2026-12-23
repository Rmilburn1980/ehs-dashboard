// Shared by the tests. The page is opened from disk and every outside request
// is blocked, so the tests do not depend on the network. That includes the
// portfolio's shared fonts and colours, so the page must work without them.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const URL_ = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;

// Opens the page. `outside` collects the addresses the page tried to reach.
async function open(page, { width = 1280, seed } = {}) {
  const seen = { errors: [], outside: [] };
  page.on('pageerror', (e) => seen.errors.push(e.message));
  await page.setViewportSize({ width, height: 800 });
  await page.route('**/*', (r) => {
    const url = r.request().url();
    if (/^(file|blob|data):/.test(url)) return r.continue();
    seen.outside.push(url);
    return r.abort();
  });
  if (seed) {
    // Put data in the browser once, before the page's own scripts run.
    await page.addInitScript((s) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    }, seed);
  }
  await page.goto(URL_);
  await ready(page);
  return seen;
}

async function ready(page) {
  await expect(page.locator('h1:visible')).toHaveCount(1);
  await expect(page.locator('#rmLogBox')).toBeVisible();
}

async function reload(page) {
  await page.reload();
  await ready(page);
}

const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);

const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

// Everything on show that you can tap and that is less than 44px high.
const small = (page) => page.evaluate(() => [...document.querySelectorAll('button, a[href], select, input:not([type=hidden]), textarea, summary')].filter((e) => e.checkVisibility()).map((e) => {
  // A link inside a sentence takes the height of its line.
  if (e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.parentElement.textContent.trim().length > e.textContent.trim().length + 12) return '';
  // A tick box is tapped through its label.
  const box = (/checkbox|radio|file/.test(e.type) && (e.closest('label') || e.labels[0])) || e;
  const b = box.getBoundingClientRect();
  if (b.width < 2 || b.height < 2 || b.right < 0 || b.bottom + scrollY < 0) return '';
  return b.height < 43.5 ? `${e.tagName} "${(e.textContent || e.getAttribute('aria-label') || e.id).trim().slice(0, 40)}" ${Math.round(b.height)}px` : '';
}).filter(Boolean));

const openAll = (page) => page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));

// The open menu lies over the tabs, so it is closed before moving on.
const closeMenu = (page) => page.locator('#fileMenu').evaluate((d) => { d.open = false; });

// Presses a button in the "File and data" menu and returns the file it saves.
async function download(page, press) {
  const [d] = await Promise.all([page.waitForEvent('download'), press()]);
  return { name: d.suggestedFilename(), text: fs.readFileSync(await d.path(), 'utf8') };
}

const fileMenu = async (page, id) => {
  await page.locator('#fileMenu').evaluate((d) => { d.open = true; });
  await page.locator(id).click();
};

// The checks every tool needs. `tabs` are the names of the page's tabs and
// `key` is where the tool keeps its data.
function commonTests({ tabs, tab, key }) {
  for (const width of [320, 390, 820]) {
    test(`every tab opens without errors and fits a ${width}px screen`, async ({ page }) => {
      const seen = await open(page, { width });
      for (const name of tabs) {
        await tab(page, name);
        await openAll(page);
        expect(await sideways(page), name).toBeLessThanOrEqual(0);
        await closeMenu(page);
      }
      expect(seen.errors).toEqual([]);
    });
  }

  test('everything you tap is at least 44px high on a phone', async ({ page }) => {
    await open(page, { width: 390 });
    for (const name of tabs) {
      await tab(page, name);
      await openAll(page);
      await expect.poll(() => small(page), { message: name }).toEqual([]);
      await closeMenu(page);
    }
  });

  test('saved data that cannot be read is kept, and the tool still opens', async ({ page }) => {
    const seen = await open(page, { width: 390, seed: { [key]: '{"broken' } });
    await expect(page.getByRole('alert').filter({ hasText: 'could not be read' })).toBeVisible();
    const kept = await page.evaluate((k) => Object.entries(localStorage).filter(([n]) => n.startsWith(`${k}-damaged-`)).map(([, v]) => v), key);
    expect(kept).toEqual(['{"broken']);
    expect(await small(page)).toEqual([]);
    expect(seen.errors).toEqual([]);
  });

  test('nothing is sent anywhere: only shared fonts and styles are requested', async ({ page }) => {
    const seen = await open(page);
    for (const name of tabs) await tab(page, name);
    expect(seen.outside.filter((u) => !/^https:\/\/rmilburn1980\.github\.io\/[\w./-]+\.(css|woff2|svg|png)$/.test(u))).toEqual([]);
  });
}

module.exports = { test, expect, open, reload, saved, download, fileMenu, openAll, commonTests };
