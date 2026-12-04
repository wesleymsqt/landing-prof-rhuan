# Engineering Educator · Prof. Rhuan Nunes

**[View live](https://wesleymsqt.github.io/landing-prof-rhuan/)**

Landing page for **Prof. MSc. Rhuan Nunes**, a PhD student in Teleinformatics Engineering at the Federal University of Ceará (UFC, Sobral, Brazil) who teaches electronics and PCB design online, designs circuit boards under the **RN Projects** name and researches educational technology for engineering courses. The hero is a printed circuit board built in Three.js: it assembles itself layer by layer on load, and as you scroll it opens into an exploded view (FR-4 substrate, copper, solder mask, silkscreen and components) with a label on each layer.

The site copy is in Brazilian Portuguese. Every fact on the page comes from his public profiles: Currículo Lattes, his two Udemy course pages, his Linktree and his Instagram.

| Desktop | Mobile |
| --- | --- |
| ![Hero on desktop](assets/preview-desktop.jpg) | ![Hero on mobile](assets/preview-mobile.jpg) |

![Exploded view of the board while scrolling](assets/preview-exploded.jpg)

## Sections

1. **Interactive 3D hero**: value proposition, "Ver os cursos" and "Projetar minha placa" buttons, and three highlights (4.5 rating on Udemy, 15 publications, UFC Sobral). The hero is pinned while the board opens.
2. **Institutions ticker**: UFC, IFCE, IEEE Access, RBIE, SBAI, IFSC, iRede, CBA, Udemy.
3. **About**: short bio, current roles, awards and an education timeline (PhD, MSc, Mathematics teaching degree, two specializations, Industrial Mechatronics).
4. **Courses**: the two Udemy courses (KiCAD 7.0 + SimulIDE, and Electronics with Arduino), with the instructor's coupon link, a 4-step "simulate → schematic → route → fabricate" path drawn by scroll, and his in-person workshops.
5. **RN Projects**: the PCB design service (schematics, circuit production, 3D models, Gerber files) on a solder-mask blue band.
6. **Research**: counts from Lattes and a filterable list of journal papers, conference papers and technological products.
7. **Contact**: topic picker and a form that writes the message for the visitor and opens his Instagram Direct, plus Instagram, LinkedIn, Lattes and course links.

## Visual identity

- **Palette:** lavender paper `#f4f3fc`, ink `#141533`, solder-mask blue `#1934b4` / `#2448d8`, signal lilac `#7b5ce8` / `#a48bff`, tin `#dfe3ee`, night `#11122e` footer.
- **Typography:** Bricolage Grotesque (headings), IBM Plex Sans (body) and IBM Plex Mono (labels, silkscreen, metadata).
- **Mark:** a chip with "RN" inside, drawn in SVG (`assets/favicon.svg`, inline `#logo-chip`). The RN Projects lockup is set in type, not a copy of the original logo.
- **3D metaphor:** the board as the thing he teaches and builds, opened up like a lesson. The light, blue-and-violet look follows the user's references (education sites with soft purple accents and a royal-blue "Placa de Circuito" post from his Instagram).

## Techniques

- Fully procedural scene (no GLB). Footprints, traces and vias are defined once in `scene.js` and drawn into three canvas textures (copper, solder mask with pad openings, silkscreen), so every layer lines up.
- Traces are routed as 45° fan-outs from a QFP-32 to two pin headers, eight 0805 resistors, four LEDs, a USB connector, a crystal and a regulator, with thicker power traces and a ground ring.
- Signal pulses: ribbons along every trace with a shader that moves bright heads by cumulative length; a click or tap in the hero boosts them and flashes the LEDs.
- Components use shared geometries and `InstancedMesh` (QFP legs, header pins, resistor and capacitor bodies, end caps). Metals get reflections from a `RoomEnvironment` PMREM.
- Intro: the layers fall into place one after another. Scroll: the hero is a sticky stage; ScrollTrigger progress drives the exploded view, the camera tilt and a `setViewOffset` that moves the board from beside the text to the center. HTML labels follow each layer through `Vector3.project`.
- Lenis synced with ScrollTrigger and a single render loop on `gsap.ticker`.

## Performance and accessibility

- `pixelRatio` capped at 2 (1.5 on mobile or on CPUs with 4 cores or fewer); in lite mode no antialiasing, smaller layer textures and fewer curve segments; no shadow maps (a gradient plane fakes the contact shadow).
- Rendering pauses when the hero leaves the viewport or the tab is hidden.
- `prefers-reduced-motion`: no Lenis, no pinning, no intro or scroll animation, and the board renders only when something changes.
- Static chip mark as a fallback when WebGL is unavailable.
- `dispose()` of geometries, materials, textures, environment map and renderer, `ScrollTrigger.kill()` and `lenis.destroy()` on `pagehide`.
- All text is real HTML. The publication filters are buttons with `aria-pressed`; the form and topic picker work with the keyboard.

## Content to fill in

Everything to edit is in [`main.js`](main.js) (`CONFIG`) and [`index.html`](index.html).

| What | Where | Status |
| --- | --- | --- |
| Photo | `assets/fotos/rhuan.jpg` + `CONFIG.photo = true` | Empty. The About card shows the RN chip mark until a portrait (about 900×1125 px) is added. |
| WhatsApp | `CONFIG.whatsapp` | Empty, no public number. Filled in (digits only, e.g. `5588999999999`), the form opens WhatsApp with the message ready instead of Instagram. |
| Instagram, LinkedIn, Lattes, Scholar, Linktree | `CONFIG` | From his Linktree and Lattes. |
| KiCAD coupon | `CONFIG.udemyKicad` | Same link as the Linktree (`couponCode=CUPOM25`, "R$25"). Update when the coupon changes. |
| Course numbers | `index.html`, courses and hero | 4.5 rating, 28 reviews, 79 students, durations and lesson counts as of December 2026. |
| Publications and counts | `index.html`, research | From Lattes (15 bibliographic and 20 technical productions). |
| RN Projects copy | `index.html` | Based on his "Placa de Circuito Eletrônico" post. Confirm wording and add pricing or turnaround only if he wants. |
| Testimonials | — | None on purpose. Add only real reviews, with permission. |

## Run locally

No build step. Serve the folder with any static server and open it:

```bash
npx serve .
# or
python -m http.server 8080
```

Three.js 0.170, GSAP 3.12.5 (ScrollTrigger) and Lenis 1.1.13 load from jsDelivr.

## Credits

Design and development by [wm.](https://wesleymsqt.github.io/my-portfolio/). Content © Rhuan Nunes.
