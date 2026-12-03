# Pixel portfolio site: design and build guide

Date: 2026-11-30
Status: approved by Tunahan on 2026-11-30.

> **Revision 2 (2026-11-30, after Tunahan saw the first build).** The site was built from this document and then changed on Tunahan's direction. Where the rest of this document disagrees with the list below, the list and the code win.
>
> - **No windows.** Sections no longer open in a pop-up. The page is a sea: home is the surface and each section is a deeper layer (projects 40m, experience 200m, skills 1000m, contact 4000m). Clicking a link makes the logo fish swim there while the camera dives. Sections 5.6 and 5.7 are superseded; `SectionWindow.vue` was deleted.
> - **A theme per layer, all connected.** Surface: waves, surfers, a boat. Projects: small fish. Experience: a submarine. Skills: an anglerfish and jellyfish (Claude's pick). Contact: the sea floor with a message in a bottle (Claude's pick). The boat's anchor chain runs through every layer down to the anchor on the sea floor. Colours stay paper and ink.
> - **Links in one row**, not scattered: top right on desktop, along the bottom on mobile. Section 5.4's position table and 5.10's link table are superseded.
> - **Home text** is a short paragraph, not one line (see section 3).
> - **Particles are switched off for now** (`SHOW_PARTICLES` in `App.vue`). Tunahan wants the tracking to be much better before it comes back; section 5.9 describes the first version only.
> - Claude's additions: the water darkens slightly per layer, a depth label sits under the name, the name returns to the surface, and Esc, arrow keys and the mouse wheel also move between layers.
>
> **Revision 3 (same day, Tunahan's second round of feedback).**
>
> - **Colours change with depth.** The base is a warmer cream (`#f1e9d6`). Each layer has its own water colour, darkening to almost black on the sea floor; on the two dark layers the ink flips to cream. This replaces the fixed three-colour rule in 5.3 and the subtle tint of revision 2.
> - **Waves and surfers redrawn**: large breaking waves with a curl and shading, and surfers that ride in front of a wave at its speed. The first versions looked cheap.
> - **Menu on the side**: a vertical list on the right edge with each stop's depth next to it, which replaces the "depth 200m" label. Phones keep a bottom row.
> - **Anchor and chain removed.** Claude also removed the boat, which only existed to hold the chain and collided with the new waves.
>
> **Revision 4 (same day, third round).**
>
> - **Real water.** Tunahan: the screen had no feeling of water, and the waves changed colour the moment a dive started. Now the sky above the waves is cream and everything below the wave line is water: one tall column, pale sea-green at the surface, through teal, to near-black on the floor. The camera scrolls through it, and colours are fixed per layer instead of animating globally. The sea-green hue is Claude's pick; revision 3's cream-to-brown ramp is superseded.
> - **Waves and surfer match.** The waves are larger and filled with the water colour, with a foam highlight; the surfer rides just ahead of the curl.
> - **Depth labels removed** from the menu ("0m", "40m", ...).
>
> **Revision 5 (same day, fourth round).** Tunahan dropped the waves and surfers and sent a reference image: flat pixel art of a light-blue sky, white clouds and a bright blue sea with horizontal pixel streaks.
>
> - **Home screen is sky.** Fish and text are in the air; the sea starts below the text. Going down, the fish jumps and splashes into the sea, then the camera follows.
> - **Palette follows the reference**: light-blue sky, white clouds, bright blue sea, darkening per layer to navy. The warm and the sea-green palettes are both gone (the warm one looked muddy).
> - **No fades anywhere.** Depths are flat blocks; they meet in a band of pixel dashes. The ink of the fixed parts flips instead of fading.
> - The menu moved to the top right so it stays clear of the clouds (Claude's call), and touch swipe was added for phones.
>
> **Revision 6 (same day, fifth round).**
>
> - **Detailed sea surface.** The flat sea with plain dashes became a surface with depth: a bright band at the horizon, varied wavelets (several shapes, some with white foam) that grow towards the viewer, and blinking glints.
> - **Projects layer:** a school of fish that flees from the mouse pointer. Claude added that they steer around the text so it stays readable.
> - **Experience layer:** submarines that follow the pointer.
>
> **Revision 7 (same day, sixth round).**
>
> - **Text never shares space with creatures.** Fish, submarines and everything else are kept out of the text column as a hard rule, not a tendency.
> - **Ink fades again.** The name, menu and logo fish fade between dark and white during a dive (the water still changes in pixels only).
> - **Every layer is interactive now.** Home: boats that sail away from the pointer. Skills: jellyfish, glowing plankton and a swimming anglerfish. Contact: crabs that don't pass through each other, and a diver with an oxygen tank who walks, jumps and breathes bubbles. The pointer's own bubble trail on the sea floor was tried and removed.
> - **The home sea is detailed**: colour bands, patches of lighter and darker water, varied wavelets, and boats that sit in the water with reflection, bow foam and wake.
>
> **Revision 8 (same day, seventh round).** The water below the surface was still flat blocks. Each underwater layer now has two darker steps, drifting patches of lighter and darker water and drifting specks (light rays were added and then removed at Tunahan's request); the sea floor has dunes and textured ground. The home sea now fills tall screens to the bottom edge. The menu and the name were added to the areas creatures may never cover.
>
> **Revision 9.** The light rays under water were removed again. The home sky became sunny: deeper blue overhead in three flat bands, a sun, and the sun's glittering path on the sea.
>
> **Revision 10.** The sunny sky became a sunset at Tunahan's request: the sun is half set behind the sea. The wavelets of the home sea are now drawn one by one, so the pointer blows them away like wind.
>
> **Revision 11.** The sunset was simplified to three warm sky bands (five were too colourful), the white streaks in the sky were removed, the clouds were redrawn as shaded puffs with small ones drifting across, and the sun's reflection became a proper column of light under the sun.
>
> **Revision 12.** The projects layer got three kinds of fish with eyes and columns of bubbles (a kelp forest was tried and removed). The sun's reflection went through three versions (scattered glitter: too messy; plain bars: too plain) and is now two-tone bars that shimmer; wavelets are not drawn inside it, and the sea has fewer wavelets and glints overall.
>
> **Revision 13.** Fish may never overlap each other or leave the screen. The experience layer looked pale (dark ink on mid blue): it is now a deeper blue with white text, coloured submarines with headlights, and seamounts along the bottom.
>
> **Revision 14.** The experience/skills boundary was a mess of translucent hills, dashes and a colour step on top of each other. Now terrain is the transition: seamounts under experience and rock spires under skills are drawn in the colour of the layer below, with no dashes there. The skills layer got colour: glowing jellyfish, cyan plankton, a dark anglerfish with a yellow lure.
>
> **Revision 15.** The home screen has three times of day: day, sunset and night (with stars, a moon, and darker water all the way down). It opens on the one that fits the visitor's clock and can be changed from a label under the name or by clicking the sun or moon. Clouds dim the sun's reflection slice by slice, and the far clouds are drawn in hazier colours so they don't merge with the banks in front.
>
> **Revision 16.** Text is on postcards (cream paper, dark ink, the same on every water and at every time of day). On the home screen the logo fish rests on the postcard and jumps off it to dive. Creatures no longer run up against the text like a wall: they steer round it from a distance. Submarine headlights are long fans of rays that boats and fish cut off; boats cut the sun's reflection. The projects postcard holds a list of projects and, under ArtVista, an animated gallery scene.
>
> **Revision 17 (2026-12-01).** Tunahan: projects must not be stacked under each other in one card, and the first TennisJack animation was bad.
>
> - **One postcard per project, side by side.** The projects layer is a row of postcards that scrolls sideways and snaps; the next card peeks in at the right. Swipe, trackpad, the arrows on the card, the arrow keys, or a click on the peeking card. All layers now use the same row (with one card in it). Claude's call: a plain vertical wheel still dives to the next layer rather than stepping through the cards.
> - **TennisJack scene redrawn from scratch**, on the game's own look (its palette, card glyphs and pips, and its way of building players from parts): a hard court seen from the side, two players with real poses (ready, run, backswing, hit, follow-through, serve, smash, cheer, slump), a net, an umpire on a chair, hands of cards with their totals, a scoreboard. Every stroke takes a card; a bust goes into the net; the better hand hits a winner.
>
> **Revision 18 (2026-12-01).** The projects layer is labelled "initiatives" (its key is still `projects`). Experience is a row of postcards too, one per job, each with a framed pixel portrait: a man in a suit for accenture, an ordinary one for enter, a young one for universaldot, a student for the tutoring job.
>
> **Revision 19 (2026-12-01).** Each job card also gives the place and a sentence or two about the job (drafted from Tunahan's cv). The line about the cv moved to a small postcard of its own under the row of jobs, with the linkedin link; it stays put while the jobs slide. The portraits have curly hair, and the student lost his glasses and striped shirt (together they read as a burglar). Skills is a row of postcards too: ai & llm, ml & search, tech stack, languages, with the content taken from the cv.
>
> **Revision 20 (2026-12-01).** The portraits were redrawn at a higher resolution after Tunahan's profile photo, with properly curly hair (he asked twice); at accenture he wears a plain white shirt. Every skills card got an animated scene: television-headed figures talking (ai & llm), a neural network (ml & search), Tunahan coding at a desk (tech stack), men and women chatting in three languages (languages). The contact links have pixel-art logos and the freelance question is gone.
>
> The current structure is described in the repo-root `CLAUDE.md`.

This document is written for the model that will implement the site. It has two parts:

- **Part 1 (sections 1–4)** says what is being built and why, and which decisions are fixed.
- **Part 2 (sections 5–9)** is the exact specification and the build steps, in order. Each step ends with a check. Do not move to the next step until the check passes.

If something here turns out to be impossible or clearly wrong, stop and ask Tunahan instead of improvising.

---

## 1. Intent

Tunahan is redesigning their personal portfolio from scratch. The inspiration is derschutze.com: very few elements on screen, raw monospace text, and one interactive background. The new site should feel lightly pixel-art, carry a personal **pixel fish logo**, and have a **particle swarm in the background that follows the cursor**.

It is inspired by that site, not a copy of it. Tunahan's words: it does not have to be the same, the idea just comes from there.

The new site is a **second, separate project** in the same git repo. The existing site in `tunahan-sari-website-final/` must stay exactly as it is.

## 2. Goals, non-goals, anti-goals

**Goals**

- A quiet single screen: off-white "paper" background, black ink, monospace text.
- A pixel fish logo in the centre.
- A swarm of small square particles that gathers around the cursor.
- Navigation links scattered loosely around the page instead of a header bar.
- Clicking a link opens that section in a retro "window" on top of the page.
- The same four content sections as the current site.

**Non-goals** (do not build these)

- Any change to `tunahan-sari-website-final/`.
- Backend, CMS, contact form, analytics, deployment setup.
- URL routing (no vue-router; the page is one screen).
- A loading or intro screen.
- Tests or a linter. The project is small and visual; verification is by build and by looking at it in a browser (section 9).
- Dark mode.

**Anti-goals** (the result fails if any of these is true, even if everything works)

- It looks like a copy of derschutze.com.
- It feels busy or game-like: extra pixel decoration, bright colours, sound, many animations.
- The particles make the page lag, or make any text hard to read.
- The home screen scrolls.

## 3. Decisions

### Made by Tunahan

| Topic | Decision |
|---|---|
| Visual direction | "B — Paper": background `#f2f0ea`, ink `#111111`, links scattered around the page, particles behave as a swarm around the cursor. Picked from three mockups. |
| Opening content | "Window": a box with a 2px black border and a hard offset shadow, with a `[x]` close button. Picked from three mockups. |
| Build approach | Vue 3 + Vite in a new folder. Rejected: copying the old Vue CLI setup (unmaintained, slow) and plain HTML/JS (gets messy as windows and sections grow). |
| Home text | A short paragraph under the fish (Tunahan corrected the first build): `based in amsterdam. ai & software engineer, co-founder of artvista. next to code, i paint and design. this site is mine, pixel by pixel.` |

The approved mockups are in `.superpowers/brainstorm/6245-1795995918/content/` (`visual-direction.html`, option B, and `section-open.html`, option 1). Open them if the look is unclear. They are sketches: where this document is more specific, this document wins.

### Made by Claude (part of the design, easy to change later)

- The project folder is `tunahan-sari-pixel/` at the repo root.
- Particles and logo need no 3D library. Particles use Canvas 2D; the fish is an inline SVG.
- Sections are `projects`, `experience`, `skills`, `contact`. The old "home" text is not used and there is no "about" section.
- All copy is lowercase, including the name and words that were mixed-case on the old site ("linkedIn" → "linkedin", "pyTorch" → "pytorch", "AI/ML" is not used).
- "contact & faq" is now just "contact", in the link and inside the texts.
- No job title next to the name; the line under the fish already says it.
- The window has a title bar with the section name. The mockup only had the `[x]`; a title bar makes all four windows consistent.
- On mobile the links are: one at the top right, three along the bottom. (An earlier draft said "four corners", but the name already occupies the top left.)
- The fish is a draft. After the site works, Claude draws alternatives for Tunahan to choose from. That is a later task and not part of this build.

## 4. Starting state of the repo

```
website-tunahan-sari-final/            <- git root
  CLAUDE.md
  docs/superpowers/specs/              <- this document
  tunahan-sari-website-final/          <- OLD site, Vue CLI. Do not touch.
  tunahan-sari-pixel/                  <- NEW site. You create this.
```

Important:

- `tunahan-sari-website-final/package-lock.json` and `tunahan-sari-website-final/src/App.vue` already have uncommitted changes made by Tunahan. Leave them alone. Do not revert, format, stage or commit them.
- Do not commit anything unless Tunahan asks.
- The old site's dev server may be running on port 8080. Vite uses 5173, so they do not clash.
- Environment: Windows 11, Git Bash, Node v24.13.0, npm 11.6.2.

---

## 5. Specification

### 5.1 Tech

- Vue 3 with `<script setup>` single-file components, plain JavaScript (no TypeScript).
- Vite with `@vitejs/plugin-vue`.
- No other runtime dependencies. No CSS framework, no router, no state library, no animation library.
- Fonts from Google Fonts: **VT323** (pixel font, weight 400) and **IBM Plex Mono** (weights 300 and 400).

### 5.2 File layout

```
tunahan-sari-pixel/
  .gitignore
  index.html
  package.json
  vite.config.js
  public/
    favicon.svg
  src/
    main.js
    App.vue                  page shell, owns the "which section is open" state
    style.css                global styles and design tokens
    sections.js              the list of sections (key, label, component)
    fish.js                  the fish pixel map
    particles.js             the particle engine (plain JS, no Vue)
    components/
      ParticleField.vue      the <canvas>; mounts and destroys the engine
      PixelFish.vue          draws the fish as SVG
      ScatterNav.vue         the name and the four scattered links
      SectionWindow.vue      the window frame (title bar, [x], scrolling body)
      sections/
        ProjectsSection.vue
        ExperienceSection.vue
        SkillsSection.vue
        ContactSection.vue
```

### 5.3 Design tokens (`src/style.css`)

```css
:root {
  --paper: #f2f0ea;
  --ink: #111111;
  --ink-muted: rgba(17, 17, 17, 0.62);
  --font-pixel: 'VT323', monospace;
  --font-mono: 'IBM Plex Mono', ui-monospace, monospace;
  --border: 2px solid var(--ink);
  --shadow: 4px 4px 0 var(--ink);
}
```

Global rules:

- `*, *::before, *::after { box-sizing: border-box; }`
- `html, body, #app { height: 100%; margin: 0; }`
- `body`: background `var(--paper)`, colour `var(--ink)`, font `var(--font-mono)`, weight 400, size 15px, `overflow: hidden`, `cursor: crosshair`.
- `::selection`: background `var(--ink)`, colour `var(--paper)`.
- Links and buttons: `cursor: pointer`, colour `var(--ink)`.
- `:focus-visible`: `outline: 2px solid var(--ink); outline-offset: 3px;`
- No `border-radius` anywhere. No blurred shadows. No gradients. No colours other than the three tokens.
- Minimum text size anywhere is 14px.

Stacking order (`z-index`): particle canvas 0, home content (fish and line) 1, navigation 2, window layer 3.

### 5.4 Home screen

The root element in `App.vue` is `position: fixed; inset: 0; overflow: hidden;`. Everything is positioned inside it. The page never scrolls.

**Centre block** (fish and line), centred with `display: grid; place-items: center;` on a full-size layer with `pointer-events: none`:

- The fish, see 5.5.
- 20px below it, the home paragraph (text in section 3): IBM Plex Mono, 15px, line-height 1.6, max-width 38ch, centred, `text-wrap: balance`. In the markup the `&` is written `&amp;`. It is a `<p>`; the page's `<h1>` is the name (see below).

**Name**: the text `tunahan sarı` in VT323, 30px, as an `<h1>` with `margin: 0; font-weight: 400;`. Position: `top: 22px; left: 28px;`. It is not a link.

Check that the dotless `ı` renders in VT323 and does not fall back to another font. If it falls back, add `&subset=latin-ext` handling by loading the font through the standard Google Fonts CSS2 URL (which serves latin-ext automatically); if it still fails, report it to Tunahan.

**The four links** are `<button type="button">` elements styled as text (no border, no background, no padding beyond a 6px hit-area padding), IBM Plex Mono 15px. They are buttons, not `<a>`, because they do not navigate.

Desktop positions (viewport wider than 600px), all `position: absolute`:

| Link | Position |
|---|---|
| projects | `top: 30px; right: 40px;` |
| experience | `left: 44px; bottom: 18%;` |
| skills | `right: 64px; bottom: 30%;` |
| contact | `left: 46%; bottom: 28px;` |

The unevenness is deliberate. Do not align them.

Link states:

- Default: no underline.
- Hover and keyboard focus: underlined (`text-decoration: underline; text-underline-offset: 4px;`).
- Active (its window is open): underlined, and `aria-expanded="true"`.

### 5.5 Fish logo

`src/fish.js` exports the map. `X` is a filled pixel. The fish faces left; the gap at column 3 of row 3 is the eye.

```js
export const FISH = [
  '.....XXXX.......',
  '...XXXXXXXX...XX',
  '..XXXXXXXXXX.XXX',
  '.XX.XXXXXXXXXXX.',
  '.XXXXXXXXXXXXX..',
  '..XXXXXXXXXXXXX.',
  '...XXXXXXXXX.XXX',
  '.....XXXX.....XX',
]
```

`PixelFish.vue`:

- Renders an `<svg viewBox="0 0 16 8" shape-rendering="crispEdges" role="img" aria-label="pixel fish logo">`.
- For every `X` at column `x`, row `y`, renders `<rect :x="x" :y="y" width="1" height="1" />`, filled with `var(--ink)`. Build the list once from `FISH` (a plain constant, not reactive state).
- Size: `width: 160px; height: 80px;` on desktop (10 screen pixels per fish pixel). On mobile `112px × 56px` (7 per pixel). Always keep the 2:1 ratio and an integer scale so the pixels stay square and sharp.
- Idle motion: the fish bobs 2px up and down in two hard steps:

  ```css
  @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
  .fish { animation: bob 1.6s steps(1, end) infinite; }
  ```

  Disable this animation under `prefers-reduced-motion: reduce`.

**Favicon** (`public/favicon.svg`): the same fish on a paper square so it is visible on dark browser tabs. Use exactly this file:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
  <rect width="16" height="16" fill="#f2f0ea"/>
  <g fill="#111111">
    <rect x="5" y="4" width="4" height="1"/>
    <rect x="3" y="5" width="8" height="1"/><rect x="14" y="5" width="2" height="1"/>
    <rect x="2" y="6" width="10" height="1"/><rect x="13" y="6" width="3" height="1"/>
    <rect x="1" y="7" width="2" height="1"/><rect x="4" y="7" width="11" height="1"/>
    <rect x="1" y="8" width="13" height="1"/>
    <rect x="2" y="9" width="13" height="1"/>
    <rect x="3" y="10" width="9" height="1"/><rect x="13" y="10" width="3" height="1"/>
    <rect x="5" y="11" width="4" height="1"/><rect x="14" y="11" width="2" height="1"/>
  </g>
</svg>
```

### 5.6 Sections and state

`src/sections.js` is the single source of truth for the sections:

```js
import ProjectsSection from './components/sections/ProjectsSection.vue'
import ExperienceSection from './components/sections/ExperienceSection.vue'
import SkillsSection from './components/sections/SkillsSection.vue'
import ContactSection from './components/sections/ContactSection.vue'

export const SECTIONS = [
  { key: 'projects', label: 'projects', component: ProjectsSection },
  { key: 'experience', label: 'experience', component: ExperienceSection },
  { key: 'skills', label: 'skills', component: SkillsSection },
  { key: 'contact', label: 'contact', component: ContactSection },
]
```

`App.vue` owns one piece of state: `const active = ref(null)`, which is `null` or a section key. Do not duplicate this state in child components (the old site did, and it is a known weak spot).

- `ScatterNav` receives `active` as a prop and emits `select` with a key.
- `App.vue` handles `select`: if the key equals `active`, set `active` to `null`; otherwise set it to the key.
- `SectionWindow` is rendered only when `active` is not `null`. It receives the section's `label` as its title, shows the section component in its default slot, and emits `close`.

Rules:

- Only one window is open at a time.
- Clicking a different link swaps the window content.
- Clicking the active link closes the window.
- `[x]` closes the window.
- The Esc key closes the window (a `keydown` listener on `window`, added in `App.vue` on mount and removed on unmount).
- Clicking outside the window does **not** close it. The scattered links stay clickable wherever the window does not cover them.

### 5.7 Window

Positioning: a wrapper `position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; z-index: 3;`. The window itself has `pointer-events: auto`. Centring is done by the wrapper, so the window's own `transform` stays free for the animation.

The window:

- `width: min(560px, calc(100vw - 32px));`
- `max-height: min(70vh, 560px);`
- `display: flex; flex-direction: column;`
- `background: var(--paper); border: var(--border); box-shadow: var(--shadow);`
- It is fully opaque, so particles never show through the text.

Title bar (does not scroll):

- `display: flex; justify-content: space-between; align-items: center;`
- `padding: 6px 12px; border-bottom: var(--border);`
- Left: the section label as an `<h2>`, VT323, 24px, weight 400, `margin: 0`.
- Right: a `<button type="button" aria-label="close">` whose visible text is `[x]`, VT323, 22px, no border, no background.

Body:

- `padding: 18px 20px 22px; overflow-y: auto;`
- Text: IBM Plex Mono, 16px, weight 300, `line-height: 1.6`.
- Scrollbar: `scrollbar-width: thin; scrollbar-color: var(--ink) transparent;`

Animation: wrap the window in `<Transition name="win" mode="out-in">` and give the window `:key="active"` so it re-plays when the section is swapped.

```css
@keyframes win-pop {
  from { transform: scale(0.9); opacity: 0; }
  to   { transform: scale(1);   opacity: 1; }
}
.win-enter-active { animation: win-pop 160ms steps(4, end); }
.win-leave-active { animation: win-pop 90ms steps(2, end) reverse; }
```

The `steps()` timing is intentional: the window should pop in a few visible jumps, not fade smoothly. Under `prefers-reduced-motion: reduce`, set both animations to `none`.

Accessibility:

- The window has `role="dialog"`, `aria-labelledby` pointing at its `<h2>`, and `tabindex="-1"`.
- It is **not** modal: no focus trap, no backdrop.
- When a window opens, move focus to the window element (`nextTick`, then `.focus()`); hide the focus outline on the window element itself.
- When the window closes (by `[x]`, Esc, or clicking the active link), return focus to the link button of the section that was open.

### 5.8 Section content

Copy the text below exactly, character for character. Some sentences have rough grammar; that is how Tunahan wrote them, so do not fix them. Everything is lowercase.

Shared content styles (put them in `style.css` so the four section components can share them, instead of duplicating scoped styles as the old site does):

- `.entry`: a block with `margin-bottom: 22px` (none on the last one).
- `.entry-title`: VT323, 22px, weight 400, `margin: 0 0 6px`.
- `.entry-meta`: 14px, colour `var(--ink-muted)`.
- Paragraphs: `margin: 0 0 12px`.
- Links inside content: underlined, `text-underline-offset: 3px`. On hover: background `var(--ink)`, colour `var(--paper)`.
- External links: `target="_blank" rel="noopener noreferrer"`.
- `.link-row`: `display: flex; gap: 18px; flex-wrap: wrap;`.

**projects**

- Entry title: `artvista app`
- Meta: `co-founder, tech lead`
- Paragraph 1: `visiting a museum, exhibition, or gallery? artvista recognizes the artwork in front of you provides you a guide like experience thanks to its ai. currently the app is available on both ios and android.`
- Paragraph 2: `i’m in charge of the back-end, ai systems, and product designs, together with vlad. within artvista, we train and deploy computer vision models and transformers to recognize art pieces. build rag pipelines, and manage the app’s infrastructure.`
- Link row:
  - `website` → `https://artvista.app`
  - `android` → `https://play.google.com/store/apps/details?id=com.artvista&hl=en`
  - `ios` → `https://apps.apple.com/nl/app/artvista-art-companion/id6503986684?l=en-GB`

**experience**

A list (`<ul>` with no bullets). Each row is a CSS grid with two columns, `110px 1fr`, gap 16px: the years on the left in VT323 22px, and on the right the role (16px) with the company under it (`.entry-meta`).

| Years | Role | Company |
|---|---|---|
| `2025-` | `ai & software engineer \| consultant` | `@ accenture` |
| `2023-2025` | `ai & software engineer` | `@ enter` |
| `2022-2023` | `machine learning engineer` | `@ universaldot foundation` |
| `2021-2023` | `tutoring assistant` | `@ tu eindhoven` |

(The first role contains a literal `|` character: `ai & software engineer | consultant`.)

After the list, a note in `.entry-meta` style, on two lines:

```
for more details, check and request my cv through linkedin.
check my linkedin at contact.
```

**skills**

Three entries, each with an `.entry-title` and its lines as paragraphs:

- `tech-stack`
  - `python, pytorch, tensorflow, langchain, openai, fastapi, django`
  - `kotlin, java, postgresql, docker, kubernetes, digitalocean, google cloud`
  - `javascript, typescript, vue, figma`
- `ai-concepts`
  - `ml; neural nets, transformers, ann`
  - `computer vision; yolo, efficientdet, tflite`
  - `llm; rag, langchain, vectordbs (pgvector)`
- `languages`
  - `english - full proficiency, turkish - native, dutch - competing with 3yr-olds`

**contact**

- Entry 1
  - Title: `contacts?`
  - Link row:
    - `email` → `mailto:tunahansari11@gmail.com` (no `target="_blank"` on this one)
    - `linkedin` → `https://www.linkedin.com/in/tunahan-sari`
    - `github` → `https://github.com/TutubanaS`
  - Paragraph: `need my cv? text me on linkedin for the fastest reply.`
- Entry 2
  - Title: `do i freelance for short-term projects?`
  - Paragraph: `yes, shoot me an email or text me on linkedin with the project details, and i'll see how i can contribute :)`

### 5.9 Particles

The engine lives in `src/particles.js` as plain JavaScript and never touches Vue reactivity: a per-frame loop must not trigger Vue re-renders. `ParticleField.vue` only renders the `<canvas>` and calls `createParticleField(canvas)` in `onMounted` and `destroy()` in `onBeforeUnmount`.

Canvas CSS: `position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none;` and `aria-hidden="true"`.

Behaviour:

- 140 particles when the viewport is wider than 600px, 80 otherwise.
- Each is a square, 3px for about 30% of them and 2px for the rest, colour `#111111` at 70% opacity.
- Positions are snapped to a 2px grid when drawing, so the motion looks pixelated.
- Each frame, every particle is pulled towards a target and nudged by random noise; friction keeps it from flying away. The result is a loose cloud that follows the target.
- Target: the pointer, while a mouse is over the page or a finger is touching it. Otherwise the "idle target", a point that slowly circles the screen centre, so the swarm drifts around the fish instead of sitting on top of the fish and the text.
- On load the particles start at random positions across the screen and gather. That gathering is the only "intro" the site has.
- The loop stops while the tab is hidden and restarts when it is visible again.
- The canvas is sized for the device pixel ratio (capped at 2) so the squares are sharp on high-DPI screens.
- Under `prefers-reduced-motion: reduce`: no loop. Draw the particles once as a still ring around the centre, and redraw on resize.

Reference implementation. Start from this; the numbers marked `tune` may be adjusted by eye, everything else should stay.

```js
const INK = '#111111'

export function createParticleField(canvas) {
  const ctx = canvas.getContext('2d')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const pointer = { x: 0, y: 0, active: false }
  let W = 0, H = 0, raf = 0, last = 0
  let particles = []

  const spawn = () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: 0,
    vy: 0,
    size: Math.random() < 0.3 ? 3 : 2,
  })

  const idleRadius = () => Math.min(W, H) * 0.22            // tune

  function idleTarget(now) {
    const r = idleRadius()
    return {
      x: W / 2 + Math.cos(now / 1400) * r,                  // tune
      y: H / 2 + Math.sin(now / 1100) * r * 0.6,            // tune
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = INK
    ctx.globalAlpha = 0.7
    for (const p of particles) {
      ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.size, p.size)
    }
    ctx.globalAlpha = 1
  }

  function drawStill() {
    const r = idleRadius()
    for (const p of particles) {
      const angle = Math.random() * Math.PI * 2
      const dist = r * (0.7 + Math.random() * 0.6)
      p.x = W / 2 + Math.cos(angle) * dist
      p.y = H / 2 + Math.sin(angle) * dist * 0.6
    }
    draw()
  }

  function frame(now) {
    // f = elapsed time in units of one 60fps frame, so speed is the same on 120Hz screens
    const f = Math.min(now - last, 50) / 16.667
    last = now
    const target = pointer.active ? pointer : idleTarget(now)
    const damping = Math.pow(0.94, f)                        // tune
    for (const p of particles) {
      const dx = target.x - p.x
      const dy = target.y - p.y
      const d = Math.hypot(dx, dy) + 0.001
      const pull = 0.15 + (Math.min(d, 600) / 600) * 0.35    // tune: stronger when far away
      p.vx += ((dx / d) * pull + (Math.random() - 0.5) * 0.6) * f   // tune: 0.6 = noise
      p.vy += ((dy / d) * pull + (Math.random() - 0.5) * 0.6) * f
      p.vx *= damping
      p.vy *= damping
      p.x += p.vx * f
      p.y += p.vy * f
    }
    draw()
    raf = requestAnimationFrame(frame)
  }

  function stop() {
    cancelAnimationFrame(raf)
    raf = 0
  }

  function start() {
    stop()
    if (reduce.matches) { drawStill(); return }
    if (document.hidden) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    W = window.innerWidth
    H = window.innerHeight
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const count = W <= 600 ? 80 : 140
    if (particles.length !== count) particles = Array.from({ length: count }, spawn)
    if (reduce.matches) drawStill()
  }

  const onMove = (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true }
  const onRelease = (e) => { if (e.pointerType !== 'mouse') pointer.active = false }
  const onLeave = () => { pointer.active = false }
  const onVisibility = () => (document.hidden ? stop() : start())

  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerdown', onMove)
  window.addEventListener('pointerup', onRelease)
  window.addEventListener('pointercancel', onRelease)
  window.addEventListener('blur', onLeave)
  document.documentElement.addEventListener('mouseleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
  reduce.addEventListener('change', start)

  resize()
  start()

  return {
    destroy() {
      stop()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      window.removeEventListener('pointerup', onRelease)
      window.removeEventListener('pointercancel', onRelease)
      window.removeEventListener('blur', onLeave)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      reduce.removeEventListener('change', start)
    },
  }
}
```

This code has not been run. Treat it as a careful draft: read it, run it, and fix what does not behave as described above.

**Changed during the build** (see `tunahan-sari-pixel/src/particles.js` for the final version):

- **Particle offsets.** As drafted, every particle aimed at the same point, so the swarm collapsed into one tight dot. On mobile that dot sat on the home line. Each particle now aims at its own offset inside a disk around the target:
  - disk radius 90px while idle, 46px around the pointer
  - ×0.7 on mobile
- **Idle orbit.** The orbit is now a single ellipse with radii 30% of the width and 28% of the height. The old two-frequency path crossed the centre and the text.
- **Reduced motion.** The still ring uses the same ellipse.

Readability rule: if the swarm sits on the home line or the links often enough to make them hard to read, lower the particle opacity (not below 0.45) or widen the idle orbit. Do not add a background box behind the text.

### 5.10 Mobile (viewport width ≤ 600px)

One breakpoint: `@media (max-width: 600px)`.

- Name: `top: 16px; left: 16px;`, 26px.
- Fish: 112px × 56px.
- Home line: 14px.
- Links (15px, same button style), repositioned:

  | Link | Position |
  |---|---|
  | contact | `top: 20px; right: 16px;` |
  | projects | `left: 16px; bottom: 22px;` |
  | experience | `left: 50%; transform: translateX(-50%); bottom: 38px;` |
  | skills | `right: 16px; bottom: 16px;` |

  The different `bottom` values keep the scattered feel.
- Window: `width: calc(100vw - 24px); max-height: calc(100dvh - 150px);` so the name, the top link and the bottom links stay visible and tappable around it. Body padding `14px 14px 18px`. Shadow stays `4px 4px 0`.
- Experience rows: the grid's first column becomes `92px`.
- Use `100dvh` (with a `100vh` fallback declared before it) wherever full height is needed, so mobile browser bars do not cause overflow.
- Particles follow the finger while it touches the screen and return to the idle orbit when it lifts (already handled in 5.9).

### 5.11 `index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="tunahan sarı, ai &amp; software engineer based in amsterdam." />
    <meta name="theme-color" content="#f2f0ea" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400&family=VT323&display=swap" rel="stylesheet" />
    <title>tunahan sarı</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

---

## 6. Build steps

Work from the repo root unless a step says otherwise. Do the steps in order.

### Step 1: Create the project

Do not use the interactive `npm create vite` scaffolder (it asks questions and adds demo files). Create the files by hand:

1. Create the folder `tunahan-sari-pixel/`.
2. Create `tunahan-sari-pixel/package.json`:

   ```json
   {
     "name": "tunahan-sari-pixel",
     "private": true,
     "version": "0.1.0",
     "type": "module",
     "scripts": {
       "dev": "vite",
       "build": "vite build",
       "preview": "vite preview"
     }
   }
   ```

3. Inside `tunahan-sari-pixel/`, run `npm install vue` and then `npm install -D vite @vitejs/plugin-vue`. This installs the current versions and writes them into `package.json`.
4. Create `vite.config.js`:

   ```js
   import { defineConfig } from 'vite'
   import vue from '@vitejs/plugin-vue'

   export default defineConfig({
     plugins: [vue()],
   })
   ```

5. Create `tunahan-sari-pixel/.gitignore` with the lines `node_modules`, `dist`, `.DS_Store`, `*.local`.
6. Create `index.html` from 5.11, `src/main.js` (create the app from `App.vue`, import `./style.css`, mount on `#app`), `src/style.css` from 5.3, and an `App.vue` that only renders the root layer with the text `tunahan sarı`.
7. Create a `.gitignore` at the **repo root** containing the single line `.superpowers/`.

**Check:** `npm run dev` starts and prints a local URL. The page shows the paper background and the text, with no errors in the terminal. `npm run build` succeeds.

### Step 2: Fish and home screen

1. Create `src/fish.js` and `components/PixelFish.vue` (5.5).
2. In `App.vue`, add the centre block with the fish and the home line (5.4).
3. Add `public/favicon.svg` (5.5).

**Check:** the fish is in the exact centre, its pixels are sharp squares, it bobs, and the paragraph under it matches section 3 exactly. The browser tab shows the fish icon.

### Step 3: Name and scattered links

1. Create `src/sections.js` (5.6). For now the four section components can each render one placeholder word.
2. Create `components/ScatterNav.vue`: the `<h1>` name and one button per entry in `SECTIONS`, positioned with a class per key (for example `nav-link--projects`), using the desktop positions in 5.4.
3. Wire `active` in `App.vue` (5.6).

**Check:** the name and four links are where the table says. Clicking a link underlines it; clicking it again removes the underline. Only one link is underlined at a time.

### Step 4: Window

1. Create `components/SectionWindow.vue` (5.7) with a `title` prop, a default slot, and a `close` event.
2. Render it in `App.vue` inside the `<Transition>`, with the active section's component in the slot.
3. Add the Esc listener and the focus handling.

**Check:**

- Clicking a link pops the window open in visible steps.
- Clicking another link swaps the content and the title.
- `[x]`, Esc, and clicking the active link all close it.
- After closing, keyboard focus is back on the link that opened it.
- Links not covered by the window are still clickable while it is open.

### Step 5: Section content

1. Add the shared content styles to `style.css` (5.8).
2. Fill the four section components with the exact copy from 5.8.

**Check:** read every window against 5.8, word by word. Every external link opens the right address in a new tab. The email link opens the mail client. In a short browser window, the body scrolls inside the window frame and the title bar stays in place.

### Step 6: Particles

1. Create `src/particles.js` from the reference in 5.9.
2. Create `components/ParticleField.vue` and render it as the first child of the root layer in `App.vue`.

**Check:**

- On load, particles gather from all over the screen into a cloud that circles the fish.
- Moving the mouse pulls the cloud to the cursor; moving the mouse out of the page sends it back to the orbit.
- The squares look like pixels, not blurry dots.
- All text stays readable (see the readability rule in 5.9).
- Opening a window hides the particles behind it.
- Switching to another tab and back does not make the swarm jump or explode.
- The browser's performance panel shows no long frames while moving the mouse.

### Step 7: Mobile

Add the `@media (max-width: 600px)` rules from 5.10.

**Check** at 375 × 667 and 390 × 844 in the browser's device mode:

- Nothing overlaps: name, contact link, fish, line, and the three bottom links are all separate.
- The page does not scroll in any direction.
- Each window fits, leaves the name and all links visible, and scrolls inside when the content is long (projects is the longest).
- Touching and dragging pulls the swarm; lifting the finger releases it.

Also check 601px and 900px wide: the window may cover the side links there, which is acceptable, but nothing may overlap on the home screen.

### Step 8: Reduced motion and keyboard

1. Confirm the reduced-motion rules: particles still (5.9), no fish bob (5.5), no window animation (5.7).
2. Tab through the page.

**Check:**

- With "reduce motion" emulated in the browser dev tools, nothing moves and the particles form a still ring around the fish.
- Tab order is: the four links in `SECTIONS` order, then (when a window is open) the window's `[x]` and the links inside it. Every focused element has a visible outline. Enter and Space open and close windows.

### Step 9: Final verification and docs

1. Run the full checklist in section 9.
2. Add a section to the repo-root `CLAUDE.md` describing the new project: its folder, its commands (`npm run dev`, `npm run build`, `npm run preview`), that `sections.js` is the single list of sections, and that `particles.js` is deliberately outside Vue reactivity. Keep what is already in that file.
3. Report to Tunahan: what was built, what was checked and how, and anything that differs from this document, with the reason.

---

## 7. What the builder decides

- Class names, and exact spacing values this document does not give.
- The particle numbers marked `tune`.
- Whether small pieces of markup live in `App.vue` or in their own component, as long as the file layout in 5.2 is kept.

Everything else in section 5 is fixed. If you want to change something fixed, ask first.

## 8. Things that are easy to get wrong

- **Editing the old site.** Nothing under `tunahan-sari-website-final/` changes.
- **Smooth animations.** Fades and eased transitions break the pixel feel. Use `steps()` or no animation.
- **Reactive particle state.** Do not put positions, the pointer, or frame timing in `ref`/`reactive`.
- **Centring the window with `transform`.** The pop animation would override it. Centre with the grid wrapper.
- **"Fixing" the copy.** The text in 5.8 is verbatim on purpose.
- **Extra decoration.** No icons, emoji, dividers, borders or colours beyond what is specified. When unsure, leave it out.
- **Capital letters.** None, anywhere on the page, including the page title.

## 9. Done when

All of these are true, and each was checked by actually doing it, not assumed:

- [ ] `npm run build` succeeds in `tunahan-sari-pixel/` with no warnings about missing files.
- [ ] `npm run preview` serves the built site and it behaves the same as `npm run dev`.
- [ ] Every check in steps 1–8 passes in a real browser. If you cannot drive a browser yourself, say so, and give Tunahan the list of checks to do by hand; do not report them as passed.
- [ ] The browser console shows no errors or warnings on load, while opening every window, and while resizing.
- [ ] `git status` shows no changes under `tunahan-sari-website-final/` other than the two files that were already modified before this work (`package-lock.json`, `src/App.vue`).
- [ ] Nothing was committed, unless Tunahan asked.
