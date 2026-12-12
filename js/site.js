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

  // Keep touch, keyboard and precision trackpad input native. Run only while easing a wheel step.
  let wheel,frame=0;
  function scrollFrame(now){
    // A native scroll, scrollbar drag or focus jump takes priority over wheel inertia.
    if(wheel.isScrolling==='smooth'&&Math.abs(wheel.animatedScroll-scrollY)>1){
      wheel.reset();frame=0;return;
    }
    wheel.raf(now);
    frame=wheel.isScrolling==='smooth'?requestAnimationFrame(scrollFrame):0;
  }
  function configureMotion(){
    cancelAnimationFrame(frame);frame=0;
    wheel?.destroy();wheel=null;
    if(canMove()&&fine.matches&&window.Lenis){
      wheel=new window.Lenis({
        lerp:.11,anchors:false,syncTouch:false,
        prevent:node=>node.matches('textarea,.menu-panel,.resume-sidebar'),
        virtualScroll:({event,deltaY})=>{
          if(event.type!=='wheel'||event.ctrlKey||!deltaY)return false;
          if(Math.abs(deltaY)<64&&wheel.isScrolling!=='smooth')return false;
          if(!frame){
            // Prime the clock after idle so a long gap cannot consume the whole step.
            wheel.raf(performance.now()-16);
            frame=requestAnimationFrame(scrollFrame);
          }
        },
      });
    }
    root.classList.toggle('motion-ready',canMove());
  }
  configureMotion();
  const interruptWheel=()=>{
    if(!frame)return;
    cancelAnimationFrame(frame);frame=0;wheel?.reset();
  };
  for(const event of ['pointerdown','touchstart','keydown']){
    window.addEventListener(event,interruptWheel,{passive:true,capture:true});
  }
  function moveScroll(target=0,immediate=true){
    interruptWheel();
    if(wheel&&immediate){wheel.resize();wheel.scrollTo(target,{immediate:true,force:true});return;}
    const behavior=immediate?'instant':'smooth';
    if(typeof target==='number')window.scrollTo({top:target,behavior});
    else target.scrollIntoView({behavior});
  }

  function mountThemeKey(scope,on,cleanup){
    const key=scope.querySelector('.theme-key');
    const names=key.dataset.themes.split(' ');
    const label=key.querySelector('.key-label'),steps=key.querySelector('.key-steps').children;
    const [socket,cap]=key.querySelectorAll('img');
    const color=document.querySelector('meta[name="theme-color"]');
    let index=Math.max(0,names.indexOf(root.dataset.theme));
    let press,arrival,detail,refreshFrame;
    const title=name=>name[0].toUpperCase()+name.slice(1);
    const asset=(name,part)=>key.dataset.assets+(name==='classic'?part+'.webp':name+'-'+part+'.svg');

    function reflect(){
      const name=names[index],next=title(names[(index+1)%names.length]);
      const current=title(name)+' theme, '+(index+1)+' of '+names.length;
      key.setAttribute('aria-label',current+'. Switch to '+next);
      key.title=current+' · Click for '+next+' · Shift-click to go back';
      label.textContent=index?title(name):'Shift theme';
      Array.from(steps).forEach((mark,i)=>mark.classList.toggle('active',index===i));
      socket.src=asset(name,'switch');
      cap.src=asset(name,'cap');
      color.content=index?getComputedStyle(root).getPropertyValue('--paper').trim():scope.dataset.themeColor;
    }

    // Warm only the next choice, after the visitor shows interest.
    function prepare(direction=1){
      if(navigator.connection?.saveData)return;
      const name=names[(index+direction+names.length)%names.length];
      const files=[asset(name,'switch'),asset(name,'cap')];
      const fonts={pixel:['Pixel','Plex'],press:['Press'],signal:['Space','Plex'],notebook:['Note'],studio:['Studio','Space']};
      for(const family of fonts[name]||[])document.fonts?.load('16px '+family).catch(()=>{});
      if(scope.querySelector('.hero')){
        const artwork={pixel:['avatar','pixel-hills'],signal:['orbit'],notebook:['satellite']};
        for(const file of artwork[name]||[])files.push(key.dataset.assets+file+'.svg');
      }
      for(const src of files){
        const image=new Image();
        image.fetchPriority='low';
        image.src=src;
        image.decode().catch(()=>{});
      }
    }

    function cycle(direction,animate){
      if(changing)return;
      arrival?.cancel();detail?.cancel();
      press?.cancel();
      if(animate&&canMove()){
        press=cap.animate([
          {transform:'translateY(12%)'},
          {transform:'translateY(-3%)',offset:.55},
          {transform:'translateY(0)'}
        ],{duration:195,easing:'cubic-bezier(.22,.75,.28,1)'});
      }
      index=(index+direction+names.length)%names.length;
      if(index)root.dataset.theme=names[index];else delete root.dataset.theme;
      try{localStorage.setItem('portfolio:theme',names[index]);}catch{}
      reflect();
      scope.dispatchEvent(new Event('themechange'));
      if(animate&&canMove()){
        const target=scope.querySelector(index?'h1':'.name-marquee,h1:not(.hero-title)');
        if(target){
          const moves={pixel:'0 12px',press:'0 -10px',signal:'-14px 0',notebook:'0 16px',studio:'22px 0'};
          arrival=target.animate([{translate:moves[names[index]]||'0 8px',opacity:.72},{translate:'0 0',opacity:1}],
            {duration:index===1?165:245,easing:index===1?'steps(4,end)':'cubic-bezier(.16,1,.3,1)'});
        }
        const art=scope.querySelector('.hero-portrait');
        if(art&&index){
          const pose={pixel:'scale(.92)',press:'translateY(10px)',signal:'rotate(-14deg)',notebook:'rotate(5deg)',studio:'translateX(18px)'};
          detail=art.animate([{transform:pose[names[index]],opacity:.7},{transform:'none',opacity:1}],
            {duration:310,easing:'cubic-bezier(.18,.85,.25,1)'});
        }
      }
      cancelAnimationFrame(refreshFrame);
      refreshFrame=requestAnimationFrame(()=>{
        ST?.refresh();
        if(document.fonts?.status==='loading')document.fonts.ready.then(()=>{
          if(scope.isConnected)ST?.refresh();
        });
      });
      prepare(direction);
    }

    reflect();
    key.hidden=false;
    on(key,'pointerenter',()=>prepare(),{once:true});
    on(key,'focus',()=>{if(key.matches(':focus-visible'))prepare();},{once:true});
    on(key,'click',event=>cycle(event.shiftKey?-1:1,event.detail>0));
    on(key,'keydown',event=>{
      if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();
      cycle(event.key==='ArrowLeft'?-1:1,false);
    });
    cleanup(()=>{press?.cancel();arrival?.cancel();detail?.cancel();cancelAnimationFrame(refreshFrame);});
  }

  function mount(scope){
    const controller=new AbortController(),disposers=[];
    const $=s=>scope.querySelector(s), $$=s=>[...scope.querySelectorAll(s)];
    const on=(target,event,fn,options={})=>target?.addEventListener(event,fn,{...options,signal:controller.signal});
    const cleanup=fn=>disposers.push(fn);
    // Scrolling rows past a stationary cursor fires mouseover for every link.
    // Only prefetch after a deliberate hover, or immediately on press.
    if(window.barba&&!navigator.connection?.saveData){
      let pending,timer;
      const cancel=()=>{clearTimeout(timer);pending=null;};
      const prepare=event=>{
        const link=event.target.closest('a[data-transition-title][href]');
        if(!link||link.origin!==location.origin||link.pathname===location.pathname){cancel();return;}
        if(event.type==='pointerdown'){
          cancel();
          if(event.button===0)window.barba.prefetch(link.href);
        }else if(pending!==link&&event.pointerType!=='touch'){
          cancel();pending=link;
          timer=setTimeout(()=>window.barba.prefetch(link.href),110);
        }
      };
      on(scope,'pointermove',prepare);
      on(scope,'pointerdown',prepare);
      on(scope,'pointerleave',cancel);
      on(window,'scroll',()=>{if(pending&&!pending.matches(':hover'))cancel();},{passive:true});
      cleanup(cancel);
    }
    let closeMenu=()=>{};
    const setup=()=>{
      const toggle=$('.menu-toggle'),menuTop=$('.menu-top'),panel=$('.menu-panel'),scrim=$('.menu-scrim'),curve=$('.menu-curve');
      const background=$$('.site-header,#main,[data-footer-reveal],.site-footer');
      mountThemeKey(scope,on,cleanup);
      let menuOpen=false,menuMotion,returnFocus;
      const menuLinks=panel?.querySelectorAll('nav a');
      // Cubic-bezier(.7,0,.2,1), sampled in time rather than curve parameter.
      const menuEase=time=>{
        let lo=0,hi=1;
        for(let i=0;i<13;i++){
          const t=(lo+hi)/2;
          if(2.1*t*(1-t)**2+.6*t*t*(1-t)+t**3<time)lo=t;else hi=t;
        }
        const t=(lo+hi)/2;
        return t*t*(3-2*t);
      };
      if(panel&&canMove()){
        gsap.set(panel,{x:0,xPercent:116});
        gsap.set(curve,{scaleX:1});gsap.set(menuLinks,{x:220});
      }
      closeMenu=({instant=false,restoreFocus=true}={})=>{
        if(!menuOpen)return;
        menuOpen=false;menuTop.setAttribute('aria-expanded','false');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation');
        panel.setAttribute('aria-hidden','true');panel.inert=true;menuMotion?.kill();
        const finish=()=>{root.classList.remove('menu-open');if(!changing)wheel?.start();background.forEach(el=>el.inert=false);if(gsap){gsap.set(curve,{scaleX:1});gsap.set(menuLinks,{x:220});}if(restoreFocus)returnFocus?.focus({preventScroll:true});};
        if(!canMove()||instant){if(gsap){gsap.set(panel,{x:0,xPercent:116});gsap.set(scrim,{opacity:0});}finish();}
        else menuMotion=gsap.timeline({onComplete:finish})
          .to(panel,{xPercent:116,duration:.8,ease:menuEase},0)
          .to(curve,{scaleX:1,duration:.8,ease:menuEase},0)
          .to(menuLinks,{x:220,duration:.8,ease:menuEase},0)
          .to(scrim,{opacity:0,duration:.8,ease:menuEase},0);
      };
      const openMenu=instant=>{
        if(!panel)return;
        entering?.progress(1);returnFocus=document.activeElement;menuOpen=true;menuTop.setAttribute('aria-expanded','true');wheel?.stop();root.classList.add('menu-open');
        toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Close navigation');panel.setAttribute('aria-hidden','false');panel.inert=false;
        background.forEach(el=>el.inert=true);menuMotion?.kill();
        const focus=()=>panel.querySelector('nav a')?.focus({preventScroll:true});
        if(!canMove()||instant){if(gsap){gsap.set(panel,{x:0,xPercent:0});gsap.set(curve,{scaleX:0});gsap.set(menuLinks,{x:0});gsap.set(scrim,{opacity:.35});}focus();}
        else menuMotion=gsap.timeline({onComplete:focus})
          .to(panel,{xPercent:0,duration:.8,ease:menuEase},0)
          .to(curve,{scaleX:0,duration:.8,ease:menuEase},0)
          .to(menuLinks,{x:0,duration:.8,ease:menuEase},0)
          .to(scrim,{opacity:.35,duration:.8,ease:menuEase},0);
      };
      on(menuTop,'click',e=>openMenu(e.detail===0));
      on(toggle,'click',e=>menuOpen?closeMenu({instant:e.detail===0}):openMenu(e.detail===0));
      on(scrim,'click',()=>closeMenu());
      on(document,'keydown',e=>{
        if(!menuOpen)return;
        if(e.key==='Escape'){closeMenu({instant:true});return;}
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
        // Animate the repeated text on the compositor, including at rest.
        const crawl=track.animate(
          [{transform:'translateX(0)'},{transform:'translateX(-33.333333%)'}],
          {duration:15500,iterations:Infinity}
        );
        // Leave room to play backwards past the initial repeat.
        crawl.currentTime=15500*1000;
        let visible=true,lastY=scrollY,direction=1;
        const rate={value:1};
        const follow=gsap.quickTo(rate,'value',{duration:.18,ease:'power2.out',
          onUpdate:()=>crawl.updatePlaybackRate(rate.value)});
        on(window,'scroll',()=>{
          const dy=scrollY-lastY;lastY=scrollY;
          if(!visible||root.dataset.theme||!dy||direction===Math.sign(dy))return;
          direction=Math.sign(dy);
          follow(direction);
        },{passive:true});
        const syncCrawl=()=>{
          if(visible&&!root.dataset.theme)crawl.play();else crawl.pause();
        };
        on(scope,'themechange',syncCrawl);
        const observer=new IntersectionObserver(([entry])=>{
          visible=entry.isIntersecting;
          syncCrawl();
        });
        observer.observe(hero);
        cleanup(()=>{observer.disconnect();follow.tween.kill();crawl.cancel();});
      }
      if(canMove()&&ST){
        if(hero){
          ST.create({trigger:hero,start:'top top',end:'30% top',onLeave:()=>root.classList.add('has-scrolled'),onEnterBack:()=>root.classList.remove('has-scrolled')});
          if(!CSS.supports('animation-timeline: view()')){
            const portrait=$('.hero-portrait');
            gsap.to($('.name-drift'),{x:()=>-hero.offsetHeight*.4,ease:'none',scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:true,invalidateOnRefresh:true}});
            if(portrait)gsap.to(portrait,{yPercent:31.58,ease:'none',scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:true}});
            gsap.to($('.hero-arrow'),{rotation:90,ease:'none',scrollTrigger:{trigger:hero,start:'bottom bottom',end:'bottom top',scrub:true}});
          }
        }else ST.create({start:()=>innerHeight*.3,onEnter:()=>root.classList.add('has-scrolled'),onLeaveBack:()=>root.classList.remove('has-scrolled')});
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
      window.PortfolioMotion?.mount({scope,gsap,ST,reduce,fine,on,cleanup,canPreview:()=>!changing&&!(hero&&root.dataset.theme)});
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
  function reveal(scope,{instant=false,first=false}={}){
    entering?.kill();
    root.classList.remove('opening');
    if(!canMove()||instant||!curtain){
      if(gsap&&curtain)gsap.set(curtain,{visibility:'hidden',yPercent:-115});
      return Promise.resolve();
    }
    const home=scope.dataset.barbaNamespace==='home';
    const welcome=first&&home;
    const exit=welcome?2.36:.68;
    const duration=welcome ? .65 : .7;
    const finish=exit+duration;
    entering=gsap.timeline();
    gsap.set(curtain,{y:0,yPercent:0,visibility:'visible'});
    gsap.set(topCurve,{scaleY:0});
    gsap.set(bottomCurve,{scaleY:1});
    label.lang='en';
    label.textContent=welcome?'Hello':scope.dataset.pageTitle;
    if(welcome){
      const greetings=[['Bonjour','fr'],['स्वागत है','hi'],['Ciao','it'],['Olá','pt'],['こんにちは','ja'],['Hallå','sv'],['Guten Tag','de'],['Hallo','nl']];
      greetings.forEach(([text,lang],index)=>{
        entering.call(()=>{label.lang=lang;label.textContent=text;},null,1+index*.15);
      });
    }
    entering.fromTo(label,{opacity:0,y:welcome?0:50},{opacity:1,y:0,duration:.65,ease:'power2.out'},welcome ? .43 : 0)
      .to(label,{opacity:0,duration:welcome ? .32 : .6,ease:'none'},welcome?exit+.08:exit-.05)
      .to(curtain,{yPercent:-100,duration,ease:'power2.inOut'},exit)
      .to(bottomCurve,{scaleY:0,duration:.48,ease:'power2.inOut',onComplete:()=>gsap.set(curtain,{visibility:'hidden'})},finish-.36);

    const lift=(selector,at)=>{
      const nodes=scope.querySelectorAll(selector);
      if(nodes.length)entering.from(nodes,{y:'+=50vh',duration:1.46,ease:'expo.out',clearProps:'transform'},at);
    };
    if(home&&root.dataset.theme){
      lift('.hero-title,.hero-portrait',exit+.11);
    }else if(home){
      lift('.hero-portrait-motion',exit+.08);
      lift('.hero-role,.location',exit+.27);
      lift('.name-marquee',exit+.34);
    }else{
      lift('.page-hero,.contact-heading,.contact-layout,.resume-intro,.resume-grid,.work-browser,.about-intro,.case-primary',exit+.11);
    }
    return waitForCurtain(entering,finish+.12);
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
  const first=root.classList.contains('opening');
  reveal(shell,{first,instant:!first});
  if(first&&canMove()){
    const skip=new AbortController();
    const finishIntro=()=>{
      skip.abort();
      if(!changing)entering?.progress(1);
    };
    for(const event of ['pointerdown','wheel','touchstart','keydown']){
      window.addEventListener(event,finishIntro,{signal:skip.signal,passive:true,capture:true});
    }
    entering.eventCallback('onComplete',()=>skip.abort());
  }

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

  if(window.barba)window.barba.init({timeout:8000,prefetchIgnore:true,preventRunning:true,prevent:({href})=>new URL(href,location.href).pathname.endsWith('/archive.html'),transitions:[{
    name:'continuous-curtain',
    async leave(data){
      transitionURL=requestedURL;requestedURL=null;
      changing=true;wheel?.stop();root.classList.add('is-transitioning');entering?.progress(1);
      if(canMove()&&!keyboardRoute&&curtain){
        gsap.set(curtain,{y:0,yPercent:100,visibility:'visible'});
        gsap.set(label,{opacity:0});
        gsap.set(topCurve,{scaleY:0});
        const cover=gsap.timeline()
          .to(curtain,{yPercent:0,duration:.5,ease:t=>t**3.5},0)
          .to(topCurve,{scaleY:1,duration:.4,ease:'power3.in'},0);
        await waitForCurtain(cover,.5);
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
