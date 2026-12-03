/* HAKAM MAFIA 1.4 — Judge control centre.
   This classic script intentionally shares the game engine's global lexical state. */
const JUDGE_PHASE_NAMES = Object.freeze({
  night: 'الليل',
  day: 'النهار',
  hunt: 'قرار الصياد',
  vote: 'التصويت',
  lw: 'الكلمة الأخيرة',
  end: 'انتهت اللعبة'
});
const JUDGE_STEP_NAMES = Object.freeze({
  kill: 'اختيار المافيا',
  sil: 'الإسكات',
  doc: 'حماية الطبيب',
  grd: 'حماية الحارس',
  snp: 'طلقة القناص',
  obs: 'مراقبة الهدف',
  inv: 'تحقيق المحقق'
});

function judgePlayerStatus(i) {
  const tags = [];
  if (!G.alive[i]) {
    tags.push('<span class="judge-pill out">خرج من اللعبة</span>');
  } else {
    tags.push('<span class="judge-pill alive">على قيد اللعب</span>');
    if (G.sil === i) tags.push('<span class="judge-pill muted">مكتوم اليوم</span>');
    if (G.N && G.N.doc === i) tags.push('<span class="judge-pill protected">اختير من الطبيب</span>');
    if (G.N && G.N.grd === i) tags.push('<span class="judge-pill protected">اختير من الحارس</span>');
  }
  if (G.roles[i] === 'snp' && G.used) tags.push('<span class="judge-pill spent">استخدم الطلقة</span>');
  if (G.roles[i] === 'law' && G.lawUsed) tags.push('<span class="judge-pill spent">استخدم الحصانة</span>');
  return tags.join('');
}

function judgeNightTimeline() {
  const steps = Array.isArray(G.steps) ? G.steps : [];
  if (!steps.length) return '<p class="mu">لا توجد إجراءات ليلية مسجلة في هذه الجولة.</p>';
  const progress = Math.min(steps.length, Math.max(0, Number(G.s) || 0));
  return '<ol class="judge-steps">' + steps.map((key, index) => {
    const done = index < progress;
    const current = index === progress && G.phase === 'night';
    const state = done ? 'done' : current ? 'current' : 'pending';
    const target = G.N && G.N[key];
    const targetName = Number.isInteger(target) && target >= 0 && target < G.n
      ? 'الهدف: ' + esc(G.names[target])
      : 'تم تجاوز القدرة';
    const detail = done ? targetName : current ? 'الإجراء الحالي' : 'بانتظار الدور';
    return '<li class="judge-step ' + state + '"><span class="judge-step-name">' +
      esc(JUDGE_STEP_NAMES[key] || key) + '</span><small>' + detail + '</small></li>';
  }).join('') + '</ol>';
}

function showP() {
  if (!G || !Array.isArray(G.names) || !Array.isArray(G.roles) || !Array.isArray(G.alive)) {
    return toast('لا توجد جلسة صالحة لعرض لوحة الحكم');
  }

  const aliveCount = al().length;
  const outCount = Math.max(0, G.n - aliveCount);
  const mafiaAlive = G.roles.filter((role, i) => G.alive[i] && isM(role)).length;
  const elapsed = Math.max(0, Math.round((Date.now() - (Number(G.t0) || Date.now())) / 60000));
  const phase = JUDGE_PHASE_NAMES[G.phase] || 'غير محددة';
  const eventName = String(G.eventName || '').trim();

  const players = G.names.map((name, i) => {
    const roleName = R[G.roles[i]] ? R[G.roles[i]].n : 'دور غير معروف';
    return '<article class="judge-player-row" data-judge-player="' + i + '" data-player-state="' +
      (G.alive[i] ? 'alive' : 'out') + '">' +
      '<div class="judge-player-main"><b>' + esc(name) + '</b><small>' + esc(roleName) + '</small>' +
      '<div class="judge-player-tags">' + judgePlayerStatus(i) + '</div></div>' +
      '<span class="judge-seat">مقعد ' + (i + 1) + '</span></article>';
  }).join('');

  const history = Array.isArray(G.log) ? G.log.slice(-8).reverse() : [];
  const historyMarkup = history.length
    ? history.map(line => '<p class="judge-log-entry">' + esc(line) + '</p>').join('')
    : '<p class="mu">لم تُسجّل أحداث بعد.</p>';
  const nightMarkup = G.phase === 'night'
    ? '<section class="card judge-section"><h4>تسلسل إجراءات الليل</h4><p class="mu">تابع ما اكتمل وما ينتظر التنفيذ.</p>' +
      judgeNightTimeline() + '</section>'
    : '';

  M('<section class="judge-dashboard" aria-labelledby="judge-panel-title">' +
    '<header class="judge-heading"><div><p class="hero-kicker">JUDGE CONTROL · PRIVATE</p>' +
    '<h2 id="judge-panel-title">مركز تحكم الحكم</h2><p class="mu">هذه اللوحة مخصّصة للحكم وتعرض الأدوار السرية.</p></div>' +
    '<span class="judge-phase">' + esc(phase) + '</span></header>' +
    '<div class="judge-session-meta"><b>' + esc(eventName || 'جلسة عادية') + '</b><span>الجولة ' +
      Math.max(1, Number(G.round) || 1) + ' · ' + elapsed + ' دقيقة</span></div>' +
    '<div class="judge-summary" aria-label="ملخص حالة الجلسة">' +
      '<div class="judge-stat"><strong>' + aliveCount + '</strong><span>لاعبون أحياء</span></div>' +
      '<div class="judge-stat"><strong>' + outCount + '</strong><span>لاعبون خرجوا</span></div>' +
      '<div class="judge-stat"><strong>' + mafiaAlive + '</strong><span>مافيا باقية</span></div>' +
      '<div class="judge-stat"><strong>' + G.n + '</strong><span>إجمالي المقاعد</span></div></div>' +
    nightMarkup +
    '<section class="card judge-section"><div class="judge-section-heading"><h4>حالة اللاعبين</h4>' +
      '<span class="mu">' + aliveCount + ' من ' + G.n + ' داخل اللعبة</span></div>' +
      '<div class="judge-player-list">' + players + '</div></section>' +
    '<section class="card judge-section"><h4>سجل أحداث الجلسة</h4>' + historyMarkup + '</section>' +
    '<div class="judge-actions"><button class="btn" onclick="cm()">إغلاق اللوحة</button>' +
      (Array.isArray(U) && U.length ? '<button class="btn gold" onclick="cm();undo()">تراجع عن آخر إجراء</button>' : '') +
      '<button class="btn gold" onclick="cm();go(\'guide\')">دليل الأدوار</button>' +
      '<button class="btn red" onclick="if(confirm(\'هل تريد إنهاء الجلسة الحالية؟\'))newGame()">إنهاء الجلسة</button></div>' +
    '</section>');
}

window.__HAKAM_JUDGE_VERSION__ = '1.4.0';
