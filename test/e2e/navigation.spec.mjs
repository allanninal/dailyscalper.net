import { test, expect } from './helpers.mjs';

test('the menu reaches the free course and offers no copy trading on every screen size', async ({ page }) => {
  // The cookie banner sits over the phone "More" sheet until a choice is made.
  await page.addInitScript(() => localStorage.setItem('cookie_consent', 'denied'));
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Copy trading' })).toHaveCount(0);
  const inline = page.locator('.masthead__inner > nav');
  if ((page.viewportSize()?.width ?? 0) > 899 && (await inline.isVisible())) {
    await inline.getByRole('link', { name: 'Free course' }).click();
  } else {
    const more = page.locator('.tabbar details');
    await more.locator('summary').click();
    await more.getByRole('link', { name: 'Free course' }).click();
  }
  await expect(page).toHaveURL(/\/course\/$/);
});

test('no page links a broker sign-up', async ({ page }) => {
  for (const path of ['/', '/course/', '/tools/', '/guides/forex-vps-for-your-ea/', '/privacy/']) {
    await page.goto(path);
    await expect(page.locator('a[href*="roboforex."], a[href*="litefinance."], a[href*="rinfinity."]'), path).toHaveCount(0);
  }
});

test('a retired section points to the free course', async ({ page }) => {
  await page.goto('/rankings/');
  await expect(page.locator('h1')).toHaveText('This section was retired');
  await page.getByRole('link', { name: 'Learn the basics in the free course' }).click();
  await expect(page).toHaveURL(/\/course\/$/);
});
