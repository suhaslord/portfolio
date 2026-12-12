/* Presentation motion. The layout and all result images remain authored content. */
(() => {
  'use strict';
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

  function spring(value=0,stiffness=360,damping=34){
    let position=value,velocity=0;
    return {
      get value(){return position;},
      get velocity(){return velocity;},
      snap(next){position=next;velocity=0;},
      step(target,seconds){
        const time=clamp(seconds,0,.064),steps=Math.max(1,Math.ceil(time*120)),dt=time/steps;
        for(let i=0;i<steps;i++){
          velocity+=((target-position)*stiffness-velocity*damping)*dt;
          position+=velocity*dt;
        }
        if(Math.abs(target-position)<.005&&Math.abs(velocity)<.025){position=target;velocity=0;}
        return position;
      },
    };
  }

  function mount({scope,gsap,ST,reduce,fine,on,cleanup,canPreview}){
    if(!gsap||!ST||reduce.matches)return;
    const $=selector=>scope.querySelector(selector),$$=selector=>[...scope.querySelectorAll(selector)];
    // Run a spring only while it has somewhere to move.
    const driver=step=>{
      let running=false;
      const tick=(_,delta)=>{
        if(!step(delta)){gsap.ticker.remove(tick);running=false;}
      };
      cleanup(()=>gsap.ticker.remove(tick));
      return ()=>{if(!running){running=true;gsap.ticker.add(tick);}};
    };
    const home=scope.dataset.barbaNamespace==='home';

    const hero=$('.hero'),heroPhoto=$('.hero-portrait-frame');
    if(hero&&heroPhoto&&fine.matches){
      const x=spring(0,170,26),y=spring(0,170,26),rx=spring(0,170,26),ry=spring(0,170,26);
      let pointer={x:0,y:0},visible=true,settled=true;
      gsap.set(heroPhoto,{rotation:-4,transformPerspective:1000});
      const setX=gsap.quickSetter(heroPhoto,'x','px'),setY=gsap.quickSetter(heroPhoto,'y','px');
      const setRX=gsap.quickSetter(heroPhoto,'rotationX','deg'),setRY=gsap.quickSetter(heroPhoto,'rotationY','deg');
      const reset=()=>{pointer={x:0,y:0};settled=false;wakePhoto();};
      on(hero,'pointermove',event=>{
        if(event.pointerType==='touch')return;
        pointer={x:clamp(event.clientX/innerWidth-.5,-.5,.5),y:clamp(event.clientY/innerHeight-.5,-.5,.5)};settled=false;wakePhoto();
      });
      on(hero,'pointerleave',reset);on(document,'keydown',reset);on(window,'blur',reset);
      const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible)reset();else if(!settled)wakePhoto();});observer.observe(hero);
      const wakePhoto=driver(delta=>{
        if(!visible||settled||document.hidden)return false;
        const dt=Math.min(delta,64)/1000;
        setX(x.step(pointer.x*14,dt));setY(y.step(pointer.y*10,dt));
        setRX(rx.step(pointer.y*-5,dt));setRY(ry.step(pointer.x*5,dt));
        settled=[x,y,rx,ry].every(axis=>axis.velocity===0);
        return !settled;
      });
      cleanup(()=>observer.disconnect());
    }

    if(home){
      // Keep entrances independent from hover transforms and off the JS frame loop.
      const entrances=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(!entry.isIntersecting)continue;
          entry.target.classList.add('has-entered');
          entrances.unobserve(entry.target);
        }
      },{rootMargin:'0px 0px -3% 0px'});
      const targets=$$('.reveal,.work-section .work-row');
      targets.forEach(item=>{
        if(item.matches('.reveal'))item.classList.add('is-visible');
        entrances.observe(item);
      });
      cleanup(()=>{
        entrances.disconnect();
        targets.forEach(item=>item.classList.remove('has-entered'));
      });

      const gallery=$('.evidence-gallery');
      $$('.evidence-track').forEach((track,index)=>{
        if(fine.matches)gsap.fromTo(track,{x:index%2?'4vw':'-4vw'},{x:index%2?'-4vw':'4vw',ease:'none',scrollTrigger:{trigger:gallery,start:'top bottom',end:'bottom top',scrub:.28}});
        const sequence=gsap.timeline({scrollTrigger:{trigger:track,start:'top 97%',toggleActions:'play none none none'}});
        track.querySelectorAll('.evidence-tile').forEach((tile,i)=>{
          sequence.from(tile.querySelector('.evidence-image'),{y:28,opacity:.75,duration:.86,ease:'power3.out'},i*.045)
            .from(tile.querySelector('img'),{scale:1.035,duration:.84,ease:'power3.out'},i*.045)
            .from(tile.querySelector('.evidence-caption'),{y:12,opacity:.75,duration:1,ease:'power3.out'},i*.045+.04);
        });
      });

      const achievements=$('.achievement-grid');
      if(achievements){
        const sequence=gsap.timeline({scrollTrigger:{trigger:achievements,start:'top 94%',toggleActions:'play none none none'}});
        $$('.achievement').forEach((item,index)=>{
          const at=index*.06;
          sequence.from(item.querySelector('.achievement-value span'),{y:24,opacity:.7,duration:.8,ease:'power3.out',clearProps:'transform,opacity'},at)
            .from(item.querySelectorAll('h3,p'),{y:12,opacity:.75,duration:1,stagger:.035,ease:'power3.out',clearProps:'transform,opacity'},at+.06);
        });
      }
      $$('.section-heading').forEach(heading=>{
        const original=heading.innerHTML;
        heading.innerHTML=original.split(/<br\s*\/?>/i).map(line=>`<span class="heading-line"><span>${line}</span></span>`).join('');
        cleanup(()=>{heading.innerHTML=original;});
        gsap.from(heading.querySelectorAll('.heading-line>span'),{y:22,opacity:.7,duration:.8,stagger:.06,ease:'power3.out',clearProps:'transform,opacity',scrollTrigger:{trigger:heading,start:'top 95%',toggleActions:'play none none none'}});
      });
    }

    $$('[data-footer-reveal]').forEach(footer=>{
      const lines=footer.querySelectorAll('.contact-title>span');
      if(lines.length)gsap.from(lines,{yPercent:45,stagger:.08,ease:'none',scrollTrigger:{trigger:footer,start:'top 96%',end:'top 36%',scrub:true}});
    });

    const portrait=$('.about-image:has(.profile-photo)');
    if(portrait)gsap.from(portrait,{y:24,opacity:.8,duration:.86,ease:'power3.out',clearProps:'transform,opacity',scrollTrigger:{trigger:portrait,start:'top 96%',toggleActions:'play none none none'}});

    // Controls use the same physical follow as the result preview. One clock services
    // only the hovered control and controls that are still returning to rest.
    if(fine.matches){
      const moving=new Set(),controls=[];
      $$('.magnetic').forEach(element=>{
        let surface=element;
        if(element.closest('.menu-panel nav')){
          surface=document.createElement('span');surface.className='menu-link-text';
          while(element.firstChild)surface.append(element.firstChild);
          element.append(surface);
        }
        const text=surface===element?(element.querySelector('.button-label')||element.querySelector('span:not(.brand-mark)')):null;
        const state={element:surface,trigger:element,text,hovered:false,pointer:{x:0,y:0},x:spring(0,600,44),y:spring(0,600,44),tx:spring(0,460,38),ty:spring(0,460,38)};
        state.setX=gsap.quickSetter(surface,'x','px');state.setY=gsap.quickSetter(surface,'y','px');
        if(text){state.setTX=gsap.quickSetter(text,'x','px');state.setTY=gsap.quickSetter(text,'y','px');}
        const aim=event=>{
          if(event.pointerType==='touch')return;
          state.hovered=true;state.pointer.x=event.clientX;state.pointer.y=event.clientY;moving.add(state);wakeControls();
        };
        on(element,'pointerenter',aim);on(element,'pointermove',aim);
        on(element,'pointerleave',()=>{state.hovered=false;moving.add(state);wakeControls();});
        controls.push(state);
      });
      const reset=()=>{
        moving.forEach(state=>{
          state.hovered=false;
          [state.x,state.y,state.tx,state.ty].forEach(axis=>axis.snap(0));
          state.setX(0);state.setY(0);state.setTX?.(0);state.setTY?.(0);
        });
        moving.clear();
      };
      const wakeControls=driver(delta=>{
        if(!moving.size||document.hidden)return;
        const dt=Math.min(delta,64)/1000;
        moving.forEach(state=>{
          let x=0,y=0;
          if(state.hovered){
            if(!state.trigger.matches(':hover'))state.hovered=false;
            else{
              const rect=state.trigger.getBoundingClientRect(),same=state.element===state.trigger;
              const strength=state.trigger.dataset.magnet?Number(state.trigger.dataset.magnet)*rect.width:state.trigger.classList.contains('circle-button')?100:28;
              x=clamp((state.pointer.x-rect.left+(same?state.x.value:0))/rect.width-.5,-.5,.5)*strength;
              y=clamp((state.pointer.y-rect.top+(same?state.y.value:0))/rect.height-.5,-.5,.5)*strength;
            }
          }
          state.setX(state.x.step(x,dt));state.setY(state.y.step(y,dt));
          state.setTX?.(state.tx.step(x*.5,dt));state.setTY?.(state.ty.step(y*.5,dt));
          if([state.x,state.y,state.tx,state.ty].every(axis=>axis.velocity===0))moving.delete(state);
        });
        return moving.size>0;
      });
      on(document,'keydown',reset);on(window,'blur',reset);
      on(document,'pointerdown',event=>{if(event.pointerType==='touch')reset();});
      cleanup(()=>{
        moving.clear();
        const elements=controls.flatMap(state=>state.text?[state.element,state.text]:[state.element]);
        gsap.set(elements,{clearProps:'transform'});
        controls.forEach(state=>{if(state.element!==state.trigger)state.trigger.replaceChildren(...state.element.childNodes);});
      });
    }

    const preview=$('.work-preview'),rail=$('.preview-rail'),badge=$('.work-preview-action');
    if(!fine.matches||!preview||!rail||!badge)return;
    const panes=[...rail.children];
    panes.forEach(item=>item.hidden=true);
    gsap.set(preview,{xPercent:-50,yPercent:-50,scale:.9,autoAlpha:0,transformPerspective:1000});
    gsap.set(badge,{xPercent:-50,yPercent:-50,scale:.85,autoAlpha:0});
    let active=null,pane=null,rendering=false,disposed=false,halfWidth=180,halfHeight=180;
    const pointer={x:0,y:0};
    const photo={x:spring(),y:spring()},button={x:spring(0,600,44),y:spring(0,600,44)},angle=spring(0,180,25);
    const measure=()=>{halfWidth=preview.offsetWidth/2;halfHeight=preview.offsetHeight/2;};
    measure();const resize=new ResizeObserver(measure);resize.observe(preview);cleanup(()=>resize.disconnect());
    const target=()=>({x:clamp(pointer.x,halfWidth+18,innerWidth-halfWidth-18),y:clamp(pointer.y,halfHeight+18,innerHeight-halfHeight-18)});
    const restore=(row,instant=false)=>{
      const text=row?.querySelectorAll('h3,p');if(!text)return;
      if(instant){gsap.killTweensOf(text,'x');gsap.set(text,{x:0});}
      else gsap.to(text,{x:0,duration:.39,ease:'power3.out',overwrite:'auto'});
    };
    const hide=({instant=false}={})=>{
      if(!active&&(!instant||!rendering))return;
      restore(active,instant);active=null;
      if(instant){rendering=false;gsap.killTweensOf([preview,badge]);gsap.set(preview,{scale:.9,autoAlpha:0,rotation:0});gsap.set(badge,{scale:.85,autoAlpha:0});return;}
      gsap.to(preview,{scale:.94,autoAlpha:0,duration:.28,ease:'power2.out',overwrite:'auto',onComplete:()=>{if(!active)rendering=false;}});
      gsap.to(badge,{scale:.85,autoAlpha:0,duration:.22,ease:'power2.out',overwrite:'auto'});
    };
    const activate=row=>{
      if(!row||row.hidden||row.closest('.work-browser.is-grid')||!scope.contains(row)||!canPreview()){hide();return;}
      if(active===row)return;
      restore(active);active=row;
      const index=Number(row.dataset.previewIndex);
      const reveal=()=>{
        if(disposed||active!==row)return;
        if(!rendering){
          const next=target();photo.x.snap(next.x);photo.y.snap(next.y);button.x.snap(pointer.x);button.y.snap(pointer.y);angle.snap(0);
          gsap.set(preview,{x:next.x,y:next.y,rotation:0,scale:.9});gsap.set(badge,{x:pointer.x,y:pointer.y});
        }
        const nextPane=panes[index];
        if(nextPane!==pane){
          const previous=pane;
          const direction=index>Number(preview.dataset.activePreview)?1:-1;
          pane=nextPane;pane.hidden=false;
          if(previous){
            if(rendering)gsap.to(previous,{yPercent:-100*direction,duration:.38,ease:'power3.out',overwrite:true,onComplete:()=>{previous.hidden=true;}});
            else previous.hidden=true;
          }
          gsap.fromTo(pane,{yPercent:rendering?100*direction:0},{yPercent:0,duration:rendering ? .38 : 0,ease:'power3.out',overwrite:true});
        }
        rendering=true;wakePreview();preview.dataset.activePreview=String(index);
        gsap.to(preview,{scale:1,autoAlpha:1,duration:.4,ease:'expo.out',overwrite:'auto'});
        gsap.to(badge,{scale:1,autoAlpha:1,duration:.4,ease:'power3.out',overwrite:'auto'});
      };
      const image=panes[index].querySelector('img');
      if(image&&!image.hasAttribute('src'))image.src=image.dataset.src;
      if(!image||image.complete&&image.naturalWidth)reveal();
      else image.decode().then(reveal).catch(()=>{if(!disposed&&active===row)hide();});
      gsap.to(row.querySelector('h3'),{x:-25,duration:.39,ease:'power3.out',overwrite:'auto'});
      gsap.to(row.querySelector('p'),{x:25,duration:.39,ease:'power3.out',overwrite:'auto'});
    };
    const point=event=>{
      if(event.pointerType==='touch'){hide({instant:true});return;}
      pointer.x=event.clientX;pointer.y=event.clientY;
      activate(event.target.closest('.work-row[data-preview]'));
      if(rendering)wakePreview();
    };
    on(scope,'pointerover',point);on(scope,'pointermove',point);
    on(scope,'pointerleave',hide);on(document,'keydown',()=>hide({instant:true}));
    on(window,'blur',hide);on(scope,'click',hide);on(window,'work:change',()=>hide({instant:true}));
    const px=gsap.quickSetter(preview,'x','px'),py=gsap.quickSetter(preview,'y','px'),rotation=gsap.quickSetter(preview,'rotation','deg');
    const bx=gsap.quickSetter(badge,'x','px'),by=gsap.quickSetter(badge,'y','px');
    const wakePreview=driver(delta=>{
      if(document.hidden||!rendering)return false;
      const dt=Math.min(delta,64)/1000,next=target();
      px(photo.x.step(next.x,dt));py(photo.y.step(next.y,dt));
      bx(button.x.step(pointer.x,dt));by(button.y.step(pointer.y,dt));
      rotation(angle.step(clamp(photo.x.velocity*.004,-2.8,2.8),dt));
      return [photo.x,photo.y,button.x,button.y,angle].some(axis=>axis.velocity!==0);
    });
    cleanup(()=>{disposed=true;rendering=false;gsap.killTweensOf(panes);});
  }

  window.PortfolioMotion={spring,mount};
})();
