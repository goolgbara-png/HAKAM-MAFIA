/* HAKAM MAFIA 1.5 — local backup and restore.
   Backups may contain secret roles for an active match. Keep the file private. */
(function(){
  'use strict';
  const KEYS=['mafia.c','mafia.setup','mafia.st','mafia.h','mafia.g','mafia.s'];
  const VERSION=1;
  function validate(data){
    if(!data||typeof data!=='object'||Array.isArray(data))return {ok:false,error:'صيغة الملف غير صحيحة'};
    if(data.format!=='hakam-mafia-backup'||data.version!==VERSION)return {ok:false,error:'إصدار النسخة الاحتياطية غير مدعوم'};
    if(!data.data||typeof data.data!=='object'||Array.isArray(data.data))return {ok:false,error:'لا توجد بيانات صالحة داخل النسخة'};
    for(const key of Object.keys(data.data)){
      if(!KEYS.includes(key))return {ok:false,error:'النسخة تحتوي على حقل غير معروف: '+key};
      if(typeof data.data[key]!=='string')return {ok:false,error:'قيمة تخزين غير صالحة'};
      try{JSON.parse(data.data[key])}catch(_){return {ok:false,error:'تعذّرت قراءة بيانات '+key}}
    }
    if(data.data['mafia.g']){
      const game=JSON.parse(data.data['mafia.g']);
      if(!game||typeof game!=='object'||Array.isArray(game))return {ok:false,error:'بيانات الجلسة غير صالحة'};
      if(game.G!==null&&game.G!==undefined){
        const g=game.G;
        if(!Array.isArray(g.names)||!Array.isArray(g.roles)||!Array.isArray(g.alive)||g.names.length!==g.roles.length||g.names.length!==g.alive.length||g.names.length>20)return {ok:false,error:'بنية اللاعبين في الجلسة غير صالحة'};
      }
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
  async function importBackup(input){
    const file=input&&input.files&&input.files[0];if(!file)return;
    try{
      if(file.size>2*1024*1024)throw new Error('حجم الملف أكبر من 2 ميغابايت');
      const data=JSON.parse(await file.text()),check=validate(data);
      if(!check.ok)throw new Error(check.error);
      if(!confirm('سيتم استبدال بيانات HAKAM MAFIA المحلية بالنسخة المختارة. هل أنشأت نسخة من بياناتك الحالية؟'))return;
      for(const key of KEYS)localStorage.removeItem(key);
      for(const [key,value] of Object.entries(data.data))localStorage.setItem(key,value);
      toast('تم الاستيراد. سيعاد تحميل التطبيق لاستعادة الحالة.');
      setTimeout(()=>location.reload(),500);
    }catch(error){toast('لم يتم الاستيراد: '+(error.message||'ملف غير صالح'))}
    finally{input.value=''}
  }
  window.HAKAM_BACKUP={validate,snapshot,exportBackup,importBackup,version:VERSION};
  window.exportHakamBackup=exportBackup;
  window.importHakamBackup=importBackup;
})();