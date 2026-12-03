# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Layout

The git root holds two independent sites. Run npm commands inside the project folder, never at the git root.

- `tunahan-sari-pixel/`: the **new** pixel-art site (Vue 3 + Vite). Active development happens here. See the section at the end of this file.
- `tunahan-sari-website-final/`: the **old** site (Vue CLI). Do not change it as part of work on the new site.

The design and build guide for the new site is `docs/superpowers/specs/2026-11-30-pixel-site-design.md`.

## Old site: commands

```bash
cd tunahan-sari-website-final
npm install
npm run serve   # dev server with hot reload
npm run build   # production build to dist/
npm run lint    # eslint (vue3-essential + eslint:recommended), auto-fixes files
```

There is no test suite and no test runner configured.

## Stack

Vue 3 (Options API, plain JavaScript, no TypeScript) on Vue CLI 5 / webpack. ESLint config lives in `package.json`. `vue-router` is listed as a dependency but is not used anywhere; there is no store either.

## Architecture

This is a single-screen personal portfolio site. The page never scrolls (`body { overflow: hidden }`) and has no routes: "navigation" swaps one section component for another in place.

### Section switching

- `AppHeader.vue` owns the nav (separate mobile burger and desktop markup, switched at the 600px breakpoint) and emits `section-selected` with a section key.
- `App.vue` handles it in `setActiveSection`, stores `activeSection`, and renders the section through `<component :is="currentComponent">` inside a fade transition.
- Section keys are `home`, `projects`, `skills`, `experience`, `contact`. Adding or renaming a section means touching all of these in sync:
  - both nav lists in `AppHeader.vue` (and the `ref="<key>NavItem"` name, which `updateIndicator` looks up to position the sliding underline)
  - the `currentComponent` switch in `App.vue`
  - the `order` array in `setActiveSection` (decides the cube spin direction)
  - `gradientPresets` in `App.vue` (background colours per section)
- `AppHeader` keeps its own copy of `activeSection`; it is not passed down as a prop from `App.vue`.

### Background and animation (`App.vue`)

`App.vue` also owns the full-screen visuals behind the content: a gradient background, a CSS 3D cube, and a 3-second loading screen followed by a 1-second delay before content appears.

- **Cube**: driven by one `requestAnimationFrame` loop (`animateBaseRotation`). Its state lives in non-reactive `this._*` fields assigned in `mounted()`, and transforms are written straight to `$refs.cube` / `$refs.cubeContainer` styles. This is deliberate so the per-frame loop never triggers Vue re-renders; keep per-frame values out of `data()`. Only `cubeSize` is reactive, and it changes only on resize.
- **Spin on navigation**: `startSpin(direction)` adds to `_spinRemaining`, which the loop drains each frame.
- **Gradient**: each section has a three-colour preset. `startGradientCrossfade` interpolates from `baseGradient` to the target over 600ms in its own rAF, writing `currentGradientColors` (reactive, consumed by `gradientStyle`). It is triggered by the `activeSection` watcher. The loading screen starts on a randomly chosen preset and fades to `home`.
- The loop pauses its work while the tab is hidden (`visibilitychange`).

### Section components

`AppHome`, `AppProjects`, `AppSkills`, `AppExperience` and `AppContact` are static content pages with hard-coded copy. Each repeats the same pattern rather than sharing it: a `.rectangle` container (60vh, scrollable) plus a `checkOverflow` method that toggles a `centered` class so content is vertically centred only when it fits. Styles are `scoped` and duplicated per component, so a change to that shared look has to be made in each file.

All site copy is written in lowercase on purpose; match that when editing text.

`HelloWorld.vue` and `src/assets/random-static.png` are unused leftovers.

## New site: `tunahan-sari-pixel/`

```bash
cd tunahan-sari-pixel
npm install
npm run dev       # Vite dev server, http://localhost:5173
npm run build     # production build to dist/
npm run preview   # serve the built dist/
```

No tests or linter. Verify changes by building and looking at the page in a browser (desktop and ~390px wide).

Single screen, no router. The page is a sea seen from the side, in flat pixel-art colours. The home screen is a sunset (three bands of pink, peach and pale yellow sky, the sun half set behind the sea with its reflection on the water, cloud banks on the horizon and small clouds drifting across); the logo fish and the intro text sit in the air, and the sea starts below the text. Each section is one layer deeper. Going down, the fish jumps, splashes into the sea, and the camera follows it; the section text is written straight onto the water. The water gets darker with every layer, from bright blue to navy.

- `src/sections.js` is the single list of layers: order (= depth order), label, `scene` (which scenery), `water`/`ink` (that depth's colours; ink is dark on the bright layers and white on the dark ones), and `cards` (the layer's postcards, each `{ key, component, props }`). Sky and accent colours are CSS variables in `style.css`. Adding a section means adding it there, giving it a scene in `LayerScene.vue`, and updating the `-400%` on `.water` in `App.vue`.
- Two **secret layers** sit at the ends of the page. They are not in the menu (you reach them by going up from the home screen, or on down from contact, with the arrow keys, the wheel or a swipe) and have one postcard each, like contact (`RealmNote.vue`, Tunahan's placeholder line, verbatim): **space** (`SPACE` in `sections.js`: the one layer *above* the home screen, at index -1, so the camera moves up to it) and **hell** (the last entry of `SECTIONS`, under the sea floor). Their scenery is a canvas that fills the layer (`RealmCanvas.vue`, scenes in `src/realmScenes.js`, on `sceneKit.js` with `fill: true`); nothing in it goes behind the postcard (`postcardsOf()`: kerbals bounce off it, flying things and bats go over or under it, bolts stop on it). Space: stars (dom, in `App.vue`), a pair of fighters (fan art of the Star Wars ones; the star destroyer that went with them was removed at Tunahan's request), a slow satellite (built in code: gold-foil body, dish, aerial, two solar wings with a glint sweeping across them), a rocket in the kerbals' own style (built in code: engine bell, white tank with an orange band and the black-and-white roll pattern, red fins, grey pod with a kerbal in the window) with a layered flame and a trail of smoke puffs, and kerbals who fire laser guns at the pointer, never two at the same moment (shots are spaced out); the bolts travel like bullets; one that reaches the logo fish is stopped by a blue shield, one that hits another kerbal knocks it out (a new one is thrown in from the side, fast, slowing to a drift), two kerbals never overlap (they knock into each other and bounce apart, with a star where they met), the rocket flings any kerbal it touches away from the point where it struck, carried along with some of the rocket's speed and tumbling for a moment, and they can shoot the rocket, the satellite and the fighters down, after which a new one comes in from the side. The kerbals are fan art of Kerbal Space Program's astronauts, asked for by name, as small and simple as the demons; it comes down to the sky in three flat steps (`SKY_STEPS`). Hell: a crust of rock overhead, flames, bats in the air, three small demons (they run from the pointer, never overlap, vault over each other and leap right over the dog's house, one at a time: `vaulter`; one that lands on another jumps again), Steve (fan art of Minecraft's player, asked for by name) and a nether portal to the right of the house, standing behind the floor (drawn before the rock, its bottom row of blocks sunk below the edge) (only where there is room, so not on phones): he comes out, wanders his side, stops to look about, goes back in after a while (or at a run when the pointer comes near) and comes out again later; demons vault him or turn back like with each other, and a dog having coffee in its burning house, saying "this is fine" (roof and chimney, no window; Tunahan likes the dog's profile drawing, keep it). The logo fish catches fire only once it has arrived in hell (`burning` in `App.vue`): `FishFire.vue` grows a ball of flame round it, and the fish turns dark. Adding a layer below means another `-100%` on `.water`'s `bottom` (now `-500%`).
- `App.vue` owns the only state, `active` (section key, or `null` on the home screen). `goTo(i)` does all travel: menu clicks, the name (back to home), Esc, arrow keys, mouse wheel and touch swipe. It also runs the jump (`leaping`), the tilt (`swim`) and the splash. Layers that are not on screen are `inert`.
- Colours and transitions:
  - The water is one tall element (`.water`) inside `.world`, made of flat colour blocks with hard edges, so a dive scrolls through it.
  - Where a layer ends in terrain (seamounts under experience, rock spires under skills) the terrain is drawn in the next layer's colour (`--next`) and is the transition itself; the dashes are switched off there.
  - **The water never fades.** Where two depths meet, a band of pixel dashes (`DITHER_TILE`) breaks one colour into the other: at the bottom edge of the upper layer on wide screens, at the top edge of the lower layer on phones (where the menu is at the bottom).
  - Each `.layer` sets its own fixed `--ink` and `--paper` (its water colour). The fixed parts (name, menu, logo fish) use the page-level `--ink`, which fades between dark and white over a dive (Tunahan asked for this one fade).
  - Draw with the CSS variables (`--ink`, `--ink-muted`, `--paper`, `--light`, `--sky`, ...); a hard-coded colour will break on the dark layers.
- The camera move is one CSS transform on `.world`; the fish (`.swimmer`) stays on screen. `SEA_Y`, `HOME_FISH_Y` and `DEEP_FISH_Y` in `App.vue` place the horizon and the fish and also time the splash.
- Text sits on postcards (`.postcard` in `App.vue`: `.layer-content` for the section texts, `.home-card` for the home screen): cream paper and dark ink that never change with the water or the time of day, a border and a hard shadow. On the home screen the logo fish rests on the card above the introduction (the card reserves that space using `--home-fish-w`); the fish has its own ink, `--fish-ink`, which is dark while it is on the card and the layer's ink elsewhere.
- **A layer's postcards stand side by side in a row** (`.cards` > `.cards-row` > `.layer-content` in `App.vue`), all the same height (the tallest, capped by the room there is; a taller card scrolls inside itself, and a wheel or swipe only changes layer once it is at its end). Contact has one card, centred. Projects has one per project, experience one per job and skills one per group, **never stacked**: the row (`.cards--many`) scrolls sideways with scroll-snap and the next card peeks in at the edge of the screen (`--card-peek`; only a sliver on low screens, so it stays out from under the menu). Ways to move: swipe, trackpad or shift + wheel (native scrolling), the arrows in each card's header (`.card-head`, which also shows the layer name and "1 / 2"), the left/right arrow keys, and a click on a card at the side (`is-aside`). A plain vertical wheel still dives. `cardAt` (layer key -> index of the middle card) is kept from the row's scroll position; `showCard()` scrolls to a card.
- A layer can also have a `note` (in `sections.js`): a small postcard (`.layer-note`) under the row that stays in the middle of the screen while the row slides (`position: sticky` inside `.cards-inner`, which is as wide as the row; `--note-room` is the height kept free for it). Experience uses it for the line about the cv, with the linkedin link (`ExperienceNote.vue`). It is a wall for creatures like any card.
- `src/jobs.js` is the list of jobs, newest first; `JobCard.vue` draws one: a framed pixel portrait, beside it the years, role, company and place, and under them a one or two sentence `summary` (drafted by Claude from Tunahan's cv, then reworded by him: keep the accenture one vague). The portraits are in `src/portraits.js`: Tunahan four times (`corporate` in a white shirt for accenture, `casual` for enter, `young` in a cap for universaldot, `student` for the tutoring job), drawn after his profile photo. They are built, not typed: shapes for head and shoulders, stamps for the features, and **the hair as a mass of separate curls** (`curl()`, planted on a loose grid inside `mop()`); his hair is very curly and must read that way. `JobCard` paints each into a small canvas once and shows it as a pixelated image.
- `src/skills.js` is the list of skill groups (from the cv, regrouped and worded by Claude; the spoken-languages line is Tunahan's own); `SkillCard.vue` draws one, with a little scene on its bottom edge (`SkillScene.vue`). The scenes are in `src/skillScenes.js` and run on `src/sceneKit.js` (`createScene`: a canvas in scene pixels, a clock that only runs while the scene can be seen, sprites baked once, a still `pose` for reduced motion): `tv` (ai & llm: figures with televisions for heads that walk about and talk, their bubbles filling token by token), `network` (ml & search: a small neural network classifies a picture), `coder` (tech stack: Tunahan and a colleague typing at two desks, face to face, with a cat asleep on a screen), `talk` (languages: men and women walking along an amsterdam street and stopping to chat; each bubble holds only the flag of the language spoken. The street is `street()`: a terrace of tall canal houses painted once into a layer, with trees, lamp posts, a bench and bikes in front; the houses are taller than the people on purpose, a toy-sized row was rejected). Keep them small and cute, in the same little figures: a big, detailed coding scene was tried and rejected, and so was a densely wired network. `tv` and `talk` are the same `chat()` engine with a different cast; figures never stop on top of each other (`clear()`).
- The contact card's three links have pixel-art logos (maps in `ContactSection.vue`, drawn by `PixelSprite`).
- `src/projects.js` is the list of projects (add an entry to add a postcard; the layer's key is still `projects`, but its label on the site is "initiatives"); `ProjectCard.vue` draws one. A project can have a `scene` component under its text: a transparent canvas (no box), the full width of the card, standing on the card's bottom edge. Plain JS state; a scene runs only while its layer is on screen and its card is in view, and has a still pose for reduced motion. The TennisJack text in `projects.js` is a draft by Claude, to be replaced by Tunahan.
  - `MuseumScene.vue` (ArtVista): visitors walk a gallery, scan a painting with their phone and get an info card.
  - `TennisScene.vue` (TennisJack), with its art in `src/tennisSprites.js`: a hard court seen from the side in the game's own palette, two players (built from parts with a generated ink outline, like the game's, but drawn side-on), a net, an umpire who watches the ball, a hand of cards and its total (in a ball) over each half, and a scoreboard. A point is decided up front by `tryPoint()` (cards, strokes, ball flights) and drawn as a function of time: two cards each, a serve, then every stroke below 17 takes a card; over 21 the shot dies in the net, otherwise once both stand the better hand hits a winner (after a lob and a smash if the ball is on the wrong racket). The board counts 15, 30, 40, game. Sprites are baked into small canvases once and blitted. To look at the sprites enlarged, render `tennisSprites.js` to a sheet (it has no DOM in it, so Node can import it).
- `SideNav.vue`: the name, and the menu. A vertical list at the top right on wide screens; a row along the bottom at 600px and below.
- Scenery is pixel maps in `src/sprites.js` (`X` ink, `o` shade, `_` light, `s` soft shade). Some are typed out (creatures), some generated (cloud, dashes). `PixelSprite.vue` draws single sprites (1 sprite pixel = 1em) and `PixelBand.vue` draws repeating tiles as CSS masks. `LayerScene.vue` arranges them per layer and keeps creatures out of the text column: side margins above 1200px, beside the logo fish below that.
- `src/creatures.js` drives everything that reacts to the pointer, on a canvas inside its layer (`CreatureCanvas.vue`, `kind` prop). Like `particles.js` it is plain JS outside Vue reactivity, and only the layer on screen animates (`active` prop).
  - `ships` (home): the wavelets of the sea, which the pointer blows outwards like wind (they spring back), and boats that sail away from the pointer. Boats are drawn into the water: reflection, wavelets over the hull, bow foam, wake.
  - `school` (projects): a school of three kinds of fish that flees the pointer, plus bubble columns. Fish never overlap each other: a fish only moves into a spot that `isFree()` (clear of other fish and of text), and they are spawned on free spots.
  - `subs` (experience): submarines that follow the pointer and keep well apart, plus a few fish. Each boat is a palette sprite in its own colours (`SUBMARINE_FRAMES`, `SUB_PALETTES`) with a propeller that spins faster the harder the engine works and wash thrown back from it. The headlight is a fan of rays from the lamp on the nose (`drawBeam`, the `BEAM_*` constants): each ray stops at the first boat or fish in its way, so they cast shadows; the whole beam is shortened to stop short of text.
  - `deep` (skills): glowing jellyfish in three colours that drift away from the pointer, cyan plankton that lights up near it, and a dark anglerfish with a yellow lure that swims after it.
  - `floor` (contact): crabs that run from the pointer and never pass through each other, and a diver who walks towards it, jumps for it and hops over crabs. These two are multi-colour sprites built from parts (`CRAB_FRAMES`, `DIVER_WALK` etc. with their palettes in `sprites.js`, drawn by `drawPalette`).
  - **No creature may ever cover text, and it must not look like a wall.** Every postcard of the layer that is on screen (also the one peeking in at the side, and while the row slides), the menu, the name and the logo fish are `state.walls`. Two layers: (1) `steerClear()` makes every creature turn away long before it reaches the text and sweep round it, and anything that waits near the pointer waits well away from the text; headlight beams are shortened (`clearAhead`) so they stop short of it. (2) Underneath, as the hard guarantee, every creature and target goes through `keepOut()` and every frame is clipped to the open water (one clip per wall, so overlapping walls cannot cancel out); these should almost never have to act. Keep both layers when adding creatures.
- The home sea is built in depth in `LayerScene.vue`: flat colour bands from the horizon towards the viewer (`--sea-far`, `--sea-mid`, the layer's water colour, `--sea-near`) that break into each other in dashes; drifting patches of lighter and darker water; wavelets that get bigger, sparser and faster towards the viewer (shapes in `WAVELETS` in `sprites.js`, placed and drawn by the `ships` canvas using `SEA_BANDS` in `creatures.js`); and blinking glints.
- `WaterBackdrop.vue` is the water behind each underwater layer: two darker colour steps per layer (the colours and the 40%/70% positions come from `STEPS`/`STEP_AT` in `App.vue`, which paints the blocks), drifting patches, and drifting specks. (Light rays were tried and removed at Tunahan's request.) It is deliberately faint because text is read on top of it.
- Scenery must fill any screen height. Bands that should reach the bottom edge use `is-filling` (from their `top` down) or `is-tiled` (whole layer) on `PixelBand`; check changes at 2560x1440 as well as on a phone.
- On the home screen the sun's reflection only shows the part of the sun that is not behind a cloud. `measureCover` in `LayerScene.vue` (five times a second while the home screen is active) cuts the sun into 16 vertical slices, tests the real cloud pixel shapes over each (all clouds, including the big banks; `CLOUD_MAPS` must list every cloud element), and writes a stepped CSS mask (`--sun-mask`) that dims the reflection slice by slice. A low cloud drifts across the sun now and then.
- The home screen has three skies: `day`, `sunset`, `night` (`SKIES` in `sections.js`). `App.vue` holds `sky` (a ref; it starts from the visitor's local hour via `skyForHour`, and `cycleSky` steps through them from the label under the name or a click on the sun/moon) and puts `sky--<name>` on `.page`. The sky, sun/moon, cloud and home-sea colours are CSS variables overridden by `.sky--day` / `.sky--night` in `style.css` (sunset is the default). At night every layer's water is darker and its ink white (`underSky` in `sections.js`), so `surface`, `sections`, `steps` and `water` in `App.vue` are computed, not constants. Night also has stars and a crescent moon, and the boats show lights (the canvas reads `--night` from the page; `BOAT_PALETTES` has a day and a night drawing of each boat).
- `src/particles.js` (cursor-following swarm) is switched off with `SHOW_PARTICLES` in `App.vue`. It is plain JS, deliberately outside Vue reactivity.
- Look rules: flat colours, no gradients or fades, no border-radius, no blurred shadows, `steps()` for sprite animation, and everything lowercase. Section copy is verbatim from Tunahan, so don't "fix" its grammar.
