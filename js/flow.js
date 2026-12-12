/* Interior-page content motion; the homepage keeps its original reference layout. */
'use strict';
window.mountPortfolioFlow = ({scope, gsap, ST, reduce, on, cleanup}) => {
  if (!gsap || !ST || scope.dataset.barbaNamespace === 'home') return;
  const $ = selector => scope.querySelector(selector);
  const $$ = selector => [...scope.querySelectorAll(selector)];
  const moving = !reduce.matches;

  if (moving) {
    // One observer per page. Offscreen sections have no active timeline.
    const running = new Set();
    function lift(elements, distance, duration, stagger = 0, delay = 0, fade = true) {
      elements.forEach((element, index) => {
        const start = {transform:`translateY(${distance})`};
        if (fade) start.opacity = 0;
        const animation = element.animate([start, {transform:'translateY(0)', opacity:1}], {
          duration, delay:delay + index * stagger, easing:'cubic-bezier(.22,1,.36,1)', fill:'backwards',
        });
        running.add(animation);
        animation.onfinish = () => running.delete(animation);
      });
    }
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (target.matches('[data-flow-heading]')) {
          lift(target.querySelectorAll('.flow-line>span'), '105%', 850, 55, 0, false);
        } else if (target.matches('.achievement')) {
          lift(target.querySelectorAll('.achievement-value>span'), '105%', 800, 0, 0, false);
          lift(target.querySelectorAll('h3,p'), '16px', 650, 35, 100);
        } else if (target.matches('.experience-row,[data-flow-group]')) {
          lift([...target.children], '24px', 700, 35);
        } else if (target.matches('.case-image')) {
          lift([target], '32px', 800, 0, 0, false);
        } else {
          lift([target], '26px', 700);
        }
      }
    }, {rootMargin:'0px 0px 12px'});
    $$('[data-flow-heading],.recognition-note,.discipline-grid article,.about-copy,.education-section>*,.section-heading,.case-lead,[data-flow-item],.achievement,.experience-row,[data-flow-group],.case-image').forEach(item => {
      if (item.matches('[data-flow-item]') && item.closest('.recognition-note')) return;
      observer.observe(item);
    });
    cleanup(() => {
      observer.disconnect();
      running.forEach(animation => animation.cancel());
      running.clear();
    });
    const gallery = $('.evidence-gallery');
    if (gallery) {
      const galleryMedia = gsap.matchMedia();
      galleryMedia.add('(min-width: 768px)', () => {
        $$('.evidence-track').forEach((track, index) => {
          gsap.fromTo(track, {x:index % 2 ? '2vw' : '-2vw'}, {
            x:index % 2 ? '-2vw' : '2vw', ease:'none',
            scrollTrigger:{trigger:gallery, start:'top bottom', end:'bottom top', scrub:true},
          });
        });
      });
      cleanup(() => galleryMedia.revert());
      $$('.evidence-tile').forEach(tile => {
        gsap.from(tile, {
          y:32, opacity:0, duration:.8, ease:'power3.out', clearProps:'transform,opacity',
          scrollTrigger:{trigger:tile, start:'top 98%', toggleActions:'play none none none'},
        });
      });
    }
  }

};
