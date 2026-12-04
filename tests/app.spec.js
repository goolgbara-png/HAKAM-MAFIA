const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (_) {}
  });
});

test('loads the Arabic app shell and separate design assets', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/');
  await expect(page.locator('.hero-title')).toContainText('HAKAM');
  await expect(page.locator('.hero-title')).toContainText('MAFIA');
  await expect(page.locator('link[href="./css/app.css"]')).toHaveCount(1);
  await expect(page.locator('link[href="./css/premium.css"]')).toHaveCount(1);
  await expect(page.locator('script[src="./js/app.js"]')).toHaveCount(1);
  await expect(page.locator('script[src="./js/judge.js"]')).toHaveCount(1);
  await expect(page.locator('script[src="./js/backup.js"]')).toHaveCount(1);
  await expect(page.evaluate(() => window.HAKAM_BACKUP.version)).resolves.toBe(1);
  await expect(page.locator('script[src="./js/ui.js"]')).toHaveCount(1);
  await expect(page.locator('script[src="./js/interactions.js"]')).toHaveCount(1);
  await expect(page.locator('script[src="./js/rooms.js"]')).toHaveCount(1);
  await expect(page.evaluate(() => typeof window.HAKAM_ROOMS.open)).resolves.toBe('function');
  await expect(page.evaluate(() => window.HAKAM_INTERACTIONS.version)).resolves.toBe('1.6.0');
  await expect(page.locator('.hero-stats')).toBeVisible();
  await expect(page.evaluate(() => window.__HAKAM_MAFIA_VERSION__)).resolves.toBe('1.7.0-multi-device-rooms');
  await expect(page.evaluate(() => window.__HAKAM_JUDGE_VERSION__)).resolves.toBe('1.4.0');

  expect(errors).toEqual([]);
});

test('updates the role count interactively', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.big')).toHaveText('12');

  await page.getByRole('button', { name: 'زيّد مواطن' }).click();

  await expect(page.locator('.big')).toHaveText('13');
  await expect(page.locator('.home-hero')).toBeVisible();
});

test('deals a private role card and records the selected seat', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'اخلط ووزّع الورق' }).click();
  await expect(page.locator('#app')).toContainText('توزيع الورق');

  await page.locator('.st').first().click();
  await expect(page.locator('#modal')).toBeVisible();
  await expect(page.locator('#modal')).toHaveAttribute('aria-hidden', 'false');

  await page.getByRole('button', { name: 'خلاص — سلّم الجوال' }).click();
  await expect(page.locator('#app')).toContainText('1 من 12');
});

test('serves the cached app shell after an offline reload', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) throw new Error('Service Worker unavailable');
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  await context.setOffline(true);
  await page.reload();

  await expect(page.locator('.hero-title')).toContainText('HAKAM');
  await expect(page.locator('link[href="./css/app.css"]')).toHaveCount(1);
});
