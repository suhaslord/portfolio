# Suhas Beemineni

[Portfolio](https://suhas.select/)

Selected research and engineering work at UC Santa Cruz, San Diego State, Cal Poly Pomona, Seagulls, and Elodin.

The site is static HTML, CSS and JavaScript, with Barba page transitions, GSAP motion and optional Lenis wheel smoothing. Home, Work, About, Contact and the résumé have separate routes. Case pages cover research, engineering, teaching, and open-source contributions. The old archive route forwards to Work. Edit `content/projects.json`, `content/resume.json`, `templates/home.html`, `scripts/site_parts.py`, `css/site.css`, `css/flow.css`, `js/site.js`, `js/flow.js` and `js/pages.js`, then run:

```sh
python scripts/build.py
python scripts/check.py
node --check js/site.js
node --check js/pages.js
node --check js/flow.js
```

Commit source and generated HTML together. Vercel publishes `main` at suhas.select. GitHub Pages mirrors the generated site at the existing `/portfolio/` path. Project images are actual saved outputs; notes on provenance and the reference design are in `DESIGN.md`.

The contact form validates fields and opens an email draft. It does not use a remote form service or claim to send mail from GitHub Pages. Mobile uses native touch scrolling, stacked project images and no pointer-follow effects. `REFERENCE_AUDIT.md` records the inspected reference pages and controls.

Home keeps the reference-inspired large project rows with cursor-following result previews, opposing horizontal evidence galleries, animated recognition figures and the curved contact ending. Mobile puts real images directly above each project. Lenis eases large desktop wheel steps and stops requesting frames when each movement settles. Small deltas start natively. Touch and keyboard scrolling stay native. The portrait follows the browser scroll timeline where supported. The name animation reverses on direction changes and pauses offscreen. Pointer springs run on demand until they settle, and scroll and magnetic button motion target separate elements. `js/flow.js` owns interior-page content reveals and their route cleanup.

On direct visits the curved curtain opens with a multilingual greeting on Home or the page title elsewhere. Pointer, wheel, touch or keyboard input skips the opening. Deep links and reduced-motion visits bypass it. The same curtain bridges routes, and the slide-out menu can reverse mid-animation. Preview images load on pointer movement. Internal links prefetch after a brief hover or on press, so scrolling the list past the cursor does not load every project.

`js/motion.js` adds the presentation layer: gentle one-time project entrances, a result preview with separate follow speeds for the image and View badge, gallery image/caption sequences, staggered recognition and layered footer lines. Project titles stay unmasked, dividers stay complete, and reverse scrolling does not rewind entrances. Liquid controls use mirrored, accessibility-hidden labels for an interruptible vertical roll. The home hero layers the name marquee over a transparent portrait and shifts with scroll position. The marquee clock stops offscreen, and the router bounds its wait for the curtain if frames stall. `scripts/check_motion.js` checks spring settling and retargeting at several simulated frame rates. Run `npm run check` for the complete check set.

Magnetic controls also use the shared spring model. A single tick advances only the hovered control and controls returning to rest. Text has its own lighter follow, quick re-entry keeps velocity, and keyboard or touch input clears the offsets immediately.

The header key cycles through Classic, Pixel, Press, Signal, Notebook and Studio. Shift-click steps back. With the key focused you can also use the left and right arrow keys. The design is saved locally and applied before first paint. Switching preserves the open page, Work filter and contact draft. Each design remembers its Work view for the session. Theme order lives in `scripts/site_parts.py`, startup in `scripts/build.py`, interaction in `js/site.js` and `js/pages.js`, and layouts in `css/layout.css`. See [artwork](assets/layout/README.md) and [typefaces](assets/fonts/README.md).

The supplied portrait is used on About and in the footer/contact avatars. The original PNG stays unchanged. The live site uses its smaller WebP export and CSS trims its surrounding border. The Work index and homepage use compressed previews where available, while case pages link to the full images. The photo has intrinsic dimensions and fixed presentation frames to avoid layout shifts.
