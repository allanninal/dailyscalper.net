import { test, expect, PAGES, overflowReport } from './helpers.mjs';

for (const path of PAGES) {
  test(`${path} fits the screen with nothing cut off`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res.status()).toBeLessThan(400);
    await expect(page.locator('h1')).toBeVisible();
    expect(await overflowReport(page)).toEqual([]);
  });
}

test('text stays readable: nothing renders below 9px', async ({ page }) => {
  await page.goto('/setups/');
  const tiny = await page.evaluate(() =>
    [...document.querySelectorAll('p, td, li, dd, a, span')]
      .filter((el) => el.offsetParent && el.textContent.trim())
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 9)
      .map((el) => el.textContent.trim().slice(0, 30))
  );
  expect(tiny).toEqual([]);
});

test('the overflow check itself catches a too-wide element', async ({ page }) => {
  await page.goto('/course/');
  await page.evaluate(() => {
    const d = document.createElement('div');
    d.style.minWidth = '4000px';
    d.style.height = '10px';
    document.querySelector('.block .wrap').appendChild(d);
  });
  expect((await overflowReport(page)).length).toBeGreaterThan(0);
});

// What the check may ignore is narrow: these prove it still fails on everything else.
test('the overflow check reports a strip that is itself wider than the screen', async ({ page }) => {
  await page.goto('/tools/breakout-atlas/');
  await page.evaluate(() => { document.querySelector('.shots').style.width = '4000px'; });
  const report = await overflowReport(page);
  expect(report).toContain('off-screen div.shots');
  expect(report.some((r) => r.startsWith('page scrolls sideways'))).toBe(true);
});

test('the overflow check reports a side-scrolling box that is not a known strip', async ({ page }) => {
  await page.goto('/course/');
  await page.evaluate(() => {
    const box = document.createElement('div');
    box.className = 'surprise';
    box.style.overflowX = 'auto';
    box.innerHTML = '<div style="width:4000px;height:10px"></div>';
    document.querySelector('.block .wrap').appendChild(box);
  });
  expect(await overflowReport(page)).toContain('side-scroll div.surprise');
});

test('the open "More" menu fits a 360px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.locator('.tabbar details').evaluate((d) => { d.open = true; });
  await expect(page.locator('.sheet').getByRole('link', { name: 'Free course' })).toBeVisible();
  expect(await overflowReport(page)).toEqual([]);
});
