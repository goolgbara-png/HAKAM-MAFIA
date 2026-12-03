const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (_) {}
  });
  await page.goto('/');
});

test('shuffle preserves every role and leaves the source deck unchanged', async ({ page }) => {
  const result = await page.evaluate(() => {
    const source = ['cit', 'mk', 'doc', 'snp', 'ms', 'mks', 'cit'];
    const before = source.slice();
    const mixed = shuffle(source);
    return {
      sourceUnchanged: JSON.stringify(source) === JSON.stringify(before),
      sameCards: JSON.stringify(mixed.slice().sort()) === JSON.stringify(before.slice().sort()),
      sameLength: mixed.length === source.length
    };
  });

  expect(result).toEqual({ sourceUnchanged: true, sameCards: true, sameLength: true });
});

test('night target validation rejects mafia allies, dead players, kill-silence conflict and sniper self-target', async ({ page }) => {
  const reasons = await page.evaluate(() => {
    G = {
      n: 4,
      names: ['Mafia', 'Target', 'Out', 'Sniper'],
      roles: ['mk', 'cit', 'doc', 'snp'],
      alive: [1, 1, 0, 1],
      N: { kill: 1 },
      used: 0
    };
    return {
      mafia: nightTargetReason('kill', 0),
      sameTarget: nightTargetReason('sil', 1),
      dead: nightTargetReason('doc', 2),
      self: nightTargetReason('snp', 3),
      invalid: nightTargetReason('kill', 9)
    };
  });

  expect(reasons.mafia).toContain('من المافيا');
  expect(reasons.sameTarget).toContain('تم اختياره للقتل');
  expect(reasons.dead).toContain('خرج من اللعبة');
  expect(reasons.self).toContain('لا يستهدف نفسه');
  expect(reasons.invalid).toContain('غير صالح');
});

test('doctor protection cancels the night kill', async ({ page }) => {
  const deaths = await page.evaluate(() => {
    G = {
      n: 4,
      names: ['Mafia', 'Target', 'Doctor', 'Citizen'],
      roles: ['mk', 'cit', 'doc', 'cit'],
      alive: [1, 1, 1, 1],
      used: 0
    };
    return resolveNightDeaths({ kill: 1, doc: 1 });
  });

  expect(deaths).toEqual([]);
});

test('guard protection redirects the kill to the guard', async ({ page }) => {
  const deaths = await page.evaluate(() => {
    G = {
      n: 4,
      names: ['Mafia', 'Target', 'Guard', 'Citizen'],
      roles: ['mk', 'cit', 'grd', 'cit'],
      alive: [1, 1, 1, 1],
      used: 0
    };
    return resolveNightDeaths({ kill: 1, grd: 1 });
  });

  expect(deaths).toEqual([2]);
});

test('sniper eliminates mafia but sacrifices the sniper when targeting a citizen', async ({ page }) => {
  const outcomes = await page.evaluate(() => {
    G = {
      n: 3,
      names: ['Sniper', 'Citizen', 'Mafia'],
      roles: ['snp', 'cit', 'mk'],
      alive: [1, 1, 1],
      used: 0
    };
    const mafiaHit = resolveNightDeaths({ snp: 2 });
    const usedAfterHit = G.used;

    G.used = 0;
    const citizenHit = resolveNightDeaths({ snp: 1 });
    return { mafiaHit, usedAfterHit, citizenHit, usedAfterMiss: G.used };
  });

  expect(outcomes).toEqual({
    mafiaHit: [2],
    usedAfterHit: 1,
    citizenHit: [0],
    usedAfterMiss: 1
  });
});

test('victory check identifies the citizens and mafia parity outcomes', async ({ page }) => {
  const outcomes = await page.evaluate(() => {
    const originalFinish = finish;
    let citizensWinner = null;
    let mafiaWinner = null;
    finish = winner => {
      if (winner === 'cit') citizensWinner = winner;
      if (winner === 'maf') mafiaWinner = winner;
      return true;
    };

    G = { n: 3, roles: ['mk', 'cit', 'doc'], alive: [0, 1, 1] };
    const citizensResult = chk();

    G = { n: 4, roles: ['mk', 'cit', 'doc', 'mf'], alive: [1, 1, 0, 0] };
    const mafiaResult = chk();

    finish = originalFinish;
    return { citizensWinner, mafiaWinner, citizensResult, mafiaResult };
  });

  expect(outcomes).toEqual({
    citizensWinner: 'cit',
    mafiaWinner: 'maf',
    citizensResult: true,
    mafiaResult: true
  });
});

test('judge control centre shows live counts, player states and session history', async ({ page }) => {
  await page.evaluate(() => {
    G = {
      n: 4,
      names: ['Mafia One', 'Citizen Two', 'Doctor Three', 'Sniper Four'],
      roles: ['mk', 'cit', 'doc', 'snp'],
      alive: [1, 0, 1, 1],
      phase: 'day',
      round: 3,
      eventName: 'بطولة تجريبية',
      t0: Date.now() - 180000,
      sil: 3,
      N: { doc: 2 },
      used: 0,
      lawUsed: 0,
      log: ['الجولة 3 — طاح لاعب واحد'],
      steps: ['kill', 'doc'],
      s: 2
    };
    V = 'game';
    showP();
  });

  const panel = page.locator('#modal');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('مركز تحكم الحكم');
  await expect(panel).toContainText('بطولة تجريبية');
  await expect(panel).toContainText('لاعبون أحياء');
  await expect(panel).toContainText('مكتوم اليوم');
  await expect(panel).toContainText('خرج من اللعبة');
  await expect(panel).toContainText('الجولة 3');
});
