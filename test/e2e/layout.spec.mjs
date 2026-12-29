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
