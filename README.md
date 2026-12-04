# Math Teacher · Prof. Rhuan Nunes

**[View live](https://wesleymsqt.github.io/landing-prof-rhuan/)**

Landing page for **Prof. MSc. Rhuan Nunes**, a math teacher in Sobral (Ceará, Brazil) with a teaching degree in Mathematics, a master's from the Federal University of Ceará (UFC) and an ongoing PhD, whose research is about how engineering students learn Calculus. The page sells three things: **math lessons**, **help writing papers and undergraduate theses (TCC)**, and **proofreading academic work**. His electronics courses and PCB design service (RN Projects) appear as a short secondary section.

The hero is a 3D math surface `z = f(x, y)` drawn like graph paper, with contour lines and an orange point tracing a path over it. While the hero is pinned, scrolling morphs it through four functions (a saddle, a damped wave, a product of sines and a Gaussian bell) and a card names the current equation. Clicking jumps to the next one. Handwritten formulas and wireframe solids orbit around it.

The site copy is in Brazilian Portuguese. Facts come from his public profiles (Currículo Lattes, Udemy, Linktree, Instagram).

| Desktop | Mobile |
| --- | --- |
| ![Hero on desktop](assets/preview-desktop.jpg) | ![Hero on mobile](assets/preview-mobile.jpg) |

![The surface after scrolling to the Gaussian](assets/preview-surface.jpg)

## Sections

1. **Interactive 3D hero**: value proposition, "Quero aulas" and "Ajuda com meu TCC" buttons, three highlights and the live equation card.
2. **Ticker**: degrees, journals and subjects.
3. **How I can help**: math lessons (school to Calculus, olympiad prep), paper/TCC writing guidance, and proofreading, each linking to the contact form with the topic preselected.
4. **Method**: spaced repetition, gamification and active learning, the subject of his master's research on Calculus for engineering.
5. **Papers and theses**: why he is a good reviewer (15 publications, 10 ad hoc reviews, 21 thesis committees, all from Lattes), a 4-step process drawn by scroll, and an academic-integrity note ("guidance, not ghostwriting").
6. **About**: bio and education timeline.
7. **Research**: filterable list of journal papers, conference papers and technological products.
8. **Also electronics**: the two Udemy courses (with the KiCAD coupon link) and RN Projects.
9. **Contact**: topic, level and message, sent through Instagram Direct.

## Visual identity

- **Palette:** graph-paper white `#f7f6fd`, navy `#10154d` / ink `#0f1446`, electric violet `#5b34e6`, orange `#ff7a1a` (`#c4500a` for orange text), from the user's math-tutor references.
- **Typography:** Outfit (headings), DM Sans (body) and Caveat for handwritten formulas, years and step numbers.
- **Details:** graph-paper grid backgrounds, a hand-drawn orange underline, cards with offset solid shadows, orange and violet circles.
- **Mark:** "RN" with an orange superscript ², in SVG (`assets/favicon.svg`, inline `#logo-mark`).

## Techniques

- Fully procedural scene (no GLB). The surface is a `PlaneGeometry` displaced in a vertex shader; the four functions live in GLSL and blend with `mix()`, so morphing costs nothing on the CPU.
- The fragment shader draws the graph-paper grid and contour lines with `fwidth()` (crisp at any distance), colors by height (navy → violet → orange) and fades the edges.
- The orange point follows a Lissajous curve and reads the height from the same functions in JS, with a trail line.
- Formulas are canvas sprites with a small parser for `^{}` and `_{}`; they are redrawn once the Caveat web font loads, and fade out where they would cross the hero text.
- Wireframe solids use `EdgesGeometry` plus a faint fill.
- The hero is a sticky stage: ScrollTrigger progress drives the function index; the equation card updates from `currentIndex()`. Lenis is synced with ScrollTrigger on a single `gsap.ticker` loop.

## Performance and accessibility

- `pixelRatio` capped at 2 (1.5 on mobile or 4-core CPUs); lite mode halves the surface resolution and shows fewer formulas and solids.
- Rendering pauses when the hero leaves the viewport or the tab is hidden.
- `prefers-reduced-motion`: no Lenis, no pinning, no animation; the surface is static and renders only on demand.
- Static formulas as a fallback when WebGL is unavailable.
- `dispose()` of geometries, materials, textures and renderer, `ScrollTrigger.kill()` and `lenis.destroy()` on `pagehide`.
- All text is real HTML; filters and form work with the keyboard; the equation card is an `aria-live` region.

## Content to fill in

Everything to edit is in [`main.js`](main.js) (`CONFIG`) and [`index.html`](index.html).

| What | Where | Status |
| --- | --- | --- |
| Photo | `assets/fotos/rhuan.jpg` + `CONFIG.photo = true` | Empty. The About card shows the RN mark until a portrait (about 900×1125 px) is added. |
| WhatsApp | `CONFIG.whatsapp` | Empty, no public number. Filled in (digits only), the form opens WhatsApp with the message ready instead of Instagram. |
| Lesson levels and format | `index.html`, services | "Ensino fundamental e médio", olympiads and Calculus. Confirm levels, online/in-person and prices with him. |
| Academic services and process | `index.html`, services and papers section | Based on the user's brief. Confirm the scope (norms such as ABNT, turnaround, pricing). |
| Numbers | `index.html` | 15 publications, 10 ad hoc reviews, 21 committees, from Lattes (December 2026). |
| KiCAD coupon | `CONFIG.udemyKicad` | Same link as the Linktree (`couponCode=CUPOM25`). |
| Testimonials | — | None on purpose. Add only real reviews, with permission. |

## Run locally

No build step. Serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server 8080
```

Three.js 0.170, GSAP 3.12.5 (ScrollTrigger) and Lenis 1.1.13 load from jsDelivr.

## Credits

Design and development by [wm.](https://wesleymsqt.github.io/my-portfolio/). Content © Rhuan Nunes.
