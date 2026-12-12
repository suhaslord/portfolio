/* Page-local controls. The router disposes listeners, clocks and observers. */
'use strict';
window.mountPortfolioPage=({scope,gsap,ST,reduce,fine,on,cleanup})=>{
  const $=selector=>scope.querySelector(selector),$$=selector=>[...scope.querySelectorAll(selector)];
  const mobile=matchMedia('(max-width: 767px)');
  const canMove=()=>Boolean(gsap&&!reduce.matches);

  if(gsap)$$('.liquid').forEach(button=>{
    const fill=button.querySelector('.button-fill');if(!fill)return;
    const label=button.querySelector('.button-label');
    if(label&&!button.classList.contains('view-button')&&!label.querySelector('.button-label-main')){
      const main=document.createElement('span');main.className='button-label-main';
      while(label.firstChild)main.append(label.firstChild);
      const copy=main.cloneNode(true);copy.className='button-label-copy';copy.setAttribute('aria-hidden','true');
      label.append(main,copy);
    }
    let exit;gsap.set(fill,{y:0,yPercent:110});
    on(button,'pointerenter',()=>{
      if(!canMove()||!fine.matches)return;
      exit?.kill();gsap.to(fill,{yPercent:0,duration:.36,ease:'power3.out',overwrite:'auto'});
    });
    on(button,'pointerleave',()=>{
      if(!canMove()||!fine.matches)return;
      exit=gsap.to(fill,{yPercent:-110,duration:.29,ease:'power2.inOut',overwrite:'auto',onComplete:()=>gsap.set(fill,{yPercent:110})});
    });
    on(button,'focus',()=>{if(button.matches(':focus-visible')){exit?.kill();gsap.set(fill,{y:0,yPercent:0});}});
    on(button,'blur',()=>gsap.set(fill,{yPercent:110}));
  });

  const browser=$('.work-browser:not(.archive-browser)');
  if(browser){
    const collection=browser.querySelector('.project-collection'),items=[...collection.querySelectorAll('.work-item')];
    const filters=$$('[data-work-filter]'),views=$$('[data-work-view]'),status=browser.querySelector('[data-work-status]');
    let filter='all',view='list',change;
    const viewKey=()=>'portfolio:work-view'+(document.documentElement.dataset.theme||'');
    const restoreView=()=>{
      view=['pixel','notebook','studio'].includes(document.documentElement.dataset.theme)?'grid':'list';
      try{view=sessionStorage.getItem(viewKey())||view;}catch{}
    };
    restoreView();
    const commit=(refresh=true)=>{
      browser.classList.toggle('is-grid',mobile.matches||view==='grid');let count=0;
      items.forEach(item=>{item.hidden=filter!=='all'&&item.dataset.groups!==filter;if(!item.hidden)count++;});
      status.textContent=`${count} ${count===1?'case study':'case studies'}`;
      views.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.workView===(mobile.matches?'grid':view))));
      if(refresh)ST?.refresh();
    };
    const update=(motion=true,switchView=false,refresh=true)=>{
      window.dispatchEvent(new Event('work:change'));
      filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.workFilter===filter)));
      change?.kill();
      if(gsap)gsap.set(browser,{clearProps:'transform,opacity'});
      if(!canMove()||!motion||!switchView){commit(refresh);return;}
      views.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.workView===view)));
      change=gsap.timeline()
        .to(browser,{opacity:0,duration:.26,ease:'power1.out'})
        .call(commit)
        .set(browser,{y:80})
        .to(browser,{y:0,duration:.95,ease:'expo.out',clearProps:'transform'},.65)
        .to(browser,{opacity:1,duration:.31,ease:'power1.in',clearProps:'opacity'},.65);
    };
    filters.forEach(button=>on(button,'click',event=>{if(filter===button.dataset.workFilter)return;filter=button.dataset.workFilter;update(event.detail!==0);}));
    views.forEach(button=>on(button,'click',event=>{if(view===button.dataset.workView)return;view=button.dataset.workView;try{sessionStorage.setItem(viewKey(),view);}catch{}update(event.detail!==0,true);}));
    on(mobile,'change',()=>update(false));
    on(scope,'themechange',()=>{restoreView();update(false,false,false);});
    cleanup(()=>{
      change?.kill();
      if(gsap)gsap.set(browser,{clearProps:'transform,opacity'});
    });
    commit();
  }

  const badge=$('.cursor-badge');
  if(badge&&canMove()&&fine.matches){
    gsap.set(badge,{xPercent:-50,yPercent:-50,scale:0,autoAlpha:0});
    const x=gsap.quickTo(badge,'x',{duration:.2,ease:'power3.out'}),y=gsap.quickTo(badge,'y',{duration:.2,ease:'power3.out'});
    let active;
    const hide=({instant=false}={})=>{if(!active)return;active=null;if(instant){gsap.killTweensOf(badge);gsap.set(badge,{scale:0,autoAlpha:0});return;}gsap.to(badge,{scale:0,autoAlpha:0,duration:.4,ease:'power2.in',overwrite:'auto'});};
    const track=event=>{
      const link=event.target.closest('[data-cursor-only],.work-browser.is-grid .work-item');
      if(!link||event.pointerType==='touch'){hide();return;}
      if(active!==link){
        if(!active)gsap.set(badge,{x:event.clientX,y:event.clientY});
        active=link;badge.textContent=link.dataset.cursorOnly||'View';
        gsap.to(badge,{scale:1,autoAlpha:1,duration:.4,ease:'power3.out',overwrite:'auto'});
      }
      x(event.clientX);y(event.clientY);
    };
    on(scope,'pointermove',track);on(window,'scroll',()=>{if(active&&!active.matches(':hover'))hide();},{passive:true});
    on(scope,'pointerleave',hide);on(window,'blur',hide);on(scope,'click',hide);on(window,'work:change',hide);
    on(document,'keydown',()=>hide({instant:true}));
  }

  const clocks=$$('[data-local-time]');
  const clockFormat=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',hour12:true,timeZoneName:'short'});
  const tick=()=>{if(document.hidden)return;const now=new Date();clocks.forEach(clock=>{clock.textContent=clockFormat.format(now);clock.dateTime=now.toISOString();});};
  if(clocks.length){tick();const timer=setInterval(tick,30000);cleanup(()=>clearInterval(timer));on(document,'visibilitychange',tick);}
  const globeVisibility=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('is-offscreen',!entry.isIntersecting)));
  $$('.location-orb,.about-orb').forEach(globe=>globeVisibility.observe(globe));cleanup(()=>globeVisibility.disconnect());

  const form=$('[data-contact-form]');
  if(form)on(form,'submit',event=>{
    event.preventDefault();const fields=new FormData(form),value=key=>String(fields.get(key)||'').trim();
    const subject=value('topic')||'Portfolio inquiry';
    const body=`${value('message')}\n\nFrom: ${value('name')}\nEmail: ${value('email')}${value('organization')?'\nOrganization: '+value('organization'):''}`;
    const href=`mailto:suhas.aug20@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const draft=$('[data-contact-draft]');draft.href=href;draft.hidden=false;$('[data-contact-status]').textContent='Your email draft is ready.';window.location.href=href;
  });
};
