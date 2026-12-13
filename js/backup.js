/* HAKAM MAFIA 1.7 — validated local backup and transactional restore.
   Backups may contain secret roles for an active match. Keep the file private. */
(function(){
  'use strict';
  const KEYS=['mafia.c','mafia.setup','mafia.st','mafia.h','mafia.g','mafia.s'];
  const VERSION=1;
  const ROLES=['cit','may','law','obs','doc','snp','inv','grd','hnt','jok','mf','mk','ms','mks'];
  const plain=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const parse=(value)=>{try{return JSON.parse(value)}catch(_){return undefined}};
  const countMap=value=>{
    if(!plain(value))return false;
    const keys=Object.keys(value);
    return keys.every(k=>ROLES.includes(k)&&Number.isInteger(value[k])&&value[k]>=0&&value[k]<=20)
      &&keys.reduce((sum,k)=>sum+value[k],0)<=20;
  };
  function validateGameRecord(record){
    if(!plain(record))return false;
    if(!Number.isInteger(record.n)||record.n<4||record.n>20)return false;
    if(!Array.isArray(record.names)||record.names.length!==record.n||!record.names.every(n=>typeof n==='string'&&n.length<=60))return false;
    if(!Array.isArray(record.roles)||record.roles.length!==record.n||!record.roles.every(r=>ROLES.includes(r)))return false;
    if(!Array.isArray(record.alive)||record.alive.length!==record.n||!record.alive.every(v=>v===0||v===1||v===true||v===false))return false;
    if(!Array.isArray(record.dealt)||!record.dealt.every(i=>Number.isInteger(i)&&i>=0&&i<record.n))return false;
    if(record.phase!==undefined&&!['night','day','hunt','end','vote','lw'].includes(record.phase))return false;
    if(record.round!==undefined&&(!Number.isInteger(record.round)||record.round<1||record.round>10000))return false;
    if(record.win!==undefined&&!['maf','cit','jok'].includes(record.win))return false;
    if(record.steps!==undefined&&(!Array.isArray(record.steps)||!record.steps.every(k=>['kill','sil','doc','grd','snp','obs','inv'].includes(k))))return false;
    return true;
  }
  function validate(data){
    if(!plain(data))return {ok:false,error:'صيغة الملف غير صحيحة'};
    if(data.format!=='hakam-mafia-backup'||data.version!==VERSION)return {ok:false,error:'إصدار النسخة الاحتياطية غير مدعوم'};
    if(!plain(data.data))return {ok:false,error:'لا توجد بيانات صالحة داخل النسخة'};
    for(const key of Object.keys(data.data)){
      if(!KEYS.includes(key))return {ok:false,error:'النسخة تحتوي على حقل غير معروف: '+key};
      if(typeof data.data[key]!=='string')return {ok:false,error:'قيمة تخزين غير صالحة'};
      const value=parse(data.data[key]);
      if(value===undefined)return {ok:false,error:'تعذّرت قراءة بيانات '+key};
      if(key==='mafia.c'&&!countMap(value))return {ok:false,error:'إعدادات الأدوار في النسخة غير صالحة'};
      if(key==='mafia.setup'){
        if(!plain(value))return {ok:false,error:'إعدادات اللعبة غير صالحة'};
        if(value.c!==undefined&&!countMap(value.c))return {ok:false,error:'توزيع الأدوار في الإعدادات غير صالح'};
        if(value.names!==undefined&&(!Array.isArray(value.names)||value.names.length>20||!value.names.every(n=>typeof n==='string'&&n.length<=60)))return {ok:false,error:'أسماء اللاعبين في الإعدادات غير صالحة'};
      }
      if(key==='mafia.st'&&(!plain(value)||!['g','m','c'].every(k=>value[k]===undefined||(Number.isSafeInteger(value[k])&&value[k]>=0))))return {ok:false,error:'إحصائيات الجلسات غير صالحة'};
      if(key==='mafia.g'){
        if(!plain(value)||!['setup','deal','game'].includes(value.V)||!(value.G===null||value.G===undefined||validateGameRecord(value.G))||value.left!==undefined&&(!Number.isFinite(value.left)||value.left<0||value.left>600))return {ok:false,error:'بيانات الجلسة المحفوظة غير صالحة'};
        if(value.G&&value.V==='setup')return {ok:false,error:'مرحلة الجلسة المحفوظة غير متوافقة'};
      }
      if(key==='mafia.h'&&(!Array.isArray(value)||value.length>200||!value.every(g=>plain(g)&&Array.isArray(g.p)&&g.p.length<=20)))return {ok:false,error:'سجل الجلسات غير صالح'};
      if(key==='mafia.s'&&!plain(value))return {ok:false,error:'إعدادات الصوت غير صالحة'};
    }
    return {ok:true};
  }
  function snapshot(){
    const data={};
    for(const key of KEYS){const value=localStorage.getItem(key);if(value!==null)data[key]=value}
    return {format:'hakam-mafia-backup',version:VERSION,createdAt:new Date().toISOString(),data};
  }
  function exportBackup(){
    try{
      const blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='hakam-mafia-backup-'+new Date().toISOString().slice(0,10)+'.json';
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      toast('تم تجهيز النسخة الاحتياطية. احتفظ بها في مكان خاص.');
    }catch(_){toast('تعذّر إنشاء النسخة الاحتياطية')}
  }
  function restoreAtomically(data){
    const before={};
    for(const key of KEYS)before[key]=localStorage.getItem(key);
    try{
      for(const key of KEYS){
        if(Object.prototype.hasOwnProperty.call(data,key))localStorage.setItem(key,data[key]);
        else localStorage.removeItem(key);
      }
    }catch(error){
      for(const key of KEYS){
        try{if(before[key]===null)localStorage.removeItem(key);else localStorage.setItem(key,before[key])}catch(_){}
      }
      throw error;
    }
  }
  async function importBackup(input){
    const file=input&&input.files&&input.files[0];if(!file)return;
    try{
      if(file.size>2*1024*1024)throw new Error('حجم الملف أكبر من 2 ميغابايت');
      const data=JSON.parse(await file.text()),check=validate(data);
      if(!check.ok)throw new Error(check.error);
      if(!confirm('سيتم استبدال بيانات HAKAM MAFIA المحلية بالنسخة المختارة. هل أنشأت نسخة من بياناتك الحالية؟'))return;
      restoreAtomically(data.data);
      toast('تم الاستيراد. سيعاد تحميل التطبيق لاستعادة الحالة.');
      setTimeout(()=>location.reload(),500);
    }catch(error){toast('لم يتم الاستيراد: '+(error.message||'ملف غير صالح'))}
    finally{input.value=''}
  }
  window.HAKAM_BACKUP={validate,snapshot,exportBackup,importBackup,version:VERSION};
  window.exportHakamBackup=exportBackup;
  window.importHakamBackup=importBackup;
})();