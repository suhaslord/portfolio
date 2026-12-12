(() => {
  'use strict';
  const root=document.documentElement, gsap=window.gsap, ST=window.ScrollTrigger;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
  const curtain=document.querySelector('.page-transition'), label=curtain?.querySelector('.transition-label');
  const topCurve=curtain?.querySelector('.transition-curve-top'), bottomCurve=curtain?.querySelector('.transition-curve-bottom');
  const canMove=()=>Boolean(gsap&&!reduce.matches);
  let page,entering,requestedURL,transitionURL,changing=false,keyboardRoute=false;
  if(curtain)curtain.dataset.navigationCount='0';
  if(gsap&&ST){gsap.registerPlugin(ST);ST.config({ignoreMobileResize:true});}
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  const favicon=document.querySelector('link[rel=icon]');
  if(favicon)favicon.href=favicon.href;

  // Keep native document coordinates for anchors, sticky elements and keyboard input.
  let wheel;
  const advance=time=>wheel.raf(time*1000);
  function configureMotion(){
    root.classList.toggle('motion-ready',canMove());
    if(wheel){
      gsap.ticker.remove(advance);
      wheel.destroy();
      wheel=null;
    }
    if(!canMove()||!fine.matches||!window.Lenis)return;
    wheel=new window.Lenis({
      lerp:.105, smoothWheel:true, syncTouch:false, anchors:false,
      prevent:node=>node.matches('.menu-panel,.resume-sidebar,textarea'),
      virtualScroll:input=>{
        // Preserve small trackpad movements and soften coarse wheel steps.
        const distance=Math.abs(input.deltaY);
        if(input.event.type==='wheel')input.deltaY*=.4+.6*Math.max(0,1-distance/100)**2;
      },
    });
    wheel.on('scroll',()=>ST?.update());
    gsap.ticker.add(advance,false,true);
  }
  configureMotion();
  function moveScroll(target=0,immediate=true){
    if(wheel){
      wheel.resize();
      wheel.scrollTo(target,{immediate,force:true,lerp:.1});
    }else if(typeof target==='number')window.scrollTo({top:target,behavior:immediate?'instant':'smooth'});
    else target.scrollIntoView({behavior:immediate?'instant':'smooth'});
  }

  function mount(scope){
    const controller=new AbortController(),disposers=[];
    const $=s=>scope.querySelector(s), $$=s=>[...scope.querySelectorAll(s)];
    const on=(target,event,fn,options={})=>target?.addEventListener(event,fn,{...options,signal:controller.signal});
    const cleanup=fn=>disposers.push(fn);
    let closeMenu=()=>{};
    const setup=()=>{
      const toggle=$('.menu-toggle'),panel=$('.menu-panel'),scrim=$('.menu-scrim'),curve=$('.menu-curve');
      const background=$$('.site-header,#main,[data-footer-reveal],.site-footer');
      let menuOpen=false,menuMotion,returnFocus;
      const menuLinks=panel?.querySelectorAll('nav a');
      if(panel&&canMove()){
        gsap.set(panel,{x:0,xPercent:115});
        gsap.set(curve,{scaleX:1});gsap.set(menuLinks,{x:68,rotate:4});
      }
      closeMenu=({instant=false,restoreFocus=true}={})=>{
        if(!menuOpen)return;
        menuOpen=false;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation');
        panel.setAttribute('aria-hidden','true');panel.inert=true;menuMotion?.kill();
        const finish=()=>{root.classList.remove('menu-open');if(!changing)wheel?.start();background.forEach(el=>el.inert=false);if(gsap){gsap.set(curve,{scaleX:1});gsap.set(menuLinks,{x:68,rotate:4});}if(restoreFocus)returnFocus?.focus({preventScroll:true});};
        if(!canMove()||instant){if(gsap){gsap.set(panel,{x:0,xPercent:115});gsap.set(scrim,{opacity:0});}finish();}
        else menuMotion=gsap.timeline({onComplete:finish}).to(panel,{xPercent:115,duration:.46,ease:'power3.inOut'},0).to(curve,{scaleX:1,duration:.46,ease:'power3.inOut'},0).to(scrim,{opacity:0,duration:.4},0);
      };
      const openMenu=instant=>{
        if(!panel)return;
        entering?.progress(1);returnFocus=document.activeElement;menuOpen=true;root.classList.add('menu-open');
        toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Close navigation');panel.setAttribute('aria-hidden','false');panel.inert=false;
        wheel?.stop();background.forEach(el=>el.inert=true);menuMotion?.kill();
        const focus=()=>panel.querySelector('nav a')?.focus({preventScroll:true});
        if(!canMove()||instant){if(gsap){gsap.set(panel,{x:0,xPercent:0});gsap.set(curve,{scaleX:0});gsap.set(menuLinks,{x:0,rotate:0});gsap.set(scrim,{opacity:1});}focus();}
        else menuMotion=gsap.timeline({onComplete:focus})
          .to(panel,{xPercent:0,duration:.67,ease:'power4.out'},0)
          .to(curve,{scaleX:0,duration:.74,ease:'power4.out'},0)
          .to(menuLinks,{x:0,rotate:0,duration:.64,stagger:.045,ease:'power4.out'},.075)
          .to(scrim,{opacity:1,duration:.4},0);
      };
      on(toggle,'click',e=>menuOpen?closeMenu({instant:e.detail===0}):openMenu(e.detail===0));
      on(scrim,'click',()=>closeMenu());
      on(document,'keydown',e=>{
        if(!menuOpen)return;
        if(e.key==='Escape'){closeMenu();return;}
        if(e.key!=='Tab')return;
        const links=[...panel.querySelectorAll('a')],first=links[0],last=links.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();toggle.focus();}
        else if(e.shiftKey&&document.activeElement===toggle){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();toggle.focus();}
        else if(!e.shiftKey&&document.activeElement===toggle){e.preventDefault();first.focus();}
      });
      on($('.print-button'),'click',()=>window.print());
      cleanup(()=>{menuMotion?.kill();closeMenu({instant:true,restoreFocus:false});});

      const hero=$('.hero'),track=$('.name-track');
      if(canMove()&&track){
        let width=1,position=0,direction=1,speed=1,velocity=1,skew=0,skewTarget=0,visible=true;
        const measure=()=>width=track.firstElementChild.getBoundingClientRect().width;
        measure();const resize=new ResizeObserver(measure);resize.observe(track.firstElementChild);cleanup(()=>resize.disconnect());

        let lastY=scrollY,lastTime=performance.now();
        on(window,'scroll',()=>{
          const now=performance.now(),dy=scrollY-lastY;
          const rate=dy/Math.max(16,now-lastTime);
          lastY=scrollY;lastTime=now;
          if(!visible||!dy)return;
          if(Math.abs(rate)>.06)direction=Math.sign(dy);
          speed=1+Math.min(Math.abs(rate)*.34,1.25);
          skewTarget=gsap.utils.clamp(-1,1,-rate*.24);
        },{passive:true});
        cleanup(()=>track.style.removeProperty('transform'));
        const tick=(_time,delta)=>{
          if(!visible||document.hidden||reduce.matches)return;
          const dt=Math.min(delta,50);velocity+=(direction*speed-velocity)*(1-Math.exp(-dt/160));
          position=(position+velocity*dt*.074+width)%width;skew+=(skewTarget-skew)*(1-Math.exp(-dt/180));
          track.style.transform=`translate3d(${-position}px,0,0) skewX(${skew}deg)`;
          skewTarget*=Math.exp(-dt/220);speed+=(1-speed)*(1-Math.exp(-dt/260));
        };
        const observer=new IntersectionObserver(([entry])=>{
          visible=entry.isIntersecting;
          hero.classList.toggle('is-offscreen',!visible);
          if(visible)gsap.ticker.add(tick);else gsap.ticker.remove(tick);
        });
        observer.observe(hero);
        cleanup(()=>{observer.disconnect();gsap.ticker.remove(tick);});
      }
      if(canMove()&&ST){
        if(hero){
          ST.create({trigger:hero,start:'top top',end:'42% top',onLeave:()=>root.classList.add('has-scrolled'),onEnterBack:()=>root.classList.remove('has-scrolled')});
          const portrait=$('.hero-portrait');
          if(portrait)gsap.to(portrait,{yPercent:18,ease:'none',scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:true}});
          gsap.to($('.hero-arrow'),{rotation:90,ease:'none',scrollTrigger:{trigger:hero,start:'bottom bottom',end:'bottom top',scrub:true}});
        }else ST.create({start:100,onEnter:()=>root.classList.add('has-scrolled'),onLeaveBack:()=>root.classList.remove('has-scrolled')});
        if($('.intro-side')){
          gsap.from($('.intro-side'),{y:45,opacity:0,duration:.72,ease:'expo.out',scrollTrigger:{trigger:$('.introduction'),start:'top 95%',toggleActions:'play none none none'}});
          if(fine.matches)gsap.from($('.intro-circle-wrap'),{y:80,ease:'none',scrollTrigger:{trigger:$('.introduction'),start:'top bottom',end:'bottom top',scrub:true}});
        }
        $$('[data-footer-reveal]').forEach(footer=>{
          const st={trigger:footer,start:'top bottom',end:'bottom bottom',scrub:true};
          gsap.fromTo(footer.querySelector('.contact-curve'),{scaleY:1},{scaleY:0,ease:'none',scrollTrigger:st});
          gsap.from(footer.querySelector('.footer-content'),{y:fine.matches?-240:-65,ease:'none',scrollTrigger:st});
          const cta=footer.querySelector('.contact-cta-wrap'),arrow=footer.querySelector('.contact-arrow');
          if(cta)gsap.from(cta,{x:fine.matches?-55:-20,ease:'none',scrollTrigger:st});
          if(arrow)gsap.from(arrow,{rotation:15,ease:'none',scrollTrigger:st});
        });
        const image=$('.about-image img:not(.profile-photo)');
        if(image)gsap.fromTo(image,{yPercent:-5,scale:1.12},{yPercent:5,scale:1.12,ease:'none',scrollTrigger:{trigger:image.parentElement,start:'top bottom',end:'bottom top',scrub:true}});
        if($('.about-disciplines'))gsap.fromTo($('.about-disciplines'),{backgroundColor:'#fff'},{backgroundColor:'#e7e8e9',ease:'none',scrollTrigger:{trigger:$('.about-disciplines'),start:'top bottom',end:'bottom bottom',scrub:true}});
        const orb=$('.about-orb');if(orb)gsap.to(orb,{rotation:90,ease:'none',scrollTrigger:{trigger:$('.about-divider'),start:'top bottom',end:'top top',scrub:true}});

      }else $$('.reveal').forEach(el=>el.classList.add('is-visible'));

      window.mountPortfolioFlow?.({scope,gsap,ST,reduce,fine,on,cleanup});
      window.PortfolioMotion?.mount({scope,gsap,ST,reduce,fine,on,cleanup,canPreview:()=>!changing});
      window.mountPortfolioPage?.({scope,gsap,ST,reduce,fine,on,cleanup});
    };
    let context;
    if(gsap)context=gsap.context(setup,scope);else setup();
    // Fixed hover images cannot change document geometry. Batch actual layout changes.
    let refreshFrame=0;
    const refresh=()=>{
      if(controller.signal.aborted||!scope.isConnected||refreshFrame)return;
      refreshFrame=requestAnimationFrame(()=>{refreshFrame=0;if(scope.isConnected)ST?.refresh();});
    };
    cleanup(()=>cancelAnimationFrame(refreshFrame));
    $$('img').filter(img=>!img.closest('.work-preview')&&!(img.hasAttribute('width')&&img.hasAttribute('height'))).forEach(img=>on(img,'load',refresh,{once:true}));if(document.fonts?.status==='loading')document.fonts.ready.then(refresh);
    return {scope,closeMenu,destroy(){controller.abort();disposers.forEach(fn=>fn());context?.revert();gsap?.killTweensOf(scope.querySelectorAll('*'));}};
  }

  // A suspended animation frame must not keep the router locked.
  function waitForCurtain(timeline,seconds){
    return new Promise(resolve=>{
      const timeout=setTimeout(()=>{
        timeline.progress(1);
        resolve();
      },seconds*1000+250);
      timeline.call(()=>{clearTimeout(timeout);resolve();},null,seconds);
    });
  }
  function reveal(scope,{instant=false}={}){
    entering?.kill();
    if(!canMove()||instant){if(gsap&&curtain)gsap.set(curtain,{visibility:'hidden',yPercent:-115});return Promise.resolve();}
    const home=scope.dataset.barbaNamespace==='home';
    const covered=curtain&&changing,at=covered ? .065 : 0;
    entering=gsap.timeline();
    if(covered){
      gsap.set(curtain,{y:0,yPercent:0,visibility:'visible'});gsap.set(topCurve,{scaleY:0});gsap.set(bottomCurve,{scaleY:1});
      if(label.textContent)label.textContent=scope.dataset.pageTitle;
      entering.to(label,{opacity:0,y:-35,duration:.31,ease:'power2.inOut'},at)
        .to(curtain,{yPercent:-115,duration:.66,ease:'power2.inOut',onComplete:()=>gsap.set(curtain,{visibility:'hidden'})},at)
        .to(bottomCurve,{scaleY:0,duration:.57,ease:'power2.out'},at+.09);
    }
    // The headline follows the clearing edge. Smaller elements settle just after it.
    const start=covered?at+.25:0;
    const lift=(selector,y,offset,duration=.94,stagger=.055)=>{
      const elements=scope.querySelectorAll(selector);
      if(elements.length)entering.from(elements,{y,opacity:0,duration,stagger,
        ease:'power4.out',clearProps:'transform,opacity'},start+offset);
    };
    lift('.site-header',-15,.08,.8);
    if(home){
      lift('.hero-portrait-motion',54,0,1.08);
      lift('.hero-role,.location',32,.1);
      lift('.name-marquee',fine.matches?120:55,.065,1.14);
      lift('.hero-scroll',16,.22);
    }else{
      const lines=scope.querySelectorAll('.title-line>span');
      if(lines.length)entering.from(lines,{yPercent:108,duration:1.02,stagger:.085,
        ease:'power4.out',clearProps:'transform'},start);
      else lift('.case-heading h1,.resume-intro h1',fine.matches?78:42,0,1.02);
      lift('.work-controls,.about-divider,.contact-identity,.case-meta,.resume-intro .case-intro,.resume-contact',42,.085);
      lift('.work-table-head,.contact-layout,.resume-grid',28,.15);
      lift('.about-image-frame,.case-primary .case-visit',32,.16);
      lift('.work-browser .project-collection',26,.18,.86);
    }
    return covered?waitForCurtain(entering,at+.66):Promise.resolve();
  }
  function syncDocument(next){
    const parsed=new DOMParser().parseFromString(next.html,'text/html');document.body.className=next.container.dataset.bodyClass;document.body.dataset.pageTitle=next.container.dataset.pageTitle;document.title=parsed.title;
    for(const selector of ['meta[name="description"]','meta[name="theme-color"]','meta[property="og:title"]','meta[property="og:description"]','meta[property="og:url"]','link[rel="canonical"]']){
      const source=parsed.querySelector(selector),destination=document.querySelector(selector);if(source&&destination)source.getAttributeNames().forEach(name=>destination.setAttribute(name,source.getAttribute(name)));
    }
    root.classList.remove('has-scrolled','menu-open');
  }
  const shell=document.querySelector('[data-barba="container"]');if(!shell)return;
  page=mount(shell);
  // On slow loads never hide content that the visitor has already seen.
  const painted=performance.getEntriesByName('first-contentful-paint')[0];
  reveal(shell,{instant:Boolean(location.hash)||(painted&&performance.now()-painted.startTime>220)});

  const normalize=path=>path.replace(/index\.html$/,'');
  document.addEventListener('click',event=>{
    const anchor=event.target.closest('a[href]');
    if(!anchor||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||anchor.target==='_blank'||anchor.hasAttribute('download'))return;
    const url=new URL(anchor.href,location.href);if(url.origin!==location.origin)return;keyboardRoute=event.detail===0;
    if(normalize(url.pathname)!==normalize(location.pathname)){requestedURL=url;return;}
    const target=url.hash?document.getElementById(decodeURIComponent(url.hash.slice(1))):0;if(url.hash&&!target)return;
    event.preventDefault();event.stopPropagation();entering?.progress(1);page.closeMenu({instant:true,restoreFocus:false});
    if(location.hash!==url.hash){
      if(window.barba)window.barba.history.add(url.href,anchor,'push');else history.pushState(null,'',url.href);
    }
    moveScroll(target,!canMove()||keyboardRoute);
    if(keyboardRoute&&target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}
  },true);
  window.addEventListener('popstate',()=>{requestedURL=new URL(location.href);},{capture:true});

  if(window.barba)window.barba.init({timeout:8000,preventRunning:true,prevent:({href})=>new URL(href,location.href).pathname.endsWith('/archive.html'),transitions:[{
    name:'continuous-curtain',
    async leave(data){
      transitionURL=requestedURL;requestedURL=null;
      changing=true;root.classList.add('is-transitioning');wheel?.stop();entering?.progress(1);
      if(canMove()&&!keyboardRoute&&curtain){
        label.textContent=data.trigger?.dataset?.transitionTitle||data.next.container?.dataset.pageTitle||'';label.lang='en';gsap.set(curtain,{y:0,yPercent:115,visibility:'visible'});gsap.set(label,{y:35,opacity:0});gsap.set(topCurve,{scaleY:1});
        const cover=gsap.timeline()
          .to(curtain,{yPercent:0,duration:.47,ease:'power2.inOut'},0)
          .to(topCurve,{scaleY:0,duration:.47,ease:'power2.in'},0)
          .to(label,{y:0,opacity:1,duration:.26,ease:'power3.out'},.21);
        await waitForCurtain(cover,.47);
      }
      page.closeMenu({instant:true,restoreFocus:false});
      page.destroy();data.current.container.remove();
    },
    beforeEnter(data){syncDocument(data.next);moveScroll(0,true);page=mount(data.next.container);ST?.refresh();},
    async enter(data){await reveal(data.next.container,{instant:keyboardRoute});},
    after(data){
      wheel?.start();changing=false;keyboardRoute=false;root.classList.remove('is-transitioning');
      // An XHR response URL omits its fragment. Restore the clicked section target.
      const hash=transitionURL?.hash.slice(1)||data.next.url.hash?.replace(/^#/,'');
      if(hash){
        const destination=new URL(data.next.url.href||location.href);destination.hash=hash;
        window.barba.history.add(destination.href,data.trigger,'replace');
        window.barba.history.update({ns:data.next.namespace});
        data.next.url.hash=hash;data.next.url.href=destination.href;
      }
      const target=hash?document.getElementById(decodeURIComponent(hash)):document.getElementById('main');
      if(hash&&target)moveScroll(target,true);if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}
      document.querySelector('[data-page-announcement]').textContent=data.next.container.dataset.pageTitle;
      if(curtain)curtain.dataset.navigationCount=String(Number(curtain.dataset.navigationCount)+1);
      transitionURL=null;
    },
  }]});
  // Validate browser-cached HTML after a deployment, while retaining Barba prefetching.
  window.barba?.headers?.set('Cache-Control','no-cache');
  reduce.addEventListener('change',()=>{entering?.progress(1);page.destroy();configureMotion();page=mount(document.querySelector('[data-barba="container"]'));ST?.refresh();});
  fine.addEventListener('change',()=>{if(changing)return;entering?.progress(1);page.destroy();configureMotion();page=mount(document.querySelector('[data-barba="container"]'));ST?.refresh();});
  window.addEventListener('pageshow',event=>{if(event.persisted){wheel?.start();changing=false;root.classList.remove('is-transitioning');if(gsap)gsap.set(curtain,{visibility:'hidden',yPercent:-115});}});
})();
