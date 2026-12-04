const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');
});

test('backup validator accepts a valid snapshot and rejects malformed or unknown data', async ({ page }) => {
  const result = await page.evaluate(() => {
    const valid = {format:'hakam-mafia-backup',version:1,createdAt:new Date().toISOString(),data:{'mafia.c':'{}','mafia.g':JSON.stringify({G:null,V:'setup',left:0})}};
    const unknown = { ...valid, data:{...valid.data,'other.key':'{}'} };
    const malformed = { ...valid, data:{'mafia.c':'{broken'} };
    const invalidPlayers = { ...valid, data:{'mafia.g':JSON.stringify({G:{names:['A'],roles:[],alive:[1]}})} };
    return {
      valid: HAKAM_BACKUP.validate(valid).ok,
      unknown: HAKAM_BACKUP.validate(unknown).ok,
      malformed: HAKAM_BACKUP.validate(malformed).ok,
      invalidPlayers: HAKAM_BACKUP.validate(invalidPlayers).ok
    };
  });
  expect(result).toEqual({valid:true,unknown:false,malformed:false,invalidPlayers:false});
});

test('snapshot includes only supported local game records', async ({ page }) => {
  const result = await page.evaluate(() => {
    localStorage.setItem('mafia.setup', JSON.stringify({eventName:'اختبار'}));
    localStorage.setItem('mafia.g', JSON.stringify({G:null,V:'setup',left:0}));
    localStorage.setItem('unrelated.secret', 'do-not-export');
    const backup = HAKAM_BACKUP.snapshot();
    return {format:backup.format,version:backup.version,keys:Object.keys(backup.data).sort()};
  });
  expect(result).toEqual({
    format:'hakam-mafia-backup',
    version:1,
    keys:['mafia.g','mafia.setup']
  });
});

test('backup and restore controls are visible in the setup screen', async ({ page }) => {
  await expect(page.getByRole('heading', {name:'النسخ الاحتياطي والاستعادة'})).toBeVisible();
  await expect(page.getByRole('button', {name:'تنزيل نسخة احتياطية'})).toBeVisible();
  await expect(page.getByRole('button', {name:'استعادة نسخة احتياطية'})).toBeVisible();
});
