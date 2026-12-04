/* HAKAM MAFIA 1.6 — lightweight interaction layer */
(()=>{
  'use strict';
  const app=document.getElementById('app');
  if(!app)return;

  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progress=document.createElement('div');
  progress.className='ui-scroll-progress';
  progress.setAttribute('aria-hidden','true');
  document.body.appendChild(progress);

  const topButton=document.createElement('button');
  topButton.className='ui-to-top';
  topButton.type='button';
  topButton.setAttribute('aria-label','العودة إلى أعلى الصفحة');
  topButton.title='العودة إلى الأعلى';
  topButton.textContent='↑';
  document.body.appendChild(topButton);
  topButton.addEventListener('click',()=>window.scrollTo({top:0,behavior:reduce?'auto':'smooth'}));

  let scrollQueued=false;
  function updateScroll(){
    const max=document.documentElement.scrollHeight-window.innerHeight;
    const amount=max>0?Math.min(1,Math.max(0,window.scrollY/max)):0;
    progress.style.transform='scaleX('+amount+')';
    topButton.classList.toggle('is-visible',window.scrollY>520);
    scrollQueued=false;
  }
  window.addEventListener('scroll',()=>{
    if(scrollQueued)return;
    scrollQueued=true;
    window.requestAnimationFrame(updateScroll);
  },{passive:true});
  window.addEventListener('resize',updateScroll);
  updateScroll();

  let revealObserver=null;
  if('IntersectionObserver'in window){
    revealObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
        if(entry.target.matches('.hero-stats strong'))animateCounter(entry.target);
      });
    },{threshold:.12,rootMargin:'0px 0px -28px 0px'});
  }

  const animatedCounters=new WeakSet();
  function animateCounter(el){
    if(reduce||animatedCounters.has(el))return;
    const target=Number(String(el.textContent).replace(/[^0-9.-]/g,''));
    if(!Number.isFinite(target)||target<=0)return;
    animatedCounters.add(el);
    const start=performance.now(),duration=680;
    const step=now=>{
      const t=Math.min(1,(now-start)/duration);
      const eased=1-Math.pow(1-t,3);
      el.textContent=String(Math.round(target*eased));
      if(t<1)window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }

  const revealSelector='.home-hero,.hero-install,.card,.bar,.judge-section,.ft';
  function attachHeroSpotlight(hero){
    if(reduce||hero.dataset.uiSpotlightReady||!window.matchMedia('(pointer:fine)').matches)return;
    hero.dataset.uiSpotlightReady='1';
    hero.addEventListener('pointermove',event=>{
      const rect=hero.getBoundingClientRect();
      hero.style.setProperty('--pointer-x',((event.clientX-rect.left)/rect.width*100)+'%');
      hero.style.setProperty('--pointer-y',((event.clientY-rect.top)/rect.height*100)+'%');
    });
    hero.addEventListener('pointerleave',()=>{
      hero.style.setProperty('--pointer-x','75%');
      hero.style.setProperty('--pointer-y','30%');
    });
  }

  function prepareReveal(el){
    if(el.dataset.uiRevealReady)return;
    el.dataset.uiRevealReady='1';
    if(reduce)return;
    el.classList.add('ui-reveal');
    if(revealObserver)revealObserver.observe(el);
    else el.classList.add('is-visible');
  }

  function decorate(scope){
    if(scope.matches&&scope.matches(revealSelector))prepareReveal(scope);
    scope.querySelectorAll(revealSelector).forEach(prepareReveal);
    if(scope.matches&&scope.matches('.home-hero'))attachHeroSpotlight(scope);
    scope.querySelectorAll('.home-hero').forEach(attachHeroSpotlight);
    scope.querySelectorAll('.hero-stats strong').forEach(el=>{
      if(el.dataset.uiCountReady)return;
      el.dataset.uiCountReady='1';
      if(revealObserver&&!reduce){
        el.classList.add('ui-reveal');
        revealObserver.observe(el);
      }else animateCounter(el);
    });
  }

  document.documentElement.classList.add('ui-ready');
  decorate(app);
  if('MutationObserver'in window){
    const observer=new MutationObserver(records=>{
      if(records.some(record=>record.addedNodes&&record.addedNodes.length))decorate(app);
    });
    observer.observe(app,{childList:true,subtree:true});
  }

  if(!reduce){
    document.addEventListener('pointerdown',event=>{
      const button=event.target.closest('button:not(:disabled)');
      if(!button||button.classList.contains('st'))return;
      const rect=button.getBoundingClientRect();
      const ripple=document.createElement('span');
      ripple.className='ui-ripple';
      ripple.style.left=(event.clientX-rect.left)+'px';
      ripple.style.top=(event.clientY-rect.top)+'px';
      button.appendChild(ripple);
      ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});
    },{passive:true});
  }

  window.HAKAM_INTERACTIONS=Object.freeze({version:'1.6.0',refresh:()=>decorate(app)});
})();
