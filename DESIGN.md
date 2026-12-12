# Portfolio design

Reference: https://dennissnellenberg.com/, inspected October 26, 2026.

The reference supplied the composition: a gray full-height hero, oversized scrolling name, simple corner navigation, a left-edge location badge, large separated work rows with hover previews, circular links and a charcoal contact section. Suhas's words, work and images replace the reference content.

Live DOM evidence: hero background `rgb(153,157,158)`, body ink `rgb(28,29,32)`, regular-weight sans typography, large name at about 15vw. The reference's portrait placement, white lettering, minimal navigation and proportions were inspected.

Implementation: static HTML/CSS/JavaScript; self-hosted DM Sans variable typography, neutral backgrounds, blue circular interaction accent. DM Sans comes from the official Google Fonts repository under the bundled SIL Open Font License. All project images are saved results, the actual MARVIN lab photo, or the Seagulls team mark. No reference photographs, proprietary fonts, code or copy are reused.

A transparent, AI-edited version of Suhas's portrait sits behind the moving name. About and the footer and contact avatars use the original photograph. Reduced motion removes continuous animation and pointer effects. Mobile shows project images directly in the stacked list.

Homepage scope: UCSC AIEA, SDSU lunar navigation, CPP AVL, Seagulls and Voyager. Smaller experiments are removed from the showcase; the résumé includes the broader verified history. Old experiment URLs return to selected work.

Runtime layers: header and preview 3, menu backdrop 4, menu 5, navigation button 6, page curtain 8. The preview cannot intercept pointer events. No WebGL requirement. A pre-paint script enables the curtain with a timeout if the motion scripts fail. The page stays accessible without JavaScript.

Design read: a portfolio for research mentors and engineering teams, using a kinetic sans-serif composition. The gray hero, white header text, typography, dark footer and location badge follow the explicitly requested reference.

## Motion refinement

A second live inspection measured the reference's name at 15vw, work names at 5.25vw, 8vw work-list margins, 16vw introduction/footer margins, and a 37.5vw navigation panel. The refined site uses those proportions. The licensed Neue Montreal font is not redistributed; DM Sans supplies a consistent open-source alternative across platforms.

GSAP and ScrollTrigger coordinate the menu, route transitions and footer curve. Lenis runs on demand for large desktop wheel steps. The View badge follows the pointer about twice as fast as the preview image. Adjacent projects slide vertically through the frame. The Cal Poly photo is the actual MARVIN lab image, credited on its project page.

The homepage cycles through nine greetings on a direct visit. The curved reveal starts at 2.36 seconds. Returning from another page or opening a section link skips the greetings. Clicking, scrolling or pressing a key finishes the intro immediately. The outgoing curtain rises in 500ms. On the next page the destination label appears before the curtain lifts. The menu slides in and out over 800ms.

The globe is an SVG wireframe with three rolling meridians, clipped latitude lines, a true equator, and a gentle 5.4-second tilt. Meridians roll in staggered 2.7-second cycles. Non-scaling strokes keep the fine line weight steady. The badge has an actual transparent circular cutout, with its 2.5:1 proportions and globe placement calibrated to the reference. Its animation pauses outside the viewport. Hero role text uses two lines, with a drawn arrow and an em dash in the name marquee.

The name marquee eases into direction changes, buttons have a restrained elastic release, and scroll-linked sections use short scrub values so they stay close to the scroll position. Native touch scrolling is retained.

Reduced motion uses native scrolling, static content and an instant menu. No content depends on a successful intro animation. The résumé is populated from content/resume.json and includes research, work, open source, leadership, volunteering, education, skills, recognition and athletics. It is intentionally more complete than the homepage.

## Complete page flow

The reference audit is recorded in `REFERENCE_AUDIT.md`. Home now leads to a dedicated Work page with category filters and a compact four-column list, an alternate two-column image grid, and a twelve-entry archive. About and Contact are distinct compositions. The full résumé remains directly accessible. Case pages use wide real-result media, three metadata columns, and an image-led Next case ending.

Page covers include the destination title and curved leading/trailing edges. A small pre-paint bootstrap preserves the cover during document navigation, avoiding a flash of the incoming content. Pointer or keyboard input can complete the entry immediately. Project previews wait for pointer intent and decoded media, then scale into view over 400ms as tracking stays responsive and adjacent images glide through the rail.

The shared ending has a white rounded cover, opposing footer parallax, a small portrait beside its title, a magnetic contact circle, rising button fills, and Version/California local time/Links groups. No phone number or social account is invented. The Contact page's form creates an email draft rather than pretending to have a mail backend.

Mobile uses direct image cards, native touch scrolling, 48px filter targets, stacked case metadata, a single-column About/Contact layout, 18px form inputs and a scrollable full-height menu. Pointer effects and desktop preview downloads are omitted. The résumé, actual result images and their qualifications are retained.

## Homepage quality finish

The hero portrait links to About. The Selected work shortcut appears on keyboard focus. Scroll timelines move the portrait down by 30% of the scroll distance and shift the marquee left by another 40% on desktop. The marquee changes direction with scroll input and pauses offscreen.

Each project has a sequence number and a full-width link. Mobile keeps the directional arrow and places the project image over the title. The phone header starts with a Menu label and switches to the floating navigation button on scroll.
