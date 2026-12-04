const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (_) {}
  });
});

test('loads the premium interaction layer', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');

  await expect(page.locator('link[href="./css/premium.css"]')).toHaveCount(1);
  await expect(page.locator('script[src="./js/interactions.js"]')).toHaveCount(1);
  await expect(page.evaluate(() => window.HAKAM_INTERACTIONS.version)).resolves.toBe('1.6.0');
  await expect(page.locator('.ui-scroll-progress')).toHaveCount(1);
  await expect(page.locator('.ui-to-top')).toHaveCount(1);
  await expect(page.locator('.home-hero.ui-reveal')).toBeVisible();
  expect(errors).toEqual([]);
});

test('shows a back-to-top control after scrolling and returns to the top', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, 1100));
  await expect(page.locator('.ui-to-top')).toHaveClass(/is-visible/);
  await page.locator('.ui-to-top').click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('progress indicator responds to page scrolling', async ({ page }) => {
  await page.goto('/');
  const progress = page.locator('.ui-scroll-progress');
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(() => progress.evaluate(el => el.style.transform)).not.toBe('scaleX(0)');
});
