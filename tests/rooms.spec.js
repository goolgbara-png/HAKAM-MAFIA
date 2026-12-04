const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.clear(); sessionStorage.clear(); } catch (_) {}
  });
});

test('shows the multi-device rooms entry without replacing local setup', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /غرفة متعددة الأجهزة/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'اخلط ووزّع الورق' })).toBeVisible();
  await page.getByRole('button', { name: /غرفة متعددة الأجهزة/ }).click();
  await expect(page.locator('#app')).toContainText('الغرف متعددة الأجهزة');
  await expect(page.locator('#app')).toContainText('إنشاء غرفة');
  await expect(page.locator('#app')).toContainText('الانضمام لغرفة');
});

test('requires a valid HTTPS Worker URL before saving room configuration', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /غرفة متعددة الأجهزة/ }).click();
  await page.getByRole('button', { name: 'إعداد الخادم' }).click();
  await page.locator('#roomWorkerUrl').fill('http://insecure.example');
  await page.getByRole('button', { name: 'حفظ الرابط' }).click();
  await expect(page.locator('#toast')).toContainText('https://');
  await page.locator('#roomWorkerUrl').fill('https://rooms.example.workers.dev');
  await page.getByRole('button', { name: 'حفظ الرابط' }).click();
  await expect(page.locator('#app')).toContainText('إنشاء غرفة');
  await expect(page.evaluate(() => localStorage.getItem('mafia.rooms.workerUrl'))).resolves.toBe('https://rooms.example.workers.dev');
});

test('leaves the original single-device game playable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'اخلط ووزّع الورق' }).click();
  await expect(page.locator('#app')).toContainText('توزيع الورق');
});
