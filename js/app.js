const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const R={
cit:{n:'مواطن',d:'ما عندك قدرة. اتكلم، صوّت، وشوف منو المافيا.'},
may:{n:'العمدة',d:'صوتك في النهار يُحسب بصوتين وقت التصويت.'},
law:{n:'المحامي',d:'مرة وحدة في اللعبة تحصّن لاعب ضد الإقصاء بالتصويت.'},
obs:{n:'المراقب',d:'كل ليلة تراقب لاعب وتعرف هل استُهدف ليلاً أم لا.'},
doc:{n:'الدكتور',d:'كل ليلة تنقذ واحد من القتل.'},
snp:{n:'القناص',d:'عندك طلقة وحدة طول اللعبة. تصيب مافيا يموت، تغلط تموت انت.'},
inv:{n:'المحقق',d:'كل ليلة تسأل الحكم على واحد: مافيا ولا لا.'},
grd:{n:'الحارس',d:'تحمي واحد كل ليلة، وإذا جاه القتل تموت انت بداله.'},
hnt:{n:'الصيّاد',d:'إذا طلّعوك بالتصويت، تضرب واحد قبل ما تروح.'},
jok:{n:'المهرج',d:'تغلب إذا الربع صوّتوا عليك وطلّعوك.'},
mf:{n:'مافيا',d:'مافيا عادي، بلا قدرة. غطّي على ربعك.'},
mk:{n:'مافيا (قتل)',d:'تقتل واحد كل ليلة.'},
ms:{n:'مافيا (إسكات)',d:'تسكّت واحد، ما يتكلمش نهار اليوم اللي بعده.'},
mks:{n:'مافيا (قتل وإسكات)',d:'تقتل وتسكّت.'}};

const GA=['cit','may','law','obs','doc','snp','inv','grd','hnt','jok'],GB=['mf','mk','ms','mks'],RK=[...GA,...GB];
const PRE=[['رزمتك (12)',{cit:7,doc:1,snp:1,mk:1,ms:1,mks:1}],['9 لاعبين',{cit:5,doc:1,snp:1,mk:1,mks:1}],['7 لاعبين',{cit:3,doc:1,snp:1,mk:1,mks:1}]];

/* حوارات الراوي الدرامية بأسلوب الجلسات الحماسية */
const SX={
kill:['دور المافيا','يا مافيا... افتحوا عيونكم بهدوء. اتفقوا بينكم، واختاروا لاعبًا واحدًا يكون هدف الليلة. خذوا وقتكم، وبعدها غمّضوا عيونكم.'],
sil:['دور الإسكات','صاحب قدرة الإسكات... افتح عينك وحدد اللاعب اللي تبي تمنعه من الكلام خلال النهار القادم. تم الاختيار؟ ممتاز، غمّض عينك.'],
doc:['الدكتور يفتح عينيه','يا دكتور... المدينة محتاجة مساعدتك. افتح عينك، وفكّر: من اللاعب اللي تبي تحميه الليلة؟ أشر عليه، وبعدها غمّض عينك.'],
grd:['الحارس يفتح عينيه','يا حارس المدينة... افتح عينك. اختار لاعبًا واحدًا تحميه الليلة، ولو وصل له الخطر تكون أنت في طريقه. تم؟ غمّض عينك.'],
obs:['المراقب يفتح عينيه','يا مراقب... افتح عينك وحدد شخصًا تراقبه. الحكم سيخبرك إن كان أحد قد استهدفه أو اقترب منه هذه الليلة.'],
inv:['المحقق يفتح عينيه','يا محقق... حان وقت كشف الحقيقة. افتح عينك، واختر لاعبًا تشك في أمره. ستعرف الآن إن كان من المافيا أم لا.'],
snp:['القناص يفتح عينيه','يا قناص... هذه فرصتك، لكن تذكّر: لديك طلقة واحدة فقط. اختر هدفك بحذر، أو احتفظ بها لليلة أخرى.']};

// لا تعتمد على الحرف الأول: دور العمدة (may) يبدأ بحرف m وليس من المافيا.
const isM=r=>GB.includes(r);
const SINGLETON_ROLES=['may','law','obs','doc','snp','inv','grd','hnt','jok'];
const cleanCounts=raw=>Object.fromEntries(RK.map(k=>{
  const n=Number(raw&&raw[k]);
  return [k,Number.isFinite(n)?Math.max(0,Math.min(20,Math.floor(n))):0];
}));
const lc=()=>{try{return JSON.parse(localStorage.getItem('mafia.c'))}catch(e){return null}};
let D={c:cleanCounts(lc()||PRE[0][1]),names:[],pin:'',rev:1,eventName:''};
try{const savedSetup=JSON.parse(localStorage.getItem('mafia.setup')||'null');if(savedSetup&&typeof savedSetup==='object')D={...D,...savedSetup,c:cleanCounts({...D.c,...(savedSetup.c||{})})}}catch(e){}
D.c=cleanCounts(D.c);D.names=Array.isArray(D.names)?D.names.slice(0,20).map(x=>String(x||'').slice(0,14)):[];
D.eventName=String(D.eventName||'').slice(0,50);D.pin='';D.rev=D.rev?1:0;
const saveSetup=()=>{try{const safe={...D,pin:''};localStorage.setItem('mafia.setup',JSON.stringify(safe));localStorage.setItem('mafia.c',JSON.stringify(D.c))}catch(e){}};
let G=null,V='setup',timer=null,left=0,sel=null,U=[],lastNarr='';
const tot=()=>RK.reduce((a,k)=>a+(D.c[k]||0),0),mc=()=>GB.reduce((a,k)=>a+(D.c[k]||0),0);

/* ---------- خلط الأوراق ---------- */
function rnd(n){
  if(!Number.isInteger(n)||n<=1)return 0;
  if(window.crypto&&crypto.getRandomValues){
    const a=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;
    let x;do{crypto.getRandomValues(a);x=a[0]}while(x>=limit);
    return x%n;
  }
  return Math.floor(Math.random()*n);
}
function shuffle(a){
  const arr=a.slice();
  for(let i=arr.length-1;i>0;i--){const j=rnd(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}
  return arr;
}

async function H(s){if(!window.crypto||!crypto.subtle||!crypto.subtle.digest)throw new Error('Secure hashing is unavailable');const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('mafia:'+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const st=()=>{try{const v=JSON.parse(localStorage.getItem('mafia.st')||'{}')||{};return{g:Math.max(0,Math.floor(Number(v.g)||0)),m:Math.max(0,Math.floor(Number(v.m)||0)),c:Math.max(0,Math.floor(Number(v.c)||0))}}catch(e){return{g:0,m:0,c:0}}};
const sv=()=>{try{localStorage.setItem('mafia.g',JSON.stringify({G,V,left:Math.max(0,Math.floor(Number(left)||0))}))}catch(e){}};
const ld=()=>{try{return JSON.parse(localStorage.getItem('mafia.g'))}catch(e){return null}};
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast._t);toast._t=setTimeout(()=>e.style.display='none',2600)}
function M(h){$('#mb').innerHTML=h;$('#modal').style.display='block';$('#modal').setAttribute('aria-hidden','false')}
function cm(){$('#modal').style.display='none';$('#modal').setAttribute('aria-hidden','true');$('#mb').innerHTML=''}
function wake(){try{navigator.wakeLock&&navigator.wakeLock.request('screen').catch(()=>{})}catch(e){}}

function applyMood(){
  document.body.classList.remove('mood-night','mood-day');
  if(!G||V=='setup'||V=='deal'||G.phase=='end')return;
  if(G.phase=='night')document.body.classList.add('mood-night');
  else document.body.classList.add('mood-day');
}

function render(){
  if(timer&&!(G&&(G.phase=='day'||G.phase=='lw'))){clearInterval(timer);timer=null}
  applyMood();
  V=='card'?cardView():V=='stats'?stats():V=='guide'?guide():V=='setup'?setup():V=='deal'?deal():({night,day,hunt,end,vote:vsheet,lw})[G.phase]();
}

/* ---------- setup ---------- */
function cnt(k,d){
  if(d>0&&SINGLETON_ROLES.includes(k)&&(D.c[k]||0)>=1)return toast('هذا الدور يُستخدم مرة واحدة فقط في النسخة الحالية');
  const v=Math.max(0,(D.c[k]||0)+d);
  if(d>0&&tot()>=20)return toast('الحد الأقصى 20 لاعب');
  D.c[k]=v;saveSetup();setup()
}
const row=k=>`<div class="rl"><div><b>${R[k].n}</b><span>${R[k].d}</span></div><div class="stp"><button aria-label="نقّص ${R[k].n}" onclick="cnt('${k}',-1)">−</button><i>${D.c[k]||0}</i><button aria-label="زيّد ${R[k].n}" onclick="cnt('${k}',1)">+</button></div></div>`;

function homeHero(){
 const recordedGames=hist().length;
 return `<header class="home-hero" aria-label="واجهة حَكَم مافيا">
  <div class="hero-topbar">
   <div class="brand-lockup"><span class="brand-mark">HM</span><span class="brand-copy"><b>HAKAM MAFIA</b><small>STREET EDITION</small></span></div>
   <div class="hero-actions"><button class="hero-action" onclick="audioPanel()">الصوت</button><button class="hero-action" onclick="go('guide')">دليل اللعب</button></div>
  </div>
  <div class="hero-kicker"><span class="hero-live-dot"></span> SOCIAL DEDUCTION · STREET EDITION</div>
  <h1 class="hero-title"><span>HAKAM</span><strong>MAFIA</strong></h1>
  <p class="hero-subtitle">حَكَم المافيا — أدر جلستك باحتراف</p>
  <div class="hero-credit">تطوير وتصميم: عبدالرحمن محمد ضو</div>
  <div class="hero-mottos"><span class="hero-motto red">قانون الجلسة: ممنوع الحلف</span><span class="hero-motto gold">النقاش بذكاء، والتصويت بدليل</span></div>
  <p class="hero-lead">أدر الطاولة، وزّع الأدوار بسرية، وتابع مراحل الجلسة من شاشة واحدة.</p>
  <div class="hero-stats"><div><strong>${tot()}</strong><span>مقعد مهيأ</span></div><div><strong>${RK.length}</strong><span>دور متاح</span></div><div><strong>${recordedGames}</strong><span>جلسة مسجلة</span></div></div>
 </header>`;
}

function setup(){
  const r=ld(),s=st(),n=tot();
  const vs=getArabicVoices();
  $('#app').innerHTML=`${homeHero()}
<div class="hero-install"><button class="btn gold" type="button" onclick="installApp()">تثبيت HAKAM MAFIA كتطبيق</button></div>
<div class="card"><h3>النسخ الاحتياطي والاستعادة</h3>
<p class="backup-warning">يمكنك تنزيل نسخة من الإعدادات والإحصائيات والجلسة المحفوظة، ثم استعادتها لاحقًا. ملف النسخة قد يحتوي على أدوار سرية من مباراة جارية؛ لا تشاركه مع اللاعبين.</p>
<div class="backup-tools"><button class="btn gold" type="button" onclick="exportHakamBackup()">تنزيل نسخة احتياطية</button><button class="btn" type="button" onclick="document.getElementById('hakam-backup-file').click()">استعادة نسخة احتياطية</button></div>
<input id="hakam-backup-file" type="file" accept="application/json,.json" hidden onchange="importHakamBackup(this)">
</div>
${r&&r.G&&r.V!='setup'&&r.G.phase!='end'?`<button class="btn gold" onclick="resume()">كمّل اللعبة اللي فاتت</button>`:''}
<div class="card"><div class="tot"><h3>الورق في هالجولة</h3><span class="big">${n}</span></div><p class="mu">المجموع هو عدد اللاعبين، وكل ما تزيد ورقة يزيد لاعب.</p>
<div class="pre">${PRE.map((p,i)=>`<button onclick="D.c={...PRE[${i}][1]};saveSetup();setup()">${p[0]}</button>`).join('')}<button onclick="sug()">اقتراح الحكم (حسب العدد)</button></div>
<h3 style="margin-top:12px">جهة المواطنين</h3>${GA.map(row).join('')}
<h3 style="margin-top:12px">جهة المافيا</h3>${GB.map(row).join('')}
<p class="mu">المافيا ${mc()} · الباقي ${n-mc()}</p><p class="mu">الأدوار الخاصة تُستخدم مرة واحدة في هذه القواعد؛ المواطنون والمافيا العادية يمكن تكرارهم.</p></div>
<div class="card"><h3>الطاولة</h3>${tbl(Array.from({length:n},(_,i)=>(D.names[i]||'').trim()||'لاعب '+(i+1)),()=>({}))}<p class="mu">المقاعد تتوزّع تلقائي كل ما تزيد لاعب ولا تنقص.</p></div>
<div class="card"><h3>أسامي الربع</h3><datalist id="pn">${[...new Set(hist().flatMap(g=>g.p.map(x=>x[0])))].map(n=>`<option value="${esc(n)}">`).join('')}</datalist><div class="names">${Array.from({length:n},(_,i)=>`<input value="${esc(D.names[i]||'')}" aria-label="اسم اللاعب ${i+1}" placeholder="لاعب ${i+1}" maxlength="14" list="pn" oninput="D.names[${i}]=this.value;saveSetup()">`).join('')}</div></div>
<div class="card"><h3>الفعالية أو البطولة <span class="badge">اختياري</span></h3><input class="event-input" value="${esc(D.eventName)}" maxlength="50" placeholder="مثال: دوري مافيا الشارع — الجولة الأولى" oninput="D.eventName=this.value.slice(0,50);saveSetup()"><p class="mu">اكتب اسم الفعالية لتجميع نتائج جلساتها في الإحصائيات. اتركه فارغًا للعب العادي.</p><p class="privacy-note">النسخة الحالية تحفظ الأسماء والنتائج والإعدادات على هذا الجهاز فقط. لا توجد حسابات أو مزامنة سحابية أو تحصيل مدفوعات.</p></div>
<div class="card"><h3>رمز الحكم (إذا تبي)</h3><input inputmode="numeric" maxlength="4" placeholder="4 أرقام" value="${esc(D.pin)}" oninput="D.pin=this.value;saveSetup()"><p class="mu">يقلل فتح لوحة الأدوار بالخطأ، لكنه ليس حماية تشفيرية قوية (أربعة أرقام فقط). لا تستخدم رقمًا مهمًا أو كلمة مرور أخرى؛ لا يُحفظ الرمز الأصلي ضمن إعدادات الأسماء.</p>
<label class="chk"><input type="checkbox" ${D.rev?'checked':''} onchange="D.rev=this.checked?1:0;saveSetup()"> نكشفو دور اللي يخرج من اللعبة</label></div>
<div class="card"><h3>الراوي الصوتي والإعدادات <span class="badge">إلقاء حواري</span></h3><p class="mu">سرد عربي حواري بإيقاع متغيّر ووقفات طبيعية وتصاعد درامي. جودة الصوت تعتمد على الأصوات العربية المتاحة في جهازك؛ لا يوجد استنساخ لصوت شخص بعينه.</p>
<label class="chk"><input type="checkbox" ${S.snd?'checked':''} onchange="ss('snd',this.checked?1:0);beep('on')"> مؤثرات صوتية للمراحل والتنبيهات</label>
<label class="chk"><input type="checkbox" ${S.nar?'checked':''} onchange="ss('nar',this.checked?1:0);if(this.checked)testNarrator()"> تفعيل الراوي الصوتي الدرامي</label>
${vs.length?`<div class="rl"><b>نبرة / صوت الجهاز</b><select onchange="ss('vUri',this.value);testNarrator()"><option value="">تلقائي (أفضل صوت عربي)</option>${vs.map(v=>`<option value="${esc(v.voiceURI)}" ${S.vUri===v.voiceURI?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select></div>`:'<p class="mu" style="color:#e7a1a8">لم يظهر صوت عربي بعد. جرّب زر «الصوت» أعلى الصفحة ثم «إعادة فحص الأصوات». إذا بقيت القائمة فارغة، ثبّت صوت تحويل النص إلى كلام بالعربية في Windows.</p>'}
<div class="rl"><b>أسلوب الإلقاء</b><select onchange="ss('tone',this.value);testNarrator()"><option value="adnan" ${S.tone=='adnan'?'selected':''}>حواري حماسي (سرد يوتيوبي)</option><option value="dramatic" ${S.tone=='dramatic'?'selected':''}>غامض وهادئ</option><option value="fast" ${S.tone=='fast'?'selected':''}>سريع ومباشر</option></select></div>
<label class="mu">سرعة الإلقاء (${S.rate}) <input type="range" min="0.75" max="1.25" step="0.05" value="${S.rate}" onchange="ss('rate',+this.value);render()"></label>
<label class="mu">مستوى الصوت (${Math.round(S.vol*100)}%) <input type="range" min="0" max="1" step=".1" value="${S.vol}" onchange="ss('vol',+this.value);beep('on');render()"></label>
<button class="btn gold" type="button" onclick="testNarrator()">🔊 جرّب صوت الراوي الآن</button>
<label class="chk"><input type="checkbox" ${S.lw?'checked':''} onchange="ss('lw',this.checked?1:0)"> كلمة أخيرة 30 ثانية للي يخرج</label>
<div class="two"><label class="mu">وقت النقاش (ثانية)<input type="number" min="30" max="600" step="10" value="${S.disc}" onchange="ss('disc',Math.max(30,Math.min(600,+this.value||120)));render()"></label><label class="mu">وقت المتكلم (ثانية)<input type="number" min="10" max="180" step="5" value="${S.spk}" onchange="ss('spk',Math.max(10,Math.min(180,+this.value||45)));render()"></label></div></div>
<details><summary>القواعد في هالنسخة</summary><p>الليل يمشي بالترتيب: المافيا تقتل ثم تسكّت، الدكتور ينقذ، الحارس يحمي، المراقب يراقب، المحقق يسأل، القناص يضرب. المحامي يحمي من الإقصاء بالتصويت مرة واحدة، والعمدة صوته يحسب بصوتين. المافيا تغلب لما يتساوى عددها مع الباقي، والربع يغلبو لما تخلص المافيا.</p></details>
<button class="btn red" onclick="startGame()">اخلط ووزّع الورق</button>
<p class="lg">على جوالك: ${s.g} لعبة · المافيا غلبت ${s.m} · الربع غلبو ${s.c}</p>
<div class="two"><button class="btn gold" onclick="go('stats')">الإحصائيات</button><button class="btn gold" onclick="go('guide')">دليل الأدوار</button></div>
<div class="ft">HAKAM MAFIA · الإصدار 1.6.0<br>صنع عبدالرحمن محمد ضو</div>`;
}

function testNarrator(){
  unlockAudio();
  S.nar=1;ss('nar',1);
  const line='يا أهلاً وسهلاً بكم في ليلة جديدة من مافيا الشارع... الكل يغمض عيونه، واللعبة تبدأ الآن!';
  say(line,{mood:'adnan',force:true});
  setTimeout(refreshAudioStatus,300);
}

async function startGame(){
  unlockAudio();
  const n=tot(),m=mc();
  if(!Number.isInteger(n)||n<4)return toast('الأقل 4 لاعبين');
  if(n>20)return toast('الحد الأقصى 20 لاعبًا');
  if(SINGLETON_ROLES.some(k=>(D.c[k]||0)>1))return toast('الأدوار الخاصة الفريدة لا تتكرر في هذه النسخة');
  if(!m)return toast('لازم مافيا واحد على الأقل');
  if(!(D.c.mk||D.c.mks))return toast('أضف دور مافيا قادرًا على القتل (مافيا قتل أو قتل وإسكات)');
  if(m>=n-m)return toast('لازم الباقي يكون أكثر من المافيا');
  if(D.pin&&!/^\d{4}$/.test(D.pin))return toast('الرمز لازم 4 أرقام');
  if(D.pin&&(!window.crypto||!crypto.subtle))return toast('حماية الرمز تحتاج متصفحًا يدعم التشفير؛ افتح اللعبة عبر HTTPS أو اترك الرمز فارغًا');
  saveSetup();
  const rawRoles=RK.flatMap(k=>Array(D.c[k]||0).fill(k));
  if(rawRoles.length!==n)return toast('هناك خلل في عدد الأدوار؛ أعد ضبط الرزمة');
  const roles=shuffle(rawRoles);
  const playerNames=Array.from({length:n},(_,i)=>(D.names[i]||'').trim()||'لاعب '+(i+1));
  const nameKeys=playerNames.map(x=>x.normalize('NFKC').toLocaleLowerCase());
  if(new Set(nameKeys).size!==n)return toast('اجعل أسماء اللاعبين مختلفة حتى لا تختلط إحصائياتهم');
  G={
    n,rot:rnd(n),qr:0,cur:-1,lv:n>14&&innerWidth<500,eventName:D.eventName.trim(),
    names:playerNames,
    roles,dealt:[],alive:roles.map(()=>1),sil:-1,lawUsed:0,
    round:1,used:0,log:[],events:[],t0:Date.now(),
    pin:D.pin?await H(D.pin):'',rev:D.rev,phase:'night',N:{},s:0,ann:'',win:'',vt:null,pendingSecret:null,pendingLaw:null
  };
  U.length=0;left=0;V='deal';wake();sv();toast('تم خلط الأوراق بنجاح');render();
}
function resume(){
  unlockAudio();
  const saved=ld(),x=saved&&saved.G,view=saved&&saved.V;
  const baseValid=x&&Number.isInteger(x.n)&&x.n>=4&&x.n<=20&&Array.isArray(x.roles)&&x.roles.length===x.n&&x.roles.every(k=>RK.includes(k))&&Array.isArray(x.names)&&x.names.length===x.n&&x.names.every(n=>typeof n==='string')&&Array.isArray(x.alive)&&x.alive.length===x.n&&x.alive.every(v=>v===0||v===1||v===true||v===false)&&Array.isArray(x.dealt)&&x.dealt.every(i=>Number.isInteger(i)&&i>=0&&i<x.n);
  const dealValid=view==='deal'&&baseValid&&x.phase==='night';
  const gamePhases=['night','day','hunt','end','vote','lw'];
  const gameValid=view==='game'&&baseValid&&gamePhases.includes(x.phase);
  if(!dealValid&&!gameValid){toast('لا توجد جلسة محفوظة صالحة أو أن بياناتها غير مكتملة');return}
  if(gameValid&&x.phase==='end'&&!['maf','cit','jok'].includes(x.win)){toast('نتيجة الجلسة المحفوظة غير صالحة');return}
  G=x;V=view;
  if(V==='game'){
    if(G.phase==='night'){
      if(!Array.isArray(G.steps)||!G.steps.every(k=>['kill','sil','doc','grd','snp','obs','inv'].includes(k))||!Number.isInteger(G.s)||G.s<0||G.s>G.steps.length){toast('بيانات مرحلة الليل غير مكتملة؛ ابدأ جولة جديدة');return}
      if(!G.N||typeof G.N!=='object')G.N={};
    }
    if(G.phase==='vote'){if(!G.vs||typeof G.vs!=='object')G.vs={v:{}};if(!G.vs.v||typeof G.vs.v!=='object'||Array.isArray(G.vs.v))G.vs.v={};if(Array.isArray(G.vs.c))G.vs.c=G.vs.c.filter(i=>Number.isInteger(i)&&i>=0&&i<G.n&&G.alive[i]);}
    if(!Array.isArray(G.log))G.log=[];
    if(!Array.isArray(G.events))G.events=[];
    if(!Number.isInteger(G.round)||G.round<1)G.round=1;
    if(!G.N||typeof G.N!=='object'||Array.isArray(G.N))G.N={};
    if(!Number.isInteger(G.cur))G.cur=-1;
    if(!Number.isInteger(G.sil))G.sil=-1;
    G.alive=G.alive.map(v=>v?1:0);
  }
  const fallback=G.phase==='lw'?30:G.phase==='day'?S.disc:0;
  left=Math.max(0,Math.min(600,Math.floor(Number(saved.left??fallback)||0)));
  wake();sv();render();
  if(G.pendingSecret)showNightSecret();else if(G.pendingLaw!==null&&G.pendingLaw!==undefined)showPendingLaw();
}

/* ---------- الطاولة الدائرية ---------- */
function tbl(nm,f,rot=0){
  const n=nm.length,R=.34,w=n<2?20:Math.max(9,Math.min(20,2*R*Math.sin(Math.PI/n)*92)),tiny=w<12.5;
  return`<div class="tb${tiny?' tiny':''}"><div class="lg0">HAKAM<br>MAFIA</div>${nm.map((s,i)=>{
    const o=f(i),an=2*Math.PI*((i+rot)%n)/n-Math.PI/2,tg=o.a?'button':'div';
    return`<${tg} ${o.a?`onclick="${o.a}"`:''} ${o.title?`title="${esc(o.title)}"`:''} ${o.a?'':'aria-disabled="true"'} class="st ${o.c||''}" style="--w:${w.toFixed(1)};left:${(50+R*100*Math.cos(an)).toFixed(1)}%;top:${(50+R*100*Math.sin(an)).toFixed(1)}%"><b>${i+1}</b><span>${esc(s)}${o.t?`<em>${esc(o.t)}</em>`:''}</span></${tg}>`;
  }).join('')}</div>`+(tiny?`<p class="lg">${nm.map((s,i)=>`${i+1} ${esc(s)}`).join(' · ')}</p>`:'');
}
function T(act,s,done,lk=1,blockedLabel=null){
  const dn=i=>!!(done&&done(i)),
  reason=i=>blockedLabel?blockedLabel(i):'',
  cl=i=>(G.alive[i]?'':'dead ')+(dn(i)&&lk?'done blocked ':'')+(s===i?'sel ':'')+(G.sil===i?'sil ':'')+(G.cur===i&&(G.phase=='day'||G.phase=='lw')?'cur ':''),
  ac=i=>G.alive[i]&&!(dn(i)&&lk)?act(i):'',
  tg=`<button class="btn gold" onclick="G.lv=!G.lv;render()">${G.lv?'عرض الطاولة':'عرض قائمة'}</button>`;
  if(G.lv)return`<div class="grid">${G.names.map((n,i)=>{const a=ac(i),t=a?'button':'div',why=reason(i);return`<${t} ${a?`onclick="${a}"`:''} class="pl ${cl(i)}" ${!a?'aria-disabled="true"':''}>${esc(n)}${why?`<small class="pl-note">${esc(why)}</small>`:G.sil===i?'<span>متسكّت</span>':''}</${t}>`}).join('')}</div>`+tg;
  return tbl(G.names,i=>({c:cl(i),a:ac(i),t:reason(i)||(G.sil===i?'متسكّت':''),title:reason(i)||''}),G.rot||0)+tg;
}
function rot(d){if(!G||V!=='deal'||!Number.isInteger(d))return;G.rot=((G.rot||0)+d+G.n)%G.n;sv();deal()}

/* ---------- توزيع الورق ---------- */
function deal(){
  const k=G.dealt.length,online=/^https?:\/\//i.test(location.href);
  if(!online)G.qr=0;
  $('#app').innerHTML=`<div class="fl"></div><h2>توزيع الورق</h2><p class="mu">اضغط على مقعدك، ثم اضغط مطولًا على البطاقة لكشف دورك. تأكد أن الشاشة لا يراها بقية اللاعبين.</p>
${T(i=>`peek(${i})`,null,i=>G.dealt.includes(i),1)}<div class="two"><button class="btn gold" onclick="rot(1)">دوّر الجلسة</button>${online?`<button class="btn gold" onclick="G.qr=G.qr?0:1;sv();deal()">${G.qr?'توزيع بتمرير الجوال':'توزيع بـ QR'}</button>`:`<button class="btn gold" onclick="toast('ميزة QR تتطلب فتح اللعبة من رابط HTTPS منشور')">معلومة QR</button>`}</div>${G.qr?'<p class="mu">كل لاعب يمسح الرمز من هاتفه لفتح بطاقته. من يحصل على الرابط يستطيع رؤية الدور، لذلك لا تعرض الرمز إلا لصاحبه.</p>':!online?'<p class="mu">التوزيع بتمرير الهاتف يعمل دون إنترنت. لفتح بطاقة QR على هاتف آخر، انشر اللعبة أولًا على رابط HTTPS.</p>':''}
${k==G.n?`<button class="btn red" onclick="startNight()">ابدأ الليلة الأولى</button>`:`<p class="mu">${k} من ${G.n} استلموا أوراقهم</p>`}`;
}
function peek(i){
  if(!G||V!=='deal'||!Number.isInteger(i)||i<0||i>=G.n||G.dealt.includes(i))return toast('هذه البطاقة استلمها اللاعب بالفعل أو أن المقعد غير صحيح');
  if(G.qr)return qrm(i);window._r=R[G.roles[i]];
  M(`<p class="mu" style="text-align:center">${esc(G.names[i])}</p>
<div id="cd" class="cd back" onpointerdown="sh(1)" onpointerup="sh(0)" onpointerleave="sh(0)" onpointercancel="sh(0)" oncontextmenu="return false"><span id="cf">دوس مطوّل تشوف دورك</span></div>
<button class="btn" onclick="fin(${i})">خلاص — سلّم الجوال</button>`);
}
function sh(v){const c=$('#cd');if(!c)return;const r=window._r;c.className='cd '+(v?'front':'back');c.innerHTML=v?`<b>${r.n}</b><small>${r.d}</small>`:'<span id="cf">دوس مطوّل تشوف دورك</span>'}
function fin(i){if(!G||V!=='deal'||!Number.isInteger(i)||i<0||i>=G.n)return toast('مقعد غير صالح');if(!G.dealt.includes(i))G.dealt.push(i);cm();sv();deal()}
function startNight(){if(!G||V!=='deal'||G.dealt.length!==G.n)return toast('يجب أن يستلم جميع اللاعبين بطاقاتهم أولاً');unlockAudio();V='game';nightInit();render()}

/* ---------- الليل ---------- */
const al=()=>G.names.map((_,i)=>i).filter(i=>G.alive[i]);
function nightInit(){
  G.phase='night';G.N={};G.s=0;G.pendingSecret=null;G.pendingLaw=null;sel=null;beep('night');
  sayOnce('n'+G.round,`حلّت الليلة ${G.round} على المدينة.. الكل يغمض عيونه، لا صوت ولا حركة.`,{mood:'adnan'});
  const s=[],h=f=>G.roles.some((r,i)=>G.alive[i]&&f(r));
  if(h(r=>r==='mk'||r==='mks'))s.push('kill');
  if(h(r=>r==='ms'||r==='mks'))s.push('sil');
  if(h(r=>r==='doc'))s.push('doc');
  if(h(r=>r==='grd'))s.push('grd');
  // Resolve the sniper's choice before the observer checks the night's activity.
  if(h(r=>r==='snp')&&!G.used)s.push('snp');
  if(h(r=>r==='obs'))s.push('obs');
  if(h(r=>r==='inv'))s.push('inv');
  G.steps=s;sv();
}

// One source of truth for all night target restrictions.
function nightTargetReason(action,i){
  if(!G||!Number.isInteger(i)||i<0||i>=G.n)return 'اختيار غير صالح';
  if(!G.alive[i])return 'خرج من اللعبة';
  if((action==='kill'||action==='sil')&&isM(G.roles[i]))return 'من المافيا — لا يجوز استهداف زميل';
  if(action==='sil'&&G.N&&G.N.kill===i)return 'تم اختياره للقتل هذه الليلة';
  if(action==='snp'){
    const sniperIndex=G.roles.findIndex((r,idx)=>r==='snp'&&G.alive[idx]);
    if(sniperIndex<0)return 'القناص غير متاح';
    if(i===sniperIndex)return 'القناص لا يستهدف نفسه';
  }
  return '';
}
const narBar=()=>`<div class="nar-box"><span>🎙️ الراوي: ${S.nar?'شغّال':'مكتوم'}</span><div class="acts"><button onclick="repeatNar()">أعد الصوت</button><button onclick="toggleNar()">${S.nar?'كتم':'تشغيل'}</button></div></div>`;
const bar=()=>`<div class="fl"></div><div class="bar"><span class="tag">الجولة ${G.round} · باقي ${al().length}</span><div class="acts"><button onclick="undo()">تراجع</button><button onclick="panel()">لوحة الحكم</button></div></div>`;

function night(){
  const k=G.steps[G.s];
  if(!k){
    sayOnce('e'+G.round,'انتهت تحركات الليل.. الكل مغمض، واستعدوا لطلوع الفجر!',{mood:'adnan'});
    $('#app').innerHTML=bar()+narBar()+`<h2>الليل خلص</h2><p class="mu">الكل لسا مغمّض عيونه. كي تكون جاهز، قلّهم يفتّحو.</p><button class="btn red" onclick="dawn()">طلّع الفجر</button>`;
    return;
  }
  const t=SX[k];
  sayOnce(G.round+'.'+G.s,t[1],{mood:'adnan'});
  const reason=i=>nightTargetReason(k,i);
  const blocked=i=>!!reason(i);
  const hint=(k==='kill'||k==='sil')
    ?'لا يمكن اختيار أي لاعب من المافيا. وفي الإسكات لا يمكن اختيار ضحية القتل نفسها.'
    :k==='snp'?'القناص لا يستطيع استهداف نفسه. يمكنه استهداف أي لاعب حي آخر.':'اختر لاعبًا حيًا، أو تخطَّ القدرة إن لم ترغب باستخدامها.';
  $('#app').innerHTML=bar()+narBar()+`<h2>${t[0]}</h2><p class="ann">${t[1]}</p><div class="night-rule">${hint}</div>
${T(i=>`sel=${i};night()`,sel,blocked,1,reason)}
<button class="btn red" ${sel==null?'disabled':''} onclick="nx(sel)">تمام — يغمّض عينيه</button>
<button class="btn gold" onclick="nx(null)">${k==='snp'?'يحتفظ بالرصاصة':'تجاوز هذا الدور'}</button>`;
}

function nx(v){
  if(!G||G.phase!=='night'||!Array.isArray(G.steps)||!G.steps[G.s])return toast('لا يوجد اختيار ليلي مفتوح الآن');
  const k=G.steps[G.s];
  if(v!==null&&v!==undefined){
    v=Number(v);
    const reason=nightTargetReason(k,v);
    if(reason)return toast(`لا يمكن اعتماد هذا الاختيار: ${reason}`);
  }else v=null;
  snap();G.N[k]=v;G.s++;sel=null;sv();
  if(k==='inv'&&v!=null){
    G.pendingSecret={type:'inv',target:v,mafia:isM(G.roles[v])};sv();showNightSecret();return;
  }
  if(k==='obs'&&v!=null){
    const targeted=(G.N.kill===v)||(G.N.sil===v)||(G.N.doc===v)||(G.N.grd===v)||(G.N.snp===v);
    G.pendingSecret={type:'obs',target:v,targeted};sv();showNightSecret();return;
  }
  night();
}
function showNightSecret(){
  const p=G&&G.pendingSecret;if(!p||!Number.isInteger(p.target)||p.target<0||p.target>=G.n)return;
  if(p.type==='inv'){
    M(`<h2>${esc(G.names[p.target])}</h2><p class="ann">${p.mafia?'مافيا. ارفع إبهامك لفوق للمحقق.':'مو مافيا. نزّل إبهامك للمحقق.'}</p><button class="btn red" onclick="closeNightSecret()">خلاص</button>`);
  }else if(p.type==='obs'){
    M(`<h2>مراقبة ${esc(G.names[p.target])}</h2><p class="ann">${p.targeted?'نعم، تم استهدافه أو لمسه ليلاً. أومئ للمراقب.':'لا، لم يقترب منه أحد هذه الليلة.'}</p><button class="btn red" onclick="closeNightSecret()">خلاص</button>`);
  }
}
function closeNightSecret(){if(!G||!G.pendingSecret)return;G.pendingSecret=null;sv();cm();night()}

function resolveNightDeaths(N=G.N){
  const deaths=[];
  const aliveIndex=i=>Number.isInteger(i)&&i>=0&&i<G.n&&!!G.alive[i];
  const target=N.kill;
  if(aliveIndex(target)&&!isM(G.roles[target])){
    const savedByDoctor=N.doc===target&&aliveIndex(N.doc);
    const savedByGuard=N.grd===target&&aliveIndex(N.grd);
    if(!savedByDoctor){
      if(savedByGuard){
        const guardIndex=G.roles.findIndex((r,i)=>r==='grd'&&G.alive[i]);
        deaths.push(guardIndex>=0?guardIndex:target);
      }else deaths.push(target);
    }
  }
  if(aliveIndex(N.snp)){
    const sniperIndex=G.roles.findIndex((r,i)=>r==='snp'&&G.alive[i]);
    if(sniperIndex>=0&&N.snp!==sniperIndex){
      G.used=1;
      if(isM(G.roles[N.snp]))deaths.push(N.snp);
      else deaths.push(sniperIndex);
    }
  }
  return [...new Set(deaths.filter(aliveIndex))];
}
function dawn(){
  if(!G||G.phase!=='night'||!Array.isArray(G.steps)||G.s<G.steps.length)return toast('لم تنتهِ إجراءات الليل بعد');
  snap();const N=G.N;const d=resolveNightDeaths(N);
  d.forEach(i=>G.alive[i]=0);
  G.sil=N.sil!=null&&G.alive[N.sil]&&!isM(G.roles[N.sil])?N.sil:-1;
  G.ann=(d.length?`طاح الليلة: ${nm(d)}.`:'ليلة عدّت بسلام، ما مات حد.')+(G.sil>=0?` ${G.names[G.sil]} متسكّت طول النهار.`:'');
  G.log.push(`الجولة ${G.round} — ${G.ann}`);
  G.events.push({r:G.round,type:'dawn',dead:d.slice(),sil:G.sil});
  beep('dawn');
  const speechDawn=d.length
    ?`افتحوا عيونكم.. طلعت الشمس على خبر صادم! ${G.ann}`
    :`افتحوا عيونكم.. صباح الخير يا أهل المدينة، ليلة عدّت بسلام وما خسرنا حد!${G.sil>=0?` لكن ${G.names[G.sil]} ممنوع من الكلام اليوم!`:''}`;
  say(speechDawn,{mood:'adnan'});
  if(!chk()){G.phase='day';left=S.disc;G.vt=null;G.cur=-1;sv();render()}
}
const nm=a=>a.map(i=>G.names[i]+(G.rev?` (${R[G.roles[i]].n})`:'')).join('، ');
function chk(){
  const m=G.roles.filter((r,i)=>G.alive[i]&&isM(r)).length,c=G.roles.filter((r,i)=>G.alive[i]&&!isM(r)).length;
  if(!m)return finish('cit');if(m>=c)return finish('maf');return false;
}
function nextRound(){if(!G||G.phase==='end')return;G.round++;G.sil=-1;G.cur=-1;nightInit();render()}

/* ---------- النهار ---------- */
function day(){
  $('#app').innerHTML=bar()+narBar()+`<h2>النهار</h2><p class="ann">${esc(G.ann)}</p>
<div class="card"><div class="tm" id="tm"></div><div class="two"><button class="btn" id="tb" onclick="tgl()">${timer?'وقّف':'ابدأ النقاش'}</button><button class="btn gold" onclick="left=S.disc;sv();tm()">من الأول</button></div><button class="btn gold" onclick="nxt()">المتكلم التالي (${S.spk} ث)</button>${G.cur>=0?`<p class="ann">المتكلم: ${esc(G.names[G.cur])}</p>`:''}</div>
<h3>التصويت</h3>${T(i=>`G.vt=${i};day()`,G.vt)}
<button class="btn red" onclick="vstart()">سجّل الأصوات</button><button class="btn" ${G.vt==null?'disabled':''} onclick="if(confirm('هذا إقصاء يدوي يتجاوز التصويت. هل تريد المتابعة؟'))vote(G.vt)">إقصاء يدوي (تجاوز التصويت)</button>
<button class="btn gold" onclick="vote(-1)">ما حد يخرج اليوم</button>`;tm();
}
function tm(){const e=$('#tm');if(e)e.textContent=Math.floor(left/60)+':'+String(Math.max(left,0)%60).padStart(2,'0')}
function tgl(){
  const b=$('#tb');
  if(timer){clearInterval(timer);timer=null;b.textContent='كمّل';sv()}
  else{
    b.textContent='وقّف';sv();
    timer=setInterval(()=>{
      left=Math.max(0,left-1);tm();sv();
      if(left<=0){clearInterval(timer);timer=null;b.textContent='خلص الوقت';beep('tick');say('انتهى الوقت! حان وقت القرار.',{mood:'adnan'});try{navigator.vibrate(600)}catch(e){}}
    },1000);
  }
}

function vote(i){
  if(!G||!['day','vote'].includes(G.phase))return toast('التصويت غير متاح في هذه المرحلة');
  if(G.pendingLaw!==null&&G.pendingLaw!==undefined)return toast('احسم قرار المحامي أولاً');
  if(i!==-1&&(!Number.isInteger(i)||i<0||i>=G.n||!G.alive[i]||(G.phase==='vote'&&G.vs&&Array.isArray(G.vs.c)&&!G.vs.c.includes(i))))return toast('اختيار اللاعب غير صالح أو أنه خرج من اللعبة');
  snap();G.vs=null;if(timer){clearInterval(timer);timer=null}
  if(i<0){
    G.log.push(`الجولة ${G.round} — ما حد خرج`);
    say('انتهى التصويت ولم يخرج أحد اليوم.. التوتر يزداد في المدينة.',{mood:'adnan'});
    return nextRound();
  }
  const hasLaw=!G.lawUsed&&G.roles.some((r,idx)=>G.alive[idx]&&r=='law');
  if(hasLaw){G.pendingLaw=i;sv();showPendingLaw();return;}
  G.pendingLaw=null;proceedElim(i);
}
function showPendingLaw(){
  if(!G||!Number.isInteger(G.pendingLaw)||!G.alive[G.pendingLaw]||G.lawUsed||!G.roles.some((r,idx)=>G.alive[idx]&&r==='law'))return;
  const i=G.pendingLaw;
  M(`<h3>قدرة المحامي</h3><p class="ann">هل يتدخل المحامي ويحصّن <b>${esc(G.names[i])}</b> من الإقصاء هذه المرة؟</p><button class="btn red" onclick="cm();useLawyer(${i})">نعم — حصّنه (تُستخدم مرة واحدة)</button><button class="btn gold" onclick="cm();proceedElim(${i})">لا — يخرج</button>`);
}
function useLawyer(i){
  if(!G||!['day','vote'].includes(G.phase)||!Number.isInteger(i)||i<0||i>=G.n||!G.alive[i]||G.pendingLaw!==i||G.lawUsed||!G.roles.some((r,idx)=>r==='law'&&G.alive[idx]))return toast('لا يمكن استخدام قدرة المحامي الآن');
  G.pendingLaw=null;G.lawUsed=1;
  G.log.push(`الجولة ${G.round} — المحامي تدخّل وأنقذ ${G.names[i]} من الإقصاء`);
  say(`مفاجأة! المحامي يتدخل في اللحظة الأخيرة وينقذ ${G.names[i]} من الإقصاء!`,{mood:'adnan'});
  nextRound();
}
function proceedElim(i){
  if(!G||!['day','vote'].includes(G.phase)||!Number.isInteger(i)||i<0||i>=G.n||!G.alive[i]||(G.pendingLaw!==null&&G.pendingLaw!==undefined&&G.pendingLaw!==i))return toast('هذا اللاعب خرج بالفعل أو أن الاختيار غير صالح');
  G.pendingLaw=null;G.alive[i]=0;beep('out');const r=G.roles[i];
  const line=`الجولة ${G.round} — طلّعوا ${nm([i])}`;
  G.log.push(line);
  G.events.push({r:G.round,type:'vote',out:i,role:r});
  say(`قررت المدينة إقصاء ${G.names[i]}${G.rev?`.. واللي طلع دوره ${R[r].n}!`:'!'}`,{mood:'adnan'});
  if(r=='jok'){G.jn=i;return finish('jok')}
  if(r=='hnt'&&al().length>1){G.phase='hunt';sel=null;sv();return render()}
  if(!chk())S.lw?lastw(i):nextRound();
}

function hunt(){
  $('#app').innerHTML=bar()+narBar()+`<h2>الصيّاد يرد الطلقة</h2><p class="ann">قبل ما يروح، على منو يضرب؟</p>
${T(i=>`sel=${i};hunt()`,sel)}
<button class="btn red" ${sel==null?'disabled':''} onclick="shoot(sel)">اضرب</button><button class="btn gold" onclick="shoot(null)">ما يضرب حد</button>`;
}
function shoot(v){
  if(!G||G.phase!=='hunt')return toast('قدرة الصياد غير متاحة الآن');
  if(v!==null&&v!==undefined&&(!Number.isInteger(Number(v))||Number(v)<0||Number(v)>=G.n||!G.alive[Number(v)]))return toast('هدف الصياد غير صالح');
  if(v!==null&&v!==undefined)v=Number(v);
  snap();
  if(v!=null){
    G.alive[v]=0;
    G.log.push(`الجولة ${G.round} — الصيّاد ضرب ${nm([v])}`);
    say(`الصيّاد لا يرحل وحيداً! أطلق رصاصته الأخيرة وأسقط ${G.names[v]}!`,{mood:'adnan'});
  }
  if(!chk())nextRound();
}

/* ---------- النهاية ---------- */
function finish(w){
  if(!G||G.phase==='end'||!['maf','cit','jok'].includes(w))return false;
  G.pendingSecret=null;G.pendingLaw=null;G.phase='end';G.win=w;
  const dur=Math.max(1,Math.round((Date.now()-G.t0)/60000));
  const titleMap={maf:['المافيا غلبت','الشارع صار لهم'],cit:['الربع غلبو المافيا','المدينة نظيفة'],jok:['المهرج ضحك عليكم',G.names[G.jn]+' طلّعوه بالتصويت']}[w];
  try{const statsNow=st();statsNow.g++;w==='maf'?statsNow.m++:w==='cit'&&statsNow.c++;localStorage.setItem('mafia.st',JSON.stringify(statsNow))}catch(e){}
  try{
    const h=hist();
    h.push({
      t:Date.now(),n:G.n,w,r:G.round,m:dur,event:String(G.eventName||''),
      p:G.names.map((x,i)=>[x,G.roles[i],G.alive[i],G.sil===i?1:0])
    });
    localStorage.setItem('mafia.h',JSON.stringify(h.slice(-200)));
  }catch(e){}
  beep('win');
  say(`انتهت الحكاية! ${titleMap[0]}.. ${titleMap[1]}!`,{mood:'adnan'});
  sv();render();return true;
}

function printSessionReport(){\n  if(!G||G.phase!=='end')return toast('تقرير الجلسة متاح بعد انتهائها');\n  window.print();\n}\n\nfunction end(){
  const w=G.win,T={maf:['المافيا غلبت','الشارع صار لهم'],cit:['الربع غلبو المافيا','المدينة نظيفة'],jok:['المهرج ضحك عليكم',G.names[G.jn]+' طلّعوه بالتصويت']}[w];
  $('#app').innerHTML=`<div class="fl"></div><h1>${T[0]}<small>${T[1]} · ${G.round} جولات · ${Math.max(1,Math.round((Date.now()-G.t0)/60000))} دقيقة${G.eventName?` · ${esc(G.eventName)}`:''}</small></h1>
<div class="card"><h3>الأدوار والنتائج</h3><table>${G.names.map((n,i)=>`<tr><td>${esc(n)}</td><td>${R[G.roles[i]].n}</td><td>${G.alive[i]?'نجا':'خرج'}</td></tr>`).join('')}</table></div>
<div class="card"><h3>سجل الأحداث</h3>${G.log.map(l=>`<p class="lg">${esc(l)}</p>`).join('')}</div>
<button class="btn gold" onclick="printSessionReport()">تصدير تقرير الجلسة PDF</button><button class="btn gold" onclick="undo()">تراجع عن آخر خطوة</button><button class="btn red" onclick="newGame()">جولة جديدة</button><div class="ft">HAKAM MAFIA · الإصدار المحسّن<br>صنع عبدالرحمن محمد ضو</div>`;
}
function newGame(){if(timer){clearInterval(timer);timer=null}stopAllSpeech();lastNarr='';U.length=0;G=null;left=0;V='setup';try{localStorage.removeItem('mafia.g')}catch(e){}cm();render()}

/* ---------- لوحة الحكم ---------- */
function panel(){G.pin?M(`<h3>لوحة الحكم</h3><p class="mu">دخّل الرمز.</p><input id="pp" inputmode="numeric" maxlength="4" placeholder="4 أرقام"><button class="btn red" onclick="unlock()">افتح</button><button class="btn" onclick="cm()">سكّر</button>`):showP()}
async function unlock(){try{if(await H($('#pp').value)===G.pin)showP();else toast('الرمز غلط')}catch(e){toast('تعذّر التحقق من الرمز في هذا المتصفح')}}
/* ---------- QR مُحسّن مع منطقة هادئة وعمل دون إنترنت عبر رابط مدمج ---------- */
const QE=[10,16,26,18,24,16,18,22,22,26],QB=[1,1,1,2,2,4,4,4,5,5];
const gm=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*285);z^=((y>>>i)&1)*x}return z};
function qr(txt){const by=[...new TextEncoder().encode(txt)],raw=q=>{let r=(16*q+128)*q+64;if(q>1){const a=Math.floor(q/7)+2;r-=(25*a-10)*a-55;if(q>6)r-=36}return r>>3};
let v=1,cap;for(;v<=10;v++){cap=raw(v)-QE[v-1]*QB[v-1];if(4+(v<10?8:16)+8*by.length<=cap*8)break}
if(v>10)return null;
const bits=[],put=(x,k)=>{for(let i=k-1;i>=0;i--)bits.push((x>>>i)&1)};
put(4,4);put(by.length,v<10?8:16);by.forEach(b=>put(b,8));put(0,Math.min(4,cap*8-bits.length));
while(bits.length%8)bits.push(0);for(let p=236;bits.length<cap*8;p^=253)put(p,8);
const dat=[];for(let i=0;i<bits.length;i+=8)dat.push(parseInt(bits.slice(i,i+8).join(''),2));
const ne=QE[v-1],nb=QB[v-1],tot=raw(v),ns=nb-tot%nb,sl=Math.floor(tot/nb),gen=Array(ne).fill(0);gen[ne-1]=1;
for(let i=0,r=1;i<ne;i++){for(let j=0;j<ne;j++){gen[j]=gm(gen[j],r);if(j+1<ne)gen[j]^=gen[j+1]}r=gm(r,2)}
const blk=[];for(let i=0,k=0;i<nb;i++){const d=dat.slice(k,k+sl-ne+(i<ns?0:1));k+=d.length;const rem=gen.map(()=>0);
d.forEach(b=>{const f=b^rem.shift();rem.push(0);gen.forEach((c,j)=>rem[j]^=gm(c,f))});if(i<ns)d.push(0);blk.push(d.concat(rem))}
const out=[];for(let i=0;i<blk[0].length;i++)blk.forEach((b,j)=>{if(i!=sl-ne||j>=ns)out.push(b[i])});
const n=17+4*v,m=Array.from({length:n},()=>Array(n).fill(0)),fn=Array.from({length:n},()=>Array(n).fill(0)),sf=(x,y,d)=>{m[y][x]=d?1:0;fn[y][x]=1};
for(let i=0;i<n;i++){sf(6,i,i%2==0);sf(i,6,i%2==0)}
[[3,3],[n-4,3],[3,n-4]].forEach(([cx,cy])=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy,d=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&x<n&&y>=0&&y<n)sf(x,y,d!=2&&d!=4)}});
const ap=[];if(v>1){const na=Math.floor(v/7)+2,st=Math.ceil((v*4+4)/(na*2-2))*2;ap.push(6);for(let p=n-7;ap.length<na;p-=st)ap.splice(1,0,p)}
ap.forEach((a,i)=>ap.forEach((b,j)=>{if((!i&&!j)||(!i&&j==ap.length-1)||(i==ap.length-1&&!j))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)sf(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!=1)}));
const fmt=k=>{let r=k;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((k<<10)|r)^0x5412,g=i=>(b>>>i)&1;
for(let i=0;i<=5;i++)sf(8,i,g(i));sf(8,7,g(6));sf(8,8,g(7));sf(7,8,g(8));for(let i=9;i<15;i++)sf(14-i,8,g(i));
for(let i=0;i<8;i++)sf(n-1-i,8,g(i));for(let i=8;i<15;i++)sf(8,n-15+i,g(i));sf(8,n-8,1)};
if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(v<<12)|r;for(let i=0;i<18;i++){const d=(b>>>i)&1,a=n-11+i%3,c=Math.floor(i/3);sf(a,c,d);sf(c,a,d)}}
fmt(0);
for(let i=0,right=n-1;right>=1;right-=2){if(right==6)right=5;for(let vt=0;vt<n;vt++)for(let j=0;j<2;j++){const x=right-j,y=((right+1)&2)==0?n-1-vt:vt;if(!fn[y][x]&&i<out.length*8){m[y][x]=(out[i>>>3]>>>(7-(i&7)))&1;i++}}}
const mf=[(x,y)=>(x+y)%2==0,(x,y)=>y%2==0,(x,y)=>x%3==0,(x,y)=>(x+y)%3==0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2==0,(x,y)=>x*y%2+x*y%3==0,(x,y)=>(x*y%2+x*y%3)%2==0,(x,y)=>((x+y)%2+x*y%3)%2==0];
const mask=k=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fn[y][x]&&mf[k](x,y))m[y][x]^=1};
const pen=()=>{let p=0,d=0;for(let a=0;a<n;a++)for(let t=0;t<2;t++){let run=1;for(let b=1;b<n;b++){const c=t?m[b][a]:m[a][b],e=t?m[b-1][a]:m[a][b-1];if(c==e){run++;if(run==5)p+=3;else if(run>5)p++}else run=1}}
for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const c=m[y][x];if(c==m[y][x+1]&&c==m[y+1][x]&&c==m[y+1][x+1])p+=3}
m.forEach(r=>r.forEach(c=>d+=c));return p+(Math.ceil(Math.abs(d*20-n*n*10)/(n*n))-1)*10};
let best=0,bp=1e9;for(let k=0;k<8;k++){mask(k);fmt(k);const p=pen();if(p<bp){bp=p;best=k}mask(k)}
mask(best);fmt(best);return m}

function qsvg(t){
  const m=qr(t);if(!m)return'';const n=m.length,pad=6;let d='';
  m.forEach((r,y)=>{for(let x=0;x<n;x++)if(r[x]){let e=x;while(e<n&&r[e])e++;d+=`M${x+pad} ${y+pad}h${e-x}v1h-${e-x}z`;x=e}});
  return`<svg viewBox="0 0 ${n+pad*2} ${n+pad*2}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="100%" height="100%" fill="#ffffff"/><path d="${d}" fill="#000000"/></svg>`;
}

const b64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));

/* توليد رابط نظيف وقصير ليعمل الكود من أي جوال أو سيرفر محلي، أو نص واضح عند الفتح كملف محلي */
function lk(i){
  const payload=b64(G.roles[i]+'|'+(i+1)+'|'+G.names[i]);
  const base=location.href.split('#')[0];
  if(/^https?:\/\//i.test(base)){
    return base+'#c='+payload;
  }
  return `HAKAM MAFIA\nاللاعب: ${G.names[i]}\nالمقعد: ${i+1}\nالدور: ${R[G.roles[i]].n}\n${R[G.roles[i]].d}`;
}

function qrm(i){
  const target=lk(i);
  const isLocal=!(/^https?:\/\//i.test(location.href));
  const s=qsvg(target);
  M(`<p class="mu" style="text-align:center"><b>${esc(G.names[i])}</b> — مقعد ${i+1}</p>
<div class="qb">${s||'<p class="mu" style="padding:12px;color:#333">البيانات طويلة، استعمل زر النسخ.</p>'}</div>
<p class="mu" style="text-align:center">${isLocal
  ?'التشغيل المحلي لا يفتح بطاقة سرية على هاتف آخر؛ رمز QR سيحمل نصًا فقط. انشر الموقع على HTTPS لتفعيل مشاركة البطاقات.'
  :'خلّيه يصوّر الكود بكاميرا جواله لفتح بطاقته السرية.'}</p>
<button class="btn" onclick="fin(${i})">تم — صوّر الكود</button>
<button class="btn gold" onclick="shr(${i})">انسخ أو أرسل البطاقة</button>`);
}
function shr(i){
  const u=lk(i);
  if(navigator.share)navigator.share({title:'بطاقتك في مافيا الشارع',text:u}).catch(()=>{});
  else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>toast('تم نسخ البطاقة/الرابط')).catch(()=>toast('تعذّر النسخ'));
  else toast('جوالك لا يدعم النسخ');
}
function cardView(){
  const c=window._c;
  if(!c){$('#app').innerHTML='<div class="fl"></div><h2>الرابط مو صحيح</h2><p class="mu">اطلب من الحكم يعيد لك الكود.</p>';return}
  window._r=R[c.r];
  $('#app').innerHTML=`<div class="fl"></div><h2>أهلاً ${esc(c.n)}</h2><p class="mu">مقعدك رقم ${esc(c.s)}. دوس مطوّل على الورقة تشوف دورك، وما تفرّجها لحد.</p><div id="cd" class="cd back" onpointerdown="sh(1)" onpointerup="sh(0)" onpointerleave="sh(0)" onpointercancel="sh(0)" oncontextmenu="return false"><span id="cf">دوس مطوّل تشوف دورك</span></div><div class="ft">HAKAM MAFIA · الإصدار المحسّن — صنع عبدالرحمن محمد ضو</div>`;
}

/* ---------- مزايا الحكم ---------- */
const snap=()=>{try{U.push(JSON.stringify({G,left,V}));if(U.length>40)U.shift()}catch(e){}};
function undo(){
  if(!U.length)return toast('ما فيش شن يتراجع');
  if(G&&G.phase==='end'){try{const statsNow=st();statsNow.g=Math.max(0,statsNow.g-1);if(G.win==='maf')statsNow.m=Math.max(0,statsNow.m-1);else if(G.win==='cit')statsNow.c=Math.max(0,statsNow.c-1);localStorage.setItem('mafia.st',JSON.stringify(statsNow));const h=hist();h.pop();localStorage.setItem('mafia.h',JSON.stringify(h))}catch(e){}}
  const previous=JSON.parse(U.pop());
  if(previous&&previous.G){G=previous.G;left=Math.max(0,Number(previous.left)||0);V=previous.V||'game'}
  else{G=previous;V='game'}
  sel=null;if(timer){clearInterval(timer);timer=null}sv();cm();render();
}
function nxt(){const a=al().filter(i=>i!==G.sil);if(!a.length)return;G.cur=a[(a.indexOf(G.cur)+1)%a.length];left=S.spk;sv();say(`الكلمة الآن عند ${G.names[G.cur]}.. تفضل!`,{mood:'adnan'});day();if(!timer)tgl()}
function sug(){
  const N=tot();if(N<4)return toast('زيّد اللاعبين أول');
  const m=Math.max(1,Math.floor(N/4)),c={};
  ['mks','mk','ms','mk','mf'].slice(0,m).forEach(k=>c[k]=(c[k]||0)+1);
  if(N>=5)c.doc=1;if(N>=7)c.snp=1;if(N>=8)c.may=1;if(N>=10)c.inv=1;if(N>=11)c.obs=1;if(N>=12)c.law=1;if(N>=13)c.grd=1;
  c.cit=Math.max(0,N-Object.values(c).reduce((a,b)=>a+b,0));
  D.c=c;setup();
}

/* ---------- إعدادات، صوت، راوي صوتي محترف (محلي + سحابي احتياطي) ---------- */
const SD={snd:1,nar:1,lw:1,disc:120,spk:45,vol:.85,rate:.96,tone:'adnan',vUri:''};
let S={...SD};
try{Object.assign(S,JSON.parse(localStorage.getItem('mafia.s')||'{}'))}catch(e){}
S.disc=Math.round(Math.max(30,Math.min(600,Number(S.disc)||120)));S.spk=Math.round(Math.max(10,Math.min(180,Number(S.spk)||45)));S.vol=Math.max(0,Math.min(1,Number(S.vol)||0));S.rate=Math.max(.75,Math.min(1.25,Number(S.rate)||.96));if(!['adnan','dramatic','fast'].includes(S.tone))S.tone='adnan';
const ss=(k,v)=>{S[k]=v;try{localStorage.setItem('mafia.s',JSON.stringify(S))}catch(e){}};

let AC=null,cloudAudio=null;
function unlockAudio(){
  try{
    AC=AC||new(window.AudioContext||window.webkitAudioContext)();
    if(AC.state==='suspended')AC.resume();
  }catch(e){}
}
addEventListener('pointerdown',unlockAudio,{once:true,passive:true});

const SN={on:[[660,.1]],night:[[196,.45],[147,.65],[110,.8]],dawn:[[392,.14],[523,.14],[659,.18],[784,.35]],out:[[147,.25],[110,.55]],win:[[523,.14],[659,.14],[784,.14],[1047,.55]],tick:[[880,.12],[880,.12]]};
function beep(k){
  if(!S.snd)return;
  try{
    unlockAudio();
    let t=AC.currentTime;
    (SN[k]||[]).forEach(([f,d])=>{
      const o=AC.createOscillator(),g=AC.createGain();
      o.type=k=='out'||k=='night'?'sawtooth':'sine';
      o.frequency.value=f;
      g.gain.setValueAtTime(Math.max(.001,S.vol*.28),t);
      g.gain.exponentialRampToValueAtTime(.0001,t+d);
      o.connect(g);g.connect(AC.destination);
      o.start(t);o.stop(t+d);t+=d;
    });
  }catch(e){}
}

function getAllSpeechVoices(){
  try{return window.speechSynthesis?speechSynthesis.getVoices()||[]:[]}catch(e){return[]}
}
function getArabicVoices(){
  return getAllSpeechVoices().filter(v=>(v.lang||'').toLowerCase().startsWith('ar'));
}
function pickArabicVoice(){
  const vs=getArabicVoices();
  if(!vs.length)return null;
  if(S.vUri){const chosen=vs.find(v=>v.voiceURI===S.vUri);if(chosen)return chosen}
  const preferred=vs.find(v=>/naayf|hoda|google.*arab|microsoft.*arab|arabic.*(google|microsoft)|majed|tarik|maged|hamed/i.test(v.name));
  if(preferred)return preferred;
  const prefs=['ar-LY','ar-EG','ar-SA','ar-AE','ar-JO','ar-LB','ar'];
  for(const p of prefs){const found=vs.find(v=>(v.lang||'').toLowerCase().startsWith(p.toLowerCase()));if(found)return found}
  return vs[0];
}
function voiceStatusText(){
  if(!('speechSynthesis' in window))return 'هذا المتصفح لا يوفّر واجهة تحويل النص إلى كلام.';
  const all=getAllSpeechVoices(),ar=getArabicVoices();
  if(!all.length)return 'Brave لم يحمّل قائمة الأصوات بعد. اضغط «إعادة فحص الأصوات» أو أعد فتح الصفحة.';
  if(!ar.length)return `المتصفح يرى ${all.length} صوتًا، لكن لا يوجد بينها صوت عربي. يلزم تثبيت صوت تحويل النص إلى كلام باللغة العربية في Windows.`;
  const v=pickArabicVoice();
  return `تم العثور على ${ar.length} صوت عربي من أصل ${all.length}. الصوت المختار: ${v?v.name+' ('+v.lang+')':'تلقائي'}.`;
}
function refreshAudioStatus(){
  const el=$('#audioStatus');if(el)el.textContent=voiceStatusText();
  const select=$('#audioVoice');
  if(select){
    const current=select.value;
    const vs=getArabicVoices();
    select.innerHTML='<option value="">تلقائي — أفضل صوت عربي</option>'+vs.map(v=>`<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`).join('');
    select.value=vs.some(v=>v.voiceURI===current)?current:(S.vUri||'');
  }
}
function warmSpeechVoices(){
  if(!('speechSynthesis' in window))return;
  try{speechSynthesis.getVoices();speechSynthesis.resume()}catch(e){}
  setTimeout(()=>{try{speechSynthesis.getVoices();refreshAudioStatus()}catch(e){}},250);
  setTimeout(()=>{try{speechSynthesis.getVoices();refreshAudioStatus()}catch(e){}},1000);
}
function waitForVoices(timeoutMs=2200){
  if(!('speechSynthesis' in window))return Promise.resolve([]);
  const initial=getAllSpeechVoices();if(initial.length)return Promise.resolve(initial);
  return new Promise(resolve=>{
    let done=false,interval=null,timeout=null;
    const finish=()=>{
      const voices=getAllSpeechVoices();
      if(!voices.length)return;
      if(done)return;done=true;
      if(interval)clearInterval(interval);if(timeout)clearTimeout(timeout);
      try{speechSynthesis.removeEventListener('voiceschanged',finish)}catch(e){}
      resolve(voices);
    };
    try{speechSynthesis.addEventListener('voiceschanged',finish)}catch(e){}
    interval=setInterval(finish,160);
    timeout=setTimeout(()=>{
      if(done)return;done=true;clearInterval(interval);
      try{speechSynthesis.removeEventListener('voiceschanged',finish)}catch(e){}
      resolve(getAllSpeechVoices());
    },timeoutMs);
    try{speechSynthesis.getVoices()}catch(e){}
  });
}
function onVoicesChanged(){
  if(V==='setup')setup();
  refreshAudioStatus();
}
if('speechSynthesis' in window){
  try{speechSynthesis.addEventListener('voiceschanged',onVoicesChanged)}
  catch(e){speechSynthesis.onvoiceschanged=onVoicesChanged}
}
let speechToken=0;
function stopAllSpeech(){
  speechToken++;
  try{if(window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.resume()}}catch(e){}
}
function splitNarration(text){
  const compact=String(text).replace(/\s+/g,' ').trim();
  if(!compact)return[];
  const pieces=compact.match(/[^،؛.!؟:]+[،؛.!؟:]?/gu)||[compact];
  const out=[];
  for(const raw of pieces){
    const p=raw.trim();if(!p)continue;
    if(p.length<=125){out.push(p);continue}
    const words=p.split(/\s+/);let line='';
    for(const word of words){if((line+' '+word).trim().length>105&&line){out.push(line);line=word}else line=(line+' '+word).trim()}
    if(line)out.push(line);
  }
  return out;
}
async function say(t,opts={}){
  if(!t)return;
  lastNarr=t;
  if(!S.nar&&!opts.force)return;
  stopAllSpeech();
  const token=speechToken;
  if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){
    toast('تعذّر تشغيل الراوي: واجهة النطق غير متاحة في هذا المتصفح.');return;
  }
  await waitForVoices(2200);
  if(token!==speechToken)return;
  const voice=pickArabicVoice();
  if(!voice){
    toast('لم يعثر Brave على صوت عربي. ثبّت ميزة «تحويل النص إلى كلام» للغة العربية في Windows، ثم اضغط إعادة فحص الأصوات.');
    refreshAudioStatus();return;
  }
  const parts=splitNarration(t),mode=opts.mood||S.tone||'adnan';
  let index=0;
  let baseRate=Math.max(.75,Math.min(1.25,Number(S.rate)||.96));
  let basePitch=1.0;
  if(mode==='adnan'){baseRate*=.98;basePitch=1.02}
  else if(mode==='dramatic'){baseRate*=.86;basePitch=.94}
  else if(mode==='fast'){baseRate*=1.10;basePitch=1.04}
  const speakNext=()=>{
    if(token!==speechToken||(!S.nar&&!opts.force)||index>=parts.length)return;
    const phrase=parts[index++];
    const u=new SpeechSynthesisUtterance(phrase);
    u.voice=voice;u.lang=voice.lang||'ar-SA';u.volume=Math.max(0,Math.min(1,Number(S.vol)||0));
    const emphatic=/[!؟]$/.test(phrase);
    u.rate=Math.max(.72,Math.min(1.35,baseRate*(emphatic?1.025:(index===1?.97:1))));
    u.pitch=Math.max(.8,Math.min(1.2,basePitch+(emphatic?.025:0)));
    u.onend=()=>{if(token!==speechToken)return;const pause=/[.!؟]$/.test(phrase)?420:/[،؛:]$/.test(phrase)?240:130;setTimeout(speakNext,pause)};
    u.onerror=(event)=>{
      if(token!==speechToken||event.error==='canceled'||event.error==='interrupted')return;
      const why=event.error==='not-allowed'?'Brave منع تشغيل الصوت. اضغط زر اختبار الصوت بنفسك واسمح بالصوت للموقع.':`تعذّر تشغيل الصوت (${event.error||'خطأ غير معروف'}). جرّب صوتًا عربيًا آخر.`;
      toast(why);
    };
    try{speechSynthesis.resume();speechSynthesis.speak(u)}catch(e){toast('تعذّر بدء الراوي الصوتي في Brave.')}
  };
  setTimeout(speakNext,70);
}
function audioPanel(){
  unlockAudio();warmSpeechVoices();
  const vs=getArabicVoices();
  M(`<div class="audio-panel" dir="rtl"><h2>إعدادات الصوت</h2>
    <p class="mu">اختبر الراوي والمؤثرات، وتأكد أن Brave تعرّف على صوت عربي من جهازك.</p>
    <div id="audioStatus" class="audio-status">${esc(voiceStatusText())}</div>
    <label class="mu">الصوت العربي المتاح</label>
    <select id="audioVoice" onchange="ss('vUri',this.value);testNarrator()"><option value="">تلقائي — أفضل صوت عربي</option>${vs.map(v=>`<option value="${esc(v.voiceURI)}" ${S.vUri===v.voiceURI?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select>
    <div class="two"><button class="btn red" onclick="testNarrator()">اختبار الراوي 🎙️</button><button class="btn gold" onclick="testSound()">اختبار المؤثرات 🔔</button></div>
    <label class="mu">مستوى الصوت (${Math.round(S.vol*100)}%) <input type="range" min="0" max="1" step=".05" value="${S.vol}" oninput="ss('vol',+this.value);const v=$('#volLabel');if(v)v.textContent=Math.round(S.vol*100)+'%'" onchange="refreshAudioStatus()"></label><p id="volLabel" class="lg">${Math.round(S.vol*100)}%</p>
    <div class="audio-panel-note">في Brave: تأكد أن علامة الصوت في التبويب غير مكتومة، وارفع صوت Brave من «موزّع مستوى الصوت» في Windows. إذا لم يظهر صوت عربي، افتح إعدادات Windows ← الوقت واللغة ← اللغة والمنطقة ← العربية ← خيارات اللغة، ثم نزّل ميزة «تحويل النص إلى كلام» إن كانت متاحة. أعد تشغيل Brave واضغط «إعادة فحص الأصوات». اللعبة تستخدم صوت النظام ولا تنشئ صوتًا بشريًا مستقلًا.</div>
    <button class="btn gold" onclick="warmSpeechVoices();setTimeout(refreshAudioStatus,400);setTimeout(refreshAudioStatus,1200)">إعادة فحص الأصوات</button>
    <button class="btn" onclick="cm()">إغلاق</button></div>`);
  setTimeout(refreshAudioStatus,350);setTimeout(refreshAudioStatus,1200);
}
function testSound(){unlockAudio();beep('win');}
const sayOnce=(k,t,opts)=>{if(G&&G.said!==k){G.said=k;say(t,opts)}};
function repeatNar(){
  if(!lastNarr)return toast('لا يوجد نص مقروء بعد');
  S.nar=1;ss('nar',1);say(lastNarr,{force:true});
}
function toggleNar(){
  unlockAudio();const next=S.nar?0:1;ss('nar',next);
  if(!next)stopAllSpeech();else say(lastNarr||'الراوي الصوتي جاهز. تبدأ الحكاية الآن.',{force:true});
  render();
}

/* ---------- تصويت بالأصوات ---------- */
const tally=vs=>{
  const c={};
  Object.entries((vs&&vs.v)||{}).forEach(([voterIdx,target])=>{
    const voter=Number(voterIdx),t=Number(target);
    if(!Number.isInteger(voter)||voter<0||voter>=G.n||!G.alive[voter])return;
    if(!Number.isInteger(t)||t<0||t>=G.n||!G.alive[t]||t===voter||(Array.isArray(vs.c)&&!vs.c.includes(t)))return;
    const weight=G.roles[voter]==='may'?2:1;
    c[t]=(c[t]||0)+weight;
  });
  return c;
};
function vstart(){if(!G||G.phase!=='day')return toast('لا يمكن بدء التصويت في هذه المرحلة');snap();G.vs={v:{}};G.phase='vote';say('حان وقت الحسم! بدأ التصويت الآن.. حددوا اختيار كل لاعب.',{mood:'adnan'});sv();render()}
function vsheet(){
  const vs=G.vs,cs=vs.c||al(),c=tally(vs);
  $('#app').innerHTML=bar()+narBar()+`<h2>التصويت${vs.rv?' (إعادة)':''}</h2><p class="mu">اختار صوت كل لاعب. العمدة يُحسب صوته بصوتين تلقائياً.</p><div class="card">${al().map(i=>`<div class="rl"><b>${esc(G.names[i])}${G.roles[i]=='may'?' <span>(عمدة ×2)</span>':''}</b><select onchange="G.vs.v[${i}]=+this.value;sv();vsheet()"><option value="-2">—</option>${cs.filter(x=>x!==i).map(x=>`<option value="${x}" ${vs.v[i]===x?'selected':''}>${esc(G.names[x])}</option>`).join('')}<option value="-1" ${vs.v[i]===-1?'selected':''}>امتنع</option></select></div>`).join('')}</div>
<div class="card"><h3>الأصوات</h3>${cs.map(x=>`<p class="lg">${esc(G.names[x])}: <b>${c[x]||0}</b></p>`).join('')}<p class="mu">${Object.keys(vs.v).filter(k=>vs.v[k]>=-1).length} من ${al().length} صوّتوا</p></div>
<button class="btn red" onclick="vclose()">قفل التصويت</button><button class="btn gold" onclick="G.phase='day';sv();render()">رجوع للنقاش</button>`;
}
function vclose(){
  if(!G||G.phase!=='vote'||!G.vs)return toast('لا توجد جلسة تصويت مفتوحة');
  const vs=G.vs,cs=vs.c||al(),living=al();
  const complete=living.every(i=>Object.prototype.hasOwnProperty.call(vs.v,i)&&(Number(vs.v[i])===-1||(Number.isInteger(Number(vs.v[i]))&&Number(vs.v[i])>=0&&G.alive[Number(vs.v[i])]&&Number(vs.v[i])!==i&&cs.includes(Number(vs.v[i])))));
  if(!complete)return toast('سجّل صوت كل لاعب أو اختر «امتنع» قبل قفل التصويت');
  const c=tally(vs),mx=Math.max(0,...cs.map(x=>c[x]||0));
  G.log.push(`الجولة ${G.round} — الأصوات${vs.rv?' (إعادة)':''}: ${cs.map(x=>`${G.names[x]} ${c[x]||0}`).join('، ')}`);
  if(!mx){say('امتنع الجميع عن التصويت، ولن يخرج أحد هذه الجولة.',{mood:'adnan'});return nextRound()}
  const top=cs.filter(x=>(c[x]||0)===mx);
  if(top.length===1)return vote(top[0]);
  if(vs.rv){
    G.log.push(`الجولة ${G.round} — استمر التعادل بعد إعادة التصويت؛ لم يخرج أحد`);
    say('استمر التعادل حتى بعد إعادة التصويت. لن يخرج أحد اليوم.',{mood:'adnan'});
    G.vs=null;sv();return nextRound();
  }
  say(`تعادل التصويت بين ${top.map(x=>G.names[x]).join(' و ')}. سنعيد التصويت بينهم.`,{mood:'adnan'});
  M(`<h3>تعادل</h3><p class="ann">${top.map(x=>esc(G.names[x])).join('، ')}</p><button class="btn red" onclick="cm();rvote([${top}])">إعادة التصويت بين المتعادلين</button><button class="btn gold" onclick="cm();vote(-1)">لا أحد يخرج</button>`);
}
function rvote(t){if(!G||G.phase!=='vote'||!Array.isArray(t))return;const allowed=t.filter(i=>Number.isInteger(i)&&G.alive[i]);if(allowed.length<2)return toast('لا توجد أسماء كافية لإعادة التصويت');G.vs={c:allowed,v:{},rv:1};sv();render()}
function lastw(i){G.lw=i;G.phase='lw';left=30;say(`${G.names[i]}.. عندك ثلاثين ثانية لكلمتك الأخيرة قبل المغادرة!`,{mood:'adnan'});sv();render()}
function lw(){$('#app').innerHTML=bar()+narBar()+`<h2>كلمة أخيرة</h2><p class="ann">${esc(G.names[G.lw])} عنده 30 ثانية يقول شن يبي قبل ما يروح.</p><div class="card"><div class="tm" id="tm"></div><button class="btn" id="tb" onclick="tgl()">ابدأ</button></div><button class="btn red" onclick="nextRound()">كمّل — الليل</button>`;tm()}

/* ---------- الإحصائيات ---------- */
let PV='setup';const go=v=>{PV=V;V=v;render()},back=()=>{V=PV;render()};
const hist=()=>{try{const rows=JSON.parse(localStorage.getItem('mafia.h')||'[]');return Array.isArray(rows)?rows.filter(g=>g&&Number.isFinite(Number(g.t))&&Number.isInteger(Number(g.n))&&Number(g.n)>=4&&Number(g.n)<=20&&['maf','cit','jok'].includes(g.w)&&Array.isArray(g.p)&&g.p.length===Number(g.n)&&g.p.every(p=>Array.isArray(p)&&p.length>=3&&typeof p[0]==='string'&&p[0].length<=80&&RK.includes(p[1]))):[]}catch(e){return[]}};
const won=(w,r)=>w=='maf'?isM(r):w=='jok'?r=='jok':!isM(r)&&r!='jok';
const WN={maf:'المافيا',cit:'الربع',jok:'المهرج'};

function exportData(){
  try{
    const payload={st:st(),h:hist(),s:S,c:D.c,setup:{...D,pin:''},exportedAt:new Date().toISOString()};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='hakam-mafia-backup.json';
    a.click();
    toast('تم تصدير البيانات');
  }catch(e){toast('تعذّر التصدير')}
}
function importData(file){
  if(!file)return;
  const rd=new FileReader();
  rd.onload=()=>{
    try{
      const data=JSON.parse(rd.result);
      if(!data||typeof data!=='object'||(!Array.isArray(data.h)&&!data.st&&!data.s&&!data.c&&!data.setup))throw new Error('bad backup');
      if(Array.isArray(data.h)){
        const valid=data.h.filter(g=>g&&Number.isFinite(Number(g.t))&&Number.isInteger(Number(g.n))&&Number(g.n)>=4&&Number(g.n)<=20&&['maf','cit','jok'].includes(g.w)&&Array.isArray(g.p)&&g.p.length===Number(g.n)&&g.p.every(p=>Array.isArray(p)&&p.length>=3&&typeof p[0]==='string'&&p[0].length<=80&&RK.includes(p[1]))).slice(-200);
        localStorage.setItem('mafia.h',JSON.stringify(valid));
      }
      if(data.st&&typeof data.st==='object'){
        const clean={g:Math.max(0,Math.floor(Number(data.st.g)||0)),m:Math.max(0,Math.floor(Number(data.st.m)||0)),c:Math.max(0,Math.floor(Number(data.st.c)||0))};
        localStorage.setItem('mafia.st',JSON.stringify(clean));
      }
      if(data.s&&typeof data.s==='object'){
        const keys=['snd','nar','lw','disc','spk','vol','rate','tone','vUri'];
        keys.forEach(k=>{if(Object.prototype.hasOwnProperty.call(data.s,k))S[k]=data.s[k]});
        S.disc=Math.max(30,Math.min(600,Number(S.disc)||120));S.spk=Math.max(10,Math.min(180,Number(S.spk)||45));
        S.vol=Math.max(0,Math.min(1,Number(S.vol)||0));S.rate=Math.max(.75,Math.min(1.25,Number(S.rate)||.96));
        if(!['adnan','dramatic','fast'].includes(S.tone))S.tone='adnan';
        localStorage.setItem('mafia.s',JSON.stringify(S));
      }
      if(data.setup&&typeof data.setup==='object'){
        D={...D,...data.setup,pin:'',c:cleanCounts(data.setup.c||data.c||D.c)};
        D.names=Array.isArray(data.setup.names)?data.setup.names.slice(0,20).map(x=>String(x||'').slice(0,14)):[];
        D.eventName=String(data.setup.eventName||'').slice(0,50);D.rev=data.setup.rev?1:0;saveSetup();
      }else if(data.c&&typeof data.c==='object'){D.c=cleanCounts(data.c);saveSetup()}
      toast('تم استيراد البيانات والتحقق منها');
      stats();
    }catch(e){toast('ملف النسخة الاحتياطية غير صالح أو غير مدعوم')}
  };
  rd.onerror=()=>toast('تعذرت قراءة الملف');
  rd.readAsText(file);
}

function buildEventTables(games){
  const map=new Map();
  games.forEach(g=>{
    const name=String(g.event||'').trim();if(!name||!Array.isArray(g.p))return;
    if(!map.has(name))map.set(name,{name,games:0,players:Object.create(null)});
    const ev=map.get(name);ev.games++;
    g.p.forEach(p=>{
      if(!Array.isArray(p)||typeof p[0]!=='string'||!RK.includes(p[1]))return;
      const player=Object.prototype.hasOwnProperty.call(ev.players,p[0])?ev.players[p[0]]:(ev.players[p[0]]={games:0,wins:0,points:0,survivals:0});
      player.games++;
      if(won(g.w,p[1])){player.wins++;player.points+=3}
      if(p[2])player.survivals++;
    });
  });
  return [...map.values()].map(ev=>({...ev,ranking:Object.entries(ev.players).sort((a,b)=>b[1].points-a[1].points||b[1].wins-a[1].wins||b[1].games-a[1].games)})).sort((a,b)=>b.games-a.games);
}
function exportEventAt(index){
  const events=buildEventTables(hist()),ev=events[index];if(!ev)return toast('الفعالية غير موجودة');
  const rows=[['الفعالية','اللاعب','المباريات','الانتصارات','النقاط','مرات النجاة'],...ev.ranking.map(([n,a])=>[ev.name,n,a.games,a.wins,a.points,a.survivals])];
  const csvCell=v=>{let value=String(v);if(/^[\s]*[=+@-]/.test(value))value="'"+value;return '"'+value.replace(/"/g,'""')+'"'};
  const csv='\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='hakam-mafia-event.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  toast('تم تجهيز تقرير الفعالية بصيغة CSV');
}
function clearLocalData(){
  if(!confirm('سيتم مسح الأسماء والإعدادات والإحصائيات والجلسة المحفوظة من هذا المتصفح. هل تريد المتابعة؟'))return;
  try{['mafia.c','mafia.setup','mafia.s','mafia.g','mafia.h','mafia.st'].forEach(k=>localStorage.removeItem(k))}catch(e){}
  D={c:{...PRE[0][1]},names:[],pin:'',rev:1,eventName:''};S={...SD};G=null;V='setup';U.length=0;stopAllSpeech();toast('تم مسح بيانات HAKAM MAFIA من هذا الجهاز');render();
}
function stats(){
  const h=hist(),pl=Object.create(null),rl=Object.create(null),sd={maf:0,cit:0,jok:0};let rs=0,ms=0,totPlayers=0;
  h.forEach(g=>{
    sd[g.w]++;rs+=g.r;ms+=g.m;totPlayers+=g.n;
    g.p.forEach(([nm,r,alive,sil])=>{
      const w=won(g.w,r)?1:0;
      const a=Object.prototype.hasOwnProperty.call(pl,nm)?pl[nm]:(pl[nm]={g:0,w:0,surv:0,sil:0,roles:Object.create(null)});
      a.g++;a.w+=w;if(alive)a.surv++;if(sil)a.sil++;
      a.roles[r]=(a.roles[r]||0)+1;
      const ro=rl[r]=rl[r]||{g:0,w:0};ro.g++;ro.w+=w;
    });
  });
  const pc=a=>a.g?Math.round(100*a.w/a.g)+'%':'0%';
  const ps=Object.entries(pl).sort((x,y)=>y[1].w-x[1].w||y[1].g-x[1].g);
  const best=ps.filter(([,a])=>a.g>=3).sort((x,y)=>y[1].w/y[1].g-x[1].w/x[1].g||y[1].g-x[1].g).slice(0,3);

  $('#app').innerHTML=`<div class="fl"></div><div class="bar"><h2>الإحصائيات</h2><div class="acts"><button onclick="exportData()">تصدير</button><button onclick="$('#impF').click()">استيراد</button><button onclick="back()">رجوع</button></div></div>
<input id="impF" type="file" accept="application/json" style="display:none" onchange="importData(this.files[0])">`+(!h.length?'<p class="mu">لسا ما فيش ألعاب مسجّلة. كل لعبة تخلص تنحفظ هنا في جوالك.</p>':`
<div class="card"><h3>الملخص العام</h3>
<p class="lg">الألعاب: ${h.length} · المافيا غلبت ${sd.maf} · الربع غلبو ${sd.cit} · المهرج ${sd.jok}</p>
<p class="lg">متوسط الجولات: ${(rs/h.length).toFixed(1)} · متوسط المدة: ${Math.round(ms/h.length)} دقيقة · متوسط اللاعبين: ${(totPlayers/h.length).toFixed(1)}</p></div>
<div class="card"><h3>أفضل اللاعبين</h3><p class="mu">حسب نسبة الفوز، ولازم 3 ألعاب على الأقل.</p>${best.length?best.map(([n,a])=>`<p class="lg">${esc(n)}: <b>${pc(a)}</b> (${a.w} من ${a.g} · نجا ${a.surv} مرة)</p>`).join(''):'<p class="lg">ما فيش لاعب كمّل 3 ألعاب لحد توا.</p>'}</div>
<div class="card"><h3>سجل اللاعبين</h3><table>${ps.map(([n,a])=>{
  const topR=Object.entries(a.roles).sort((x,y)=>y[1]-x[1])[0];
  return`<tr><td><b>${esc(n)}</b><div class="lg">${topR?`الأكثر: ${R[topR[0]].n} (${topR[1]}) · `:''}نجاة: ${a.surv}</div></td><td>${a.g} لعبة</td><td>${a.w} فوز</td><td>${pc(a)}</td></tr>`;
}).join('')}</table></div>
<div class="card"><h3>الأدوار</h3><table>${RK.filter(k=>rl[k]).map(k=>`<tr><td>${R[k].n}</td><td>${rl[k].g} مرة</td><td>${pc(rl[k])} فوز</td></tr>`).join('')}</table></div>
<div class="card"><h3>دوري الفعاليات</h3><p class="mu">تجميع محلي لنتائج الألعاب التي سُجل لها اسم فعالية. الفوز = 3 نقاط، والترتيب إحصائي وليس تصنيفًا رسميًا.</p>${buildEventTables(h).length?buildEventTables(h).map((ev,i)=>`<div class="card"><div class="tot"><b>${esc(ev.name)}</b><span class="badge">${ev.games} جلسة</span></div><table class="score-table"><thead><tr><th>اللاعب</th><th>النقاط</th><th>فوز</th><th>مباريات</th></tr></thead><tbody>${ev.ranking.slice(0,8).map(([n,a])=>`<tr><td>${esc(n)}</td><td>${a.points}</td><td>${a.wins}</td><td>${a.games}</td></tr>`).join('')}</tbody></table><button class="btn gold" onclick="exportEventAt(${i})">تنزيل تقرير الفعالية CSV</button></div>`).join(''):'<p class="lg">لا توجد فعاليات مسجلة بعد. اكتب اسم الفعالية قبل بدء اللعبة.</p>'}</div>
<div class="card"><h3>آخر الألعاب</h3>${h.slice(-12).reverse().map(g=>`<p class="lg">${new Date(g.t).toLocaleDateString('ar')} · ${g.n} لاعب · ${WN[g.w]} · ${g.r} جولات · ${g.m} د</p>`).join('')}</div>
<button class="btn gold" onclick="if(confirm('تمسح كل الإحصائيات؟')){try{localStorage.removeItem('mafia.h');localStorage.removeItem('mafia.st')}catch(e){}stats()}">مسح الإحصائيات</button><button class="btn" onclick="clearLocalData()">مسح جميع بيانات هذا الجهاز</button>`);
}

/* ---------- دليل الأدوار ---------- */
const RG={
cit:['المواطنين','نهاراً: نقاش وتصويت','لا قدرة ليلية.','تشك في واحد وتقنع الباقي يطلّعوه.'],
may:['المواطنين','نهاراً: وقت التصويت','صوتك يُحسب بصوتين عند احتساب الأصوات.','ترجّح كفة تصويت حاسم في لحظة متقاربة.'],
law:['المواطنين','نهاراً: عند إعلان الإقصاء','مرة واحدة في اللعبة تحصّن متهماً من الخروج بالتصويت.','تتدخل لإنقاذ بريء اشتبه به الجميع.'],
obs:['المواطنين','ليلاً','تعرف هل تم استهداف اللاعب المراقَب ليلاً أم لا.','تراقب لاعباً لتعرف هل اقتربت منه المافيا أو المنقذ.'],
doc:['المواطنين','ليلاً','ينقذ لاعباً واحداً كل ليلة، ويقدر ينقذ نفسه.','لو المافيا اختارت أحمد والدكتور اختاره، ما يموت حد.'],
snp:['المواطنين','ليلاً، مرة وحدة في اللعبة','إن أصاب مافيا مات الهدف، وإن أصاب غيره مات القناص.','يضرب ياسر وهو مواطن: يموت القناص بداله.'],
inv:['المواطنين','ليلاً','يعرف إن كان الهدف مافيا أم لا (المهرج يظهر غير مافيا).','يسأل عن سالم فيرفع الحكم إبهامه لفوق: مافيا.'],
grd:['المواطنين','ليلاً','يحمي لاعباً؛ إن اختارته المافيا للقتل يموت الحارس بداله.','يحمي الدكتور فتختاره المافيا: يموت الحارس ويعيش الدكتور.'],
hnt:['المواطنين','نهاراً، عند إقصائه بالتصويت','يضرب لاعباً قبل أن يخرج (لا يعمل إن مات ليلاً).','يطلّعوه بالتصويت فيضرب اللي يشك فيه.'],
jok:['محايد','نهاراً','يفوز وحده إن أقصاه التصويت.','يتظاهر بالشك في نفسه حتى يصوّتوا عليه.'],
mf:['المافيا','—','عضو مافيا بلا قدرة، ويحسب مع المافيا في الغلبة.','يدافع عن زملائه في النقاش.'],
mk:['المافيا','ليلاً','يقتل لاعباً كل ليلة.','المافيا تتفق بصمت على ضحية الليلة.'],
ms:['المافيا','ليلاً','يُسكِت لاعباً فلا يتكلم في نهار اليوم التالي.','يسكّت المحقق حتى ما يدافع عن نتيجته.'],
mks:['المافيا','ليلاً','يجمع القتل والإسكات.','يقتل واحداً ويسكّت آخر في الليلة نفسها.']};

function guide(){$('#app').innerHTML=`<div class="fl"></div><div class="bar"><h2>دليل الأدوار</h2><button onclick="back()">رجوع</button></div>`+RK.map(k=>`<div class="card"><h3>${R[k].n} <span class="mu">— ${RG[k][0]}</span></h3><p class="lg">${R[k].d}</p><p class="lg">الوقت: ${RG[k][1]}</p><p class="lg">الشرط: ${RG[k][2]}</p><p class="lg">مثال: ${RG[k][3]}</p></div>`).join('')}

addEventListener('hashchange',()=>location.reload());

window.addEventListener('error',e=>{console.error('HAKAM MAFIA error:',e.error||e.message);try{toast('حدث خطأ غير متوقع. أعد تحميل الصفحة، وإذا تكرر أرسل لقطة من وحدة التحكم.')}catch(_){}});
window.addEventListener('unhandledrejection',e=>{console.error('HAKAM MAFIA rejection:',e.reason);try{toast('تعذّر إكمال إحدى العمليات. حاول مرة أخرى.')}catch(_){}});

if(/^#c=/.test(location.hash)){V='card';try{const a=unb(location.hash.slice(3)).split('|');window._c=R[a[0]]&&a.length>2?{r:a[0],s:a[1],n:a.slice(2).join('|')}:null}catch(e){window._c=null}}

let deferredInstallPrompt=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstallPrompt=event;});
window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;toast('تم تثبيت HAKAM MAFIA بنجاح')});
function isAppInstalled(){return window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true}
function showInstallHelp(){
  const secure=location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname);
  M(`<div dir="rtl"><h2>تثبيت HAKAM MAFIA</h2>${!secure?'<p class="audio-status">أولًا: افتح الموقع من رابط HTTPS منشور. فتح ملف HTML مباشرة لا يفعّل تثبيت PWA أو العمل دون اتصال.</p>':''}<div class="card"><h3>Brave على الكمبيوتر</h3><p class="lg">افتح القائمة ⋮، ثم ابحث عن «Install page as app» أو «تثبيت الصفحة كتطبيق». قد يظهر الخيار أيضًا بجانب شريط العنوان.</p></div><div class="card"><h3>Brave على Android</h3><p class="lg">افتح القائمة ⋮ واختر «Install app» أو «Add to Home screen»، ثم وافق على الإضافة.</p></div><div class="card"><h3>iPhone / iPad</h3><p class="lg">افتح الرابط في Safari، اضغط زر المشاركة، ثم «Add to Home Screen».</p></div><p class="mu">بعد التثبيت ستجد أيقونة HAKAM MAFIA على شاشة الهاتف أو في قائمة التطبيقات. يلزم نشر مجلد الحزمة كاملًا حتى تعمل الأيقونات والتحديثات والعمل دون اتصال.</p><button class="btn" onclick="cm()">فهمت</button></div>`);
}
async function installApp(){
  if(isAppInstalled())return toast('HAKAM MAFIA مثبت بالفعل على هذا الجهاز');
  if(deferredInstallPrompt){
    try{await deferredInstallPrompt.prompt();const choice=await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;if(choice&&choice.outcome==='accepted')toast('تم قبول تثبيت التطبيق');else showInstallHelp()}catch(e){showInstallHelp()}
    return;
  }
  showInstallHelp();
}
if('serviceWorker' in navigator&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{reg.update().catch(()=>{});console.info('HAKAM MAFIA offline support ready')}).catch(err=>console.warn('Service worker registration failed:',err)));
}

warmSpeechVoices();
render();
window.__HAKAM_MAFIA_READY__=true;
window.__HAKAM_MAFIA_VERSION__="1.7.0-premium-ui";