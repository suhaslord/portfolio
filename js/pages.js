/* Page-local controls. The router disposes listeners, clocks and observers. */
'use strict';
window.mountPortfolioPage=({scope,gsap,reduce,fine,on,cleanup})=>{
  const $=selector=>scope.querySelector(selector),$$=selector=>[...scope.querySelectorAll(selector)];
  const canMove=()=>Boolean(gsap&&!reduce.matches);

  if(gsap)$$('.liquid').forEach(button=>{
    const fill=button.querySelector('.button-fill');if(!fill)return;
    const label=button.querySelector('.button-label');
    if(label&&!label.querySelector('.button-label-main')){
      const main=document.createElement('span');main.className='button-label-main';
      while(label.firstChild)main.append(label.firstChild);
      const copy=main.cloneNode(true);copy.className='button-label-copy';copy.setAttribute('aria-hidden','true');
      label.append(main,copy);
    }
    let exit;gsap.set(fill,{y:0,yPercent:110});
    on(button,'pointerenter',()=>{
      if(!canMove()||!fine.matches)return;
      exit?.kill();gsap.to(fill,{yPercent:0,duration:.55,ease:'power3.out',overwrite:'auto'});
    });
    on(button,'pointerleave',()=>{
      if(!canMove()||!fine.matches)return;
      exit=gsap.to(fill,{yPercent:-110,duration:.45,ease:'power2.inOut',overwrite:'auto',onComplete:()=>gsap.set(fill,{yPercent:110})});
    });
    on(button,'focus',()=>{if(button.matches(':focus-visible')){exit?.kill();gsap.set(fill,{y:0,yPercent:0});}});
    on(button,'blur',()=>gsap.set(fill,{yPercent:110}));
  });

  const badge=$('.cursor-badge');
  if(badge&&canMove()&&fine.matches){
    gsap.set(badge,{xPercent:-50,yPercent:-50,scale:.85,autoAlpha:0});
    const x=gsap.quickTo(badge,'x',{duration:.35,ease:'power3.out'}),y=gsap.quickTo(badge,'y',{duration:.35,ease:'power3.out'});
    let active,known=false,sampleNeeded=false,pointer={x:0,y:0};
    const hide=({instant=false}={})=>{if(!active)return;active=null;if(instant){gsap.killTweensOf(badge);gsap.set(badge,{scale:.85,autoAlpha:0});return;}gsap.to(badge,{scale:.85,autoAlpha:0,duration:.22,ease:'power2.out',overwrite:'auto'});};
    const sample=()=>{
      if(!known)return;
      const hovered=document.elementFromPoint(pointer.x,pointer.y);
      const link=hovered?.closest('[data-cursor-only]');
      if(!link||!scope.contains(link)||!canMove()||!fine.matches){hide();return;}
      if(active!==link){const first=!active;active=link;badge.textContent=link.dataset.cursorOnly||'View';if(first)gsap.set(badge,{x:pointer.x,y:pointer.y});gsap.to(badge,{scale:1,autoAlpha:1,duration:.4,ease:'power3.out',overwrite:'auto'});}
      x(pointer.x);y(pointer.y);
    };
    const requestSample=()=>{sampleNeeded=true;};
    on(document,'pointermove',event=>{if(event.pointerType==='touch'){known=false;hide();return;}known=true;pointer={x:event.clientX,y:event.clientY};requestSample();});
    on(window,'scroll',requestSample,{passive:true});on(window,'blur',()=>{known=false;hide();});on(scope,'click',hide);
    on(document,'keydown',()=>{known=false;hide({instant:true});});
    on(document,'pointerout',event=>{if(!event.relatedTarget){known=false;hide();}});
    const follow=()=>{if(sampleNeeded&&!document.hidden){sampleNeeded=false;sample();}};
    gsap.ticker.add(follow);cleanup(()=>gsap.ticker.remove(follow));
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
