const { test, expect } = require('@playwright/test');

test('session end screen offers a printable PDF report', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    G = {
      n: 4,
      names: ['Player One', 'Player Two', 'Player Three', 'Player Four'],
      roles: ['mk', 'cit', 'doc', 'snp'],
      alive: [1, 1, 0, 1],
      phase: 'end',
      round: 3,
      t0: Date.now() - 120000,
      eventName: 'اختبار التقرير',
      log: ['الجولة 1 — بدأت الجلسة', 'الجولة 3 — انتهت الجلسة'],
      win: 'cit',
      jn: -1,
      rev: 1
    };
    window.__printCalled = false;
    window.print = () => { window.__printCalled = true; };
    end();
  });

  const reportButton = page.getByRole('button', {name:'تصدير تقرير الجلسة PDF'});
  await expect(reportButton).toBeVisible();
  await reportButton.click();
  await expect.poll(() => page.evaluate(() => window.__printCalled)).toBe(true);
});

test('print mode hides controls but keeps the session report visible', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    G = {
      n: 4,
      names: ['A', 'B', 'C', 'D'],
      roles: ['mk', 'cit', 'doc', 'snp'],
      alive: [1, 1, 0, 1],
      phase: 'end',
      round: 1,
      t0: Date.now(),
      eventName: '',
      log: ['تم الاختبار'],
      win: 'cit',
      jn: -1,
      rev: 1
    };
    end();
  });
  await page.emulateMedia({media:'print'});
  await expect(page.getByRole('button', {name:'تصدير تقرير الجلسة PDF'})).toBeHidden();
  await expect(page.locator('#app .card').first()).toBeVisible();
});
