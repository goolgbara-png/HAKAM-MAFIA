/* HAKAM MAFIA — multi-device rooms client */
(()=>{'use strict';
const KEY='mafia.rooms.session',URL_KEY='mafia.rooms.workerUrl';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cfg={url:localStorage.getItem(URL_KEY)||''},session=null,ws=null,retry=null,stopped=false,state=null;
const say=t=>{if(typeof window.toast==='function')window.toast(t);else console.info(t)};
const readSession=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
const save=()=>{try{if(session)localStorage.setItem(KEY,JSON.stringify(session));else localStorage.removeItem(KEY)}catch{say('تعذّر حفظ جلسة الغرفة على هذا الجهاز')}};
const base=()=>{const u=cfg.url.trim().replace(/\/$/,'');if(!/^https:\/\//i.test(u))throw Error('أدخل رابط Worker يبدأ بـ https://');return u};
async function request(path,body){const r=await fetch(base()+path,{method:body?'POST':'GET',headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});let d;try{d=await r.json()}catch{throw Error('استجابة الخادم غير مفهومة')}if(!r.ok||!d.ok)throw Error(d.error||'تعذّر إكمال الطلب');return d}
function roomStyles(){if($('#room-style'))return;const s=document.createElement('style');s.id='room-style';s.textContent='.room-players{display:grid;gap:8px}.room-player{display:flex;justify-content:space-between;gap:8px;padding:10px;border:1px solid #40343b;border-radius:9px;background:#171518}.room-code{font:700 1.5rem monospace;letter-spacing:5px;color:#e4c567;text-align:center}.room-muted{color:#b4abb0;font-size:.86rem}.room-controls{display:grid;gap:8px}.room-controls .btn{margin:0}.room-secret{border:1px solid #9d8035;border-radius:12px;padding:16px;text-align:center;background:#211c20}.room-secret strong{font-size:1.5rem;color:#e4c567}.room-vote{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.room-vote button{min-height:44px}.room-warning{border-right:3px solid #d7b34b;padding:9px;background:#211c20;color:#e8d7a3;font-size:.82rem}';document.head.appendChild(s)}
function panel(html){roomStyles();const app=$('#app');if(app)app.innerHTML='<div class="fl"></div><div class="bar"><h2>الغرف متعددة الأجهزة 🌐</h2><button onclick="HAKAM_ROOMS.closePanel()">رجوع</button></div>'+html}
function configUI(){panel('<div class="card"><h3>إعداد الخادم</h3><p class="room-muted">تحتاج رابط Cloudflare Worker المنشور. لا يوجد خادم افتراضي مفعّل بعد.</p><input id="roomWorkerUrl" dir="ltr" placeholder="https://your-worker.workers.dev" value="'+esc(cfg.url)+'"><button class="btn gold" onclick="HAKAM_ROOMS.saveConfig()">حفظ الرابط</button></div>')}
async function create(){
 try{const hostName=(($('#roomHostName')||{}).value||'الحكم').trim();if(!hostName)return say('اكتب اسم الحكم');say('جاري إنشاء الغرفة...');const d=await request('/api/rooms',{hostName});session={code:d.code,token:d.hostToken,isHost:true,hostName};save();connect();}catch(e){say(e.message)}
}
async function join(){
 try{const code=(($('#roomJoinCode')||{}).value||'').trim().toUpperCase(),name=(($('#roomJoinName')||{}).value||'').trim();if(!/^[2-9A-HJ-NP-Z]{5}$/.test(code))return say('رمز الغرفة يجب أن يكون 5 خانات');if(!name)return say('اكتب اسمك');const d=await request('/api/rooms/'+code+'/join',{name});session={code,token:d.token,isHost:false,name,seat:d.seat};save();connect();}catch(e){say(e.message)}
}
function connect(){
 if(!session)return;stopped=false;if(ws)try{ws.close()}catch{};let u;try{u=new URL(base())}catch(e){say(e.message);return}
 u.protocol='wss:';u.pathname=u.pathname.replace(/\/$/,'')+'/api/rooms/'+session.code+'/ws';u.search='?token='+encodeURIComponent(session.token);
 ws=new WebSocket(u);ws.onopen=()=>{if(retry){clearTimeout(retry);retry=null}say('اتصلت بالغرفة '+session.code)};
 ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.type==='ERROR')return say(m.error||'خطأ في الغرفة');if(m.type==='ROOM_STATE'){state=m;renderRoom()}if(m.type==='PRIVATE_ROLE'){state=state||{};state.me=m.me;renderRoom()}};
 ws.onclose=()=>{if(!stopped&&session){say('انقطع الاتصال؛ ستتم إعادة المحاولة تلقائيًا');retry=setTimeout(connect,Math.min(15000,1500+(retry?2500:0)))}};ws.onerror=()=>{};
}
function send(m){if(!ws||ws.readyState!==WebSocket.OPEN){say('الغرفة غير متصلة الآن');return false}ws.send(JSON.stringify(m));return true}
function renderRoom(){
 if(!state)return;const room=state.room||{},me=state.me,host=state.host;
 if(session.isHost){
  const players=host?.players||room.players||[];
  panel('<div class="card"><h3>غرفة الحكم</h3><div class="room-code">'+esc(session.code)+'</div><p class="room-muted">شارك الرمز مع اللاعبين. لا تشارك رمز الحكم الخاص.</p><div class="room-players">'+players.map(p=>'<div class="room-player"><span>'+esc(p.name)+'</span><span>'+(p.connected?'🟢 متصل':'⚪ غير متصل')+(p.seenRole?' · استلم البطاقة':'')+'</span></div>').join('')+'</div><p class="room-muted">عدد اللاعبين: '+players.length+'/20</p></div>'+
  '<div class="card room-controls"><h3>إدارة الجولة عن بُعد</h3><button class="btn red" onclick="HAKAM_ROOMS.distribute()">توزيع الأدوار السرية</button><button class="btn gold" onclick="HAKAM_ROOMS.phase(\'night\',\'الليل بدأ. أغمضوا أعينكم.\')">مرحلة الليل</button><button class="btn gold" onclick="HAKAM_ROOMS.phase(\'day\',\'أشرقت الشمس. يبدأ النقاش.\')">مرحلة النهار</button><button class="btn gold" onclick="HAKAM_ROOMS.phase(\'vote\',\'افتحوا التصويت من هو المشتبه به؟\')">فتح التصويت</button><button class="btn" onclick="HAKAM_ROOMS.phase(\'ended\',\'انتهت الجولة.\')">إنهاء الجولة</button></div>'+
  (room.phase==='vote'?'<div class="card"><h3>نتيجة التصويت</h3><p class="room-muted">الأصوات المسجلة: '+(room.votes||0)+'</p><p class="room-muted">راجع أصوات اللاعبين من لوحة الحكم، ثم حدّد النتيجة يدويًا في نظام اللعبة.</p></div>':'')+
  '<button class="btn" onclick="HAKAM_ROOMS.leave()">مغادرة الغرفة</button>');
 }else{
  const role=me?.role,roles={cit:'مواطن',may:'العمدة',law:'المحامي',obs:'المراقب',doc:'الدكتور',snp:'القناص',inv:'المحقق',grd:'الحارس',hnt:'الصياد',jok:'المهرج',mf:'مافيا',mk:'مافيا قتل',ms:'مافيا إسكات',mks:'زعيم المافيا'};
  let secret=role?'<div class="room-secret"><p>بطاقتك السرية</p><strong>'+esc(roles[role]||role)+'</strong>'+(me.mafiaMates?.length?'<p>زملاؤك: '+esc(me.mafiaMates.join('، '))+'</p>':'')+'<button class="btn gold" onclick="HAKAM_ROOMS.ack()">تأكيد استلام البطاقة</button></div>':'<div class="room-secret">بانتظار توزيع الأدوار من الحكم…</div>';
  let vote=room.phase==='vote'&&me?.alive?'<div class="card"><h3>التصويت</h3><div class="room-vote">'+(room.players||[]).filter(p=>p.alive&&p.seat!==me.seat).map(p=>'<button class="btn gold" onclick="HAKAM_ROOMS.vote('+p.seat+')">'+esc(p.name)+'</button>').join('')+'</div><button class="btn" onclick="HAKAM_ROOMS.vote(-1)">امتناع</button></div>':'';
  panel('<div class="card"><h3>أهلاً '+esc(me?.name||session.name)+'</h3><p class="room-muted">المقعد '+((me?.seat??session.seat)+1)+' · '+esc(room.phase||'انتظار')+'</p><p class="room-warning">'+esc(room.announcement||'انتظر تحديث الحكم.')+'</p>'+secret+vote+'</div><div class="card"><h3>الطاولة</h3><div class="room-players">'+(room.players||[]).map(p=>'<div class="room-player"><span>'+esc(p.name)+'</span><span>'+(p.alive?'على قيد اللعب':'خرج')+'</span></div>').join('')+'</div></div><button class="btn" onclick="HAKAM_ROOMS.leave()">مغادرة الغرفة</button>');
 }
}
function distribute(){
 if(!state?.host)return say('بيانات الحكم غير جاهزة');const players=state.host.players||[],counts=typeof D!=='undefined'?D.c:null;if(!counts)return say('تعذّر قراءة إعدادات الأدوار');
 const roles=[];for(const k of (typeof RK!=='undefined'?RK:[])){for(let i=0;i<(Number(counts[k])||0);i++)roles.push(k)}
 if(roles.length!==players.length)return say('عدد الأدوار ('+roles.length+') يجب أن يساوي عدد اللاعبين المتصلين ('+players.length+'). عدّل الرزمة أولاً.');
 const shuffled=typeof shuffle==='function'?shuffle(roles):roles.sort(()=>Math.random()-.5);
 if(send({type:'HOST_START',assignments:shuffled.map((role,seat)=>({seat,role}))}))say('أُرسلت البطاقات السرية إلى مقاعد اللاعبين.');
}
function phase(phase,announcement){send({type:'HOST_PHASE',phase,announcement,round:state?.room?.round||1})}
function leave(){stopped=true;if(retry)clearTimeout(retry);retry=null;if(ws)try{ws.close()}catch{};ws=null;session=null;state=null;save();home()}
function home(){panel('<div class="card"><h3>إنشاء غرفة</h3><input id="roomHostName" maxlength="16" placeholder="اسم الحكم" value="الحكم"><button class="btn red" onclick="HAKAM_ROOMS.create()">إنشاء غرفة</button></div><div class="card"><h3>الانضمام لغرفة</h3><input id="roomJoinCode" maxlength="5" dir="ltr" placeholder="رمز الغرفة"><input id="roomJoinName" maxlength="16" placeholder="اسم اللاعب"><button class="btn gold" onclick="HAKAM_ROOMS.join()">دخول الغرفة</button></div><p class="room-warning">الغرف السحابية تحتاج خادمًا منشورًا. اللعب المحلي يظل متاحًا دائمًا.</p><div class="two"><button class="btn gold" onclick="HAKAM_ROOMS.config()">إعداد الخادم</button><button class="btn" onclick="HAKAM_ROOMS.reconnect()">استعادة الغرفة</button></div>')}
function open(){home()}
function reconnect(){session=readSession();if(!session)return say('لا توجد غرفة محفوظة');connect()}
function config(){configUI()}
function saveConfig(){const value=(($('#roomWorkerUrl')||{}).value||'').trim().replace(/\/$/,'');if(!/^https:\/\//i.test(value))return say('رابط الخادم يجب أن يبدأ بـ https://');cfg.url=value;localStorage.setItem(URL_KEY,value);say('تم حفظ رابط الخادم');home()}
function ack(){send({type:'ACK_ROLE'})}
function vote(target){send({type:'CAST_VOTE',target})}
window.HAKAM_ROOMS=Object.freeze({open,create,join,leave,reconnect,config,saveConfig,distribute,phase,ack,vote,closePanel:home});
})();
