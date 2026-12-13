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

test('backup validator rejects invalid role ids, alive flags and oversized player arrays', async ({ page }) => {
  const results = await page.evaluate(() => {
    const make = record => ({format:'hakam-mafia-backup',version:1,data:{'mafia.g':JSON.stringify({G:record,V:'game',left:0})}});
    const base = {n:4,names:['A','B','C','D'],roles:['mk','cit','doc','cit'],alive:[1,1,1,1],dealt:[],phase:'day',round:1};
    return {
      valid: HAKAM_BACKUP.validate(make(base)).ok,
      badRole: HAKAM_BACKUP.validate(make({...base,roles:['mk','cit','doc','unknown']})).ok,
      badAlive: HAKAM_BACKUP.validate(make({...base,alive:[1,1,2,1]})).ok,
      badCount: HAKAM_BACKUP.validate(make({...base,n:21,names:Array(21).fill('A'),roles:Array(21).fill('cit'),alive:Array(21).fill(1)})).ok
    };
  });
  expect(results).toEqual({valid:true,badRole:false,badAlive:false,badCount:false});
});

test('backup validator rejects invalid role counts and unsafe statistics', async ({ page }) => {
  const results = await page.evaluate(() => ({
    badCounts: HAKAM_BACKUP.validate({format:'hakam-mafia-backup',version:1,data:{'mafia.c':JSON.stringify({mk:2,notARole:1})}}).ok,
    badStats: HAKAM_BACKUP.validate({format:'hakam-mafia-backup',version:1,data:{'mafia.st':JSON.stringify({g:-1,m:0,c:0})}}).ok
  }));
  expect(results).toEqual({badCounts:false,badStats:false});
});


test('failed backup restore rolls previously saved local data back', async ({ page }) => {
  await page.evaluate(async () => {
    localStorage.setItem('mafia.c', JSON.stringify({cit:4}));
    localStorage.setItem('mafia.setup', JSON.stringify({eventName:'البيانات الأصلية'}));
    const originalSet = Storage.prototype.setItem;
    let shouldFail = true;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'mafia.setup' && shouldFail) {
        shouldFail = false;
        throw new DOMException('Simulated storage quota error', 'QuotaExceededError');
      }
      return originalSet.call(this, key, value);
    };
    window.confirm = () => true;
    const backup = {
      format:'hakam-mafia-backup',
      version:1,
      data:{
        'mafia.c':JSON.stringify({mk:1,cit:3}),
        'mafia.setup':JSON.stringify({eventName:'بيانات جديدة'})
      }
    };
    const file = new File([JSON.stringify(backup)], 'backup.json', {type:'application/json'});
    const input = document.createElement('input');
    input.type = 'file';
    Object.defineProperty(input, 'files', {configurable:true, value:[file]});
    await importHakamBackup(input);
    Storage.prototype.setItem = originalSet;
  });

  const values = await page.evaluate(() => ({
    counts: JSON.parse(localStorage.getItem('mafia.c')),
    eventName: JSON.parse(localStorage.getItem('mafia.setup')).eventName
  }));
  expect(values).toEqual({counts:{cit:4},eventName:'البيانات الأصلية'});
});
