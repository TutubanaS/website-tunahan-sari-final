<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PixelSprite from './PixelSprite.vue'
import PixelBand from './PixelBand.vue'
import CreatureCanvas from './CreatureCanvas.vue'
import {
  BOTTLE,
  CLOUD,
  CLOUDLETS,
  DITHER_TILE,
  GLINT_TILES,
  GRAIN_TILE,
  HILL_TILES,
  MOON,
  MOON_HALO,
  SAND_TILE,
  SEA_HAZE_TILE,
  SEA_PATCH_TILE,
  SPIRE_TILES,
  STAR_TILES,
  SEAWEED,
  SUN,
  SUN_PATH,
} from '../sprites.js'

// Decorative scenery for one sea layer. Purely visual: it never takes clicks
// and is hidden from screen readers.
// kind: 'surface' | 'fish' | 'submarine' | 'deep' | 'seabed'
// The creatures that react to the pointer are drawn by CreatureCanvas.
const props = defineProps({
  kind: { type: String, required: true },
  // true while this layer is the one on screen
  active: { type: Boolean, default: false },
  // home screen only: 'day', 'sunset' or 'night'
  sky: { type: String, default: 'sunset' },
})
const emit = defineEmits(['cycle-sky'])

// ---------- clouds dim the sun's reflection (home screen only) ----------
// The reflection on the water only shows the part of the sun that is not
// behind a cloud. A few times a second the sun is cut into vertical slices;
// for each slice we work out how much of the sun's disc in that slice is
// hidden by cloud pixels (the real shapes, not their boxes; every cloud
// counts, also the big banks on the horizon), and the reflection under that
// slice is dimmed by that much. It is written straight to the element as a
// CSS mask, not through Vue state, and in steps, so the reflection dims in
// jumps like everything else here.
const scene = ref(null)
let coverTimer = 0
let lastMask = ''

// which pixel map each cloud element is drawn from
const CLOUD_MAPS = [
  ['.cloud--left', CLOUD, false],
  ['.cloud--right', CLOUD, true], // mirrored
  ['.cloudlet--a', CLOUDLETS[0], false],
  ['.cloudlet--b', CLOUDLETS[1], false],
  ['.cloudlet--c', CLOUDLETS[1], false],
  ['.cloudlet--low', CLOUDLETS[0], false],
]
const SLICES = 16

function measureCover() {
  const root = scene.value
  const sun = root?.querySelector('.sun-disc')?.getBoundingClientRect()
  const path = root?.querySelector('.sun-path')?.getBoundingClientRect()
  if (!sun?.width || !path?.width) return

  const clouds = CLOUD_MAPS.map(([selector, map, mirrored]) => {
    const box = root.querySelector(selector)?.getBoundingClientRect()
    return box?.width ? { box, map, mirrored, px: box.width / map[0].length } : null
  }).filter(Boolean)
  // is there a cloud pixel at this point of the screen?
  const cloudAt = (x, y) =>
    clouds.some(({ box, map, mirrored, px }) => {
      if (x < box.left || x >= box.right || y < box.top || y >= box.bottom) return false
      let col = Math.floor((x - box.left) / px)
      if (mirrored) col = map[0].length - 1 - col
      const ch = map[Math.floor((y - box.top) / px)]?.[col]
      return ch === '_' || ch === 's'
    })

  // the visible sun (or moon): a disc, cut off at the horizon if it is setting
  const r = sun.width / 2
  const cx = sun.left + r
  const cy = sun.top + r
  const horizon = path.top
  const stops = []
  for (let i = 0; i < SLICES; i++) {
    // the middle of this slice of the reflection, brought inside the sun
    // (the reflection is a little wider than the sun)
    const x = Math.max(sun.left + 1, Math.min(sun.right - 1, path.left + ((i + 0.5) / SLICES) * path.width))
    const half = Math.sqrt(Math.max(0, r * r - (x - cx) ** 2))
    const top = cy - half
    const bottom = Math.min(cy + half, horizon)
    let hidden = 0
    const samples = 8
    for (let k = 0; k < samples; k++) if (cloudAt(x, top + ((k + 0.5) / samples) * (bottom - top))) hidden++
    // dim in four steps; a fully hidden slice keeps a faint trace, the sky is still bright
    const alpha = 1 - (Math.round((hidden / samples) * 4) / 4) * 0.88
    const from = ((i / SLICES) * 100).toFixed(2)
    const to = (((i + 1) / SLICES) * 100).toFixed(2)
    stops.push(`rgb(0 0 0 / ${alpha.toFixed(2)}) ${from}% ${to}%`)
  }
  const mask = `linear-gradient(to right, ${stops.join(', ')})`
  if (mask !== lastMask) {
    lastMask = mask
    root.style.setProperty('--sun-mask', mask)
  }
}

function watchCover(on) {
  clearInterval(coverTimer)
  if (on && props.kind === 'surface') {
    measureCover()
    coverTimer = setInterval(measureCover, 200)
  }
}

onMounted(() => watchCover(props.active))
watch(
  () => props.active,
  (on) => watchCover(on),
)
onBeforeUnmount(() => clearInterval(coverTimer))
</script>

<template>
  <div ref="scene" :class="['scene', `scene--${kind}`, `sky--${sky}`]" aria-hidden="true">
    <!-- home: sky with clouds resting on the horizon, and the surface of the
         sea. The sea is built in depth: a bright band at the horizon, then
         wavelets that get bigger, sparser and faster towards the viewer
         (drawn by CreatureCanvas, so they can react to the pointer), with
         sparkles on top. -->
    <template v-if="kind === 'surface'">
      <!-- the sky, in three flat bands that break into each other in dashes.
           Its colours depend on the time of day (see the sky classes in
           style.css); at night there are stars. -->
      <div class="sky-band sky-band--1"></div>
      <div class="sky-band sky-band--2"></div>
      <div class="sky-band sky-band--3"></div>
      <PixelBand :map="DITHER_TILE" class="sky-edge sky-edge--1" />
      <PixelBand :map="DITHER_TILE" class="sky-edge sky-edge--2" />
      <div v-if="sky === 'night'" class="stars">
        <PixelBand :map="STAR_TILES[0]" class="is-tiled twinkle" />
        <PixelBand :map="STAR_TILES[1]" class="is-tiled twinkle twinkle--late" />
      </div>
      <!-- the sun or the moon. At sunset it is going down behind the sea and
           only the half above the horizon shows; by day and at night it is up
           in the sky. A click on it moves on to the next time of day. -->
      <div class="sunset" @click="emit('cycle-sky')">
        <PixelSprite v-if="sky === 'night'" :map="MOON_HALO" class="moon-halo" />
        <PixelSprite :key="sky" :map="sky === 'night' ? MOON : SUN" class="sun-disc" />
      </div>
      <!-- small clouds drifting across, and a big bank resting on the horizon at each edge -->
      <div class="cloudlet cloudlet--a"><PixelSprite :map="CLOUDLETS[0]" /></div>
      <div class="cloudlet cloudlet--b"><PixelSprite :map="CLOUDLETS[1]" /></div>
      <div class="cloudlet cloudlet--c"><PixelSprite :map="CLOUDLETS[1]" /></div>
      <!-- a low one that crosses in front of the sun now and then -->
      <div class="cloudlet cloudlet--low"><PixelSprite :map="CLOUDLETS[0]" /></div>
      <div class="cloud cloud--left"><PixelSprite :map="CLOUD" /></div>
      <div class="cloud cloud--right"><PixelSprite :map="CLOUD" /></div>

      <!-- the water itself: flat bands of colour from the horizon towards the
           viewer, each breaking into the next in dashes, with broad patches
           of lighter and darker water drifting over them -->
      <div class="sea-mid"></div>
      <PixelBand :map="SEA_HAZE_TILE" class="sea-edge sea-edge--mid" />
      <div class="sea-near"></div>
      <PixelBand :map="SEA_HAZE_TILE" class="sea-edge sea-edge--near" />
      <div class="sea-far"></div>
      <PixelBand :map="SEA_HAZE_TILE" class="sea-haze" />
      <PixelBand :map="SEA_PATCH_TILE" class="sea-patches is-filling is-travelling is-wide" />
      <div class="horizon"></div>
      <!-- the sun's reflection: bars of light on the water straight below it.
           Two drawings take turns, so it shimmers. -->
      <div class="sun-path">
        <PixelSprite :map="SUN_PATH[0]" class="shimmer" />
        <PixelSprite :map="SUN_PATH[1]" class="shimmer shimmer--late" />
      </div>
      <!-- the wavelets, which the pointer blows about like wind, and the
           boats, which sail away from it -->
      <CreatureCanvas kind="ships" :active="active" />
      <PixelBand :map="GLINT_TILES[0]" class="glints is-filling" />
      <PixelBand :map="GLINT_TILES[1]" class="glints glints--late is-filling" />
    </template>

    <!-- 40m: a school of fish that flees from the pointer -->
    <CreatureCanvas v-else-if="kind === 'fish'" kind="school" :active="active" />

    <!-- 200m: seamounts along the bottom, in the colour of the layer below,
         so diving past them you sink into that water; and submarines with
         headlights that follow the pointer -->
    <template v-else-if="kind === 'submarine'">
      <PixelBand :map="HILL_TILES[0]" class="terrain terrain--far" />
      <PixelBand :map="HILL_TILES[1]" class="terrain terrain--near" />
      <CreatureCanvas kind="subs" :active="active" />
    </template>

    <!-- 1000m: jellyfish that drift away from the pointer, plankton that
         lights up near it, and an anglerfish that watches it -->
    <template v-else-if="kind === 'deep'">
      <!-- jagged rock along the bottom, in the colour of the sea floor layer below -->
      <PixelBand :map="SPIRE_TILES[0]" class="terrain terrain--far" />
      <PixelBand :map="SPIRE_TILES[1]" class="terrain terrain--near" />
      <CreatureCanvas kind="deep" :active="active" />
    </template>

    <!-- 4000m: the sea floor -->
    <template v-else-if="kind === 'seabed'">
      <!-- the ground: two rows of dunes in the distance, the sand line, and
           solid ground below it -->
      <PixelBand :map="HILL_TILES[0]" class="dunes dunes--far" />
      <PixelBand :map="HILL_TILES[1]" class="dunes dunes--near" />
      <div class="ground"><PixelBand :map="GRAIN_TILE" class="grain is-tiled" /></div>
      <PixelBand :map="SAND_TILE" class="sand" />
      <PixelSprite :map="SEAWEED" class="floor-item sway" style="left: 6%" />
      <PixelSprite :map="SEAWEED" class="floor-item sway sway--late" style="left: calc(6% + 8em)" />
      <PixelSprite :map="BOTTLE" class="floor-item floor-item--bottle" style="left: 22%" />
      <PixelSprite :map="SEAWEED" class="floor-item sway" style="left: 66%" />
      <PixelSprite :map="SEAWEED" class="floor-item sway sway--late" style="left: calc(66% + 7em)" />
      <!-- crabs that run from the pointer, and bubbles that rise from it -->
      <CreatureCanvas kind="floor" :active="active" />
    </template>
  </div>
</template>

<style scoped>
/* 1em = one scenery pixel */
.scene {
  position: absolute;
  inset: 0;
  font-size: var(--px);
  --sun-x: 27%;
  --sun-px: calc(var(--px) * 2);
  pointer-events: none;
}

/* ---------- home ----------
   --sea-y is the horizon: sky above, sea below (see .water in App.vue). */

/* The sky, top to bottom: --sky-1 to 26% of the screen, --sky-2 to 50%,
   then the pale --sky of the page background down to the horizon. */
.sky-band {
  position: absolute;
  left: 0;
  right: 0;
}

.sky-band--1 {
  top: 0;
  height: 26%;
  background: var(--sky-1);
}

.sky-band--2 {
  top: 26%;
  height: 24%;
  background: var(--sky-2);
}

.sky-band--3 {
  top: 50%;
  bottom: calc(100% - var(--sea-y));
  background: var(--sky);
}

/* a few stars, only in the top of the night sky; the two sets take turns */
.stars {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 30%;
  overflow: hidden;
}

.twinkle {
  animation: glint 2.4s steps(1, end) infinite;
}

.twinkle--late {
  animation-delay: -1.2s;
}

.sky-edge--1 {
  top: 26%;
  --band-light: var(--sky-1);
}

.sky-edge--2 {
  top: 50%;
  --band-light: var(--sky-2);
}

/* The setting sun, drawn with big pixels (--sun-px). The box ends at the
   horizon and hides the lower half of the disc. --sun-x is shared with the
   reflection on the water so the two always line up. */
.sunset {
  position: absolute;
  left: var(--sun-x);
  top: 0;
  height: var(--sea-y);
  width: 27em;
  transform: translateX(-50%);
  overflow: hidden;
  font-size: var(--sun-px);
  /* the one clickable thing in the scenery: it changes the time of day */
  pointer-events: auto;
  cursor: pointer;
}

/* by day and at night the whole disc is up in the sky */
.sky--day .sunset,
.sky--night .sunset {
  top: 9%;
  height: 27em;
  overflow: visible;
}

.sky--day .sun-disc,
.sky--night .sun-disc {
  bottom: 0;
}

/* The night is kept simple: two drifting clouds instead of four, no
   sparkles on the water (the boats' lamps and the moon's path are the
   lights), no patches, and a quieter reflection. Fewer and darker wavelets
   are handled in creatures.js and style.css. */
.sky--night .cloudlet--c,
.sky--night .cloudlet--low,
.sky--night .glints,
.sky--night .sea-patches {
  display: none;
}

.sky--night .sun-path {
  opacity: 0.6;
}

/* the moon's glow is 37 pixels across, centred behind the 27-pixel moon */
.moon-halo {
  position: absolute;
  left: -5em;
  top: -5em;
}

.sunset .moon-halo :deep(.light) {
  fill: var(--moon-halo);
}

/* the dark side of the moon: a flat colour just lighter than the sky */
.sunset :deep(.half) {
  fill: var(--moon-dark);
  opacity: 1;
}

/* the disc is 27 pixels across; its centre sits one pixel above the horizon */
.sun-disc {
  position: absolute;
  left: 0;
  bottom: -12.5em;
}

.sunset :deep(.light) {
  fill: var(--sun);
}

.sunset :deep(.soft) {
  fill: var(--sun-core);
}

/* The reflection is 64 pixels wide at half the sun's pixel size, so it is a
   little wider than the sun (54 of those pixels) whatever the screen. It
   starts just under the horizon line and is cut off at the bottom edge. */
.sun-path {
  position: absolute;
  left: var(--sun-x);
  top: calc(var(--sea-y) + var(--px));
  bottom: 0;
  width: 64em;
  transform: translateX(-50%);
  overflow: hidden;
  font-size: calc(var(--sun-px) / 2);
  /* each vertical slice is dimmed by how much of the sun above it is behind
     a cloud (--sun-mask is written by the script above) */
  mask-image: var(--sun-mask, none);
  -webkit-mask-image: var(--sun-mask, none);
}

.sun-path .sprite {
  position: absolute;
  left: 0;
  top: 0;
}

.sun-path :deep(.light) {
  fill: var(--sun-glint);
}

.sun-path :deep(.soft) {
  fill: var(--sun);
}

/* the two drawings of the reflection take turns */
.shimmer {
  animation: glint 1.6s steps(1, end) infinite;
}

.shimmer--late {
  animation-delay: -0.8s;
}

/* Clouds, lit from below by the sunset. The big banks rest on the horizon
   and hang partly off the edges of the screen. */
.cloud,
.cloudlet {
  position: absolute;
}

.cloud :deep(.light) {
  fill: var(--cloud);
}

.cloud :deep(.soft) {
  fill: var(--cloud-shade);
}

/* The drifting ones are far away: they are drawn behind the banks, and in
   hazier colours, so the two never merge into one shape. */
.cloudlet :deep(.light) {
  fill: var(--cloud-far);
}

.cloudlet :deep(.soft) {
  fill: var(--cloud-far-shade);
}

.cloud {
  bottom: calc(100% - var(--sea-y));
  left: -10em;
}

.cloud--right {
  left: auto;
  right: -10em;
  transform: scaleX(-1);
}

/* the small ones cross the sky very slowly, a pixel at a time */
.cloudlet {
  left: 0;
  animation: drift-across 420s steps(600, end) infinite;
}

.cloudlet--a {
  top: 9%;
  animation-delay: -150s;
}

.cloudlet--b {
  top: 19%;
  animation-duration: 560s;
  animation-delay: -420s;
}

.cloudlet--c {
  top: 33%;
  animation-duration: 640s;
  animation-delay: -110s;
}

/* low over the horizon, at the height of the sun: it starts a little to the
   left of the sun, so it covers it soon after the page opens */
.cloudlet--low {
  top: calc(var(--sea-y) - var(--sun-px) * 12);
  animation-duration: 300s;
  animation-delay: -30s;
}

@keyframes drift-across {
  from {
    transform: translateX(-50em);
  }
  to {
    transform: translateX(100vw);
  }
}

/* the bright line where the sea meets the sky */
.horizon {
  position: absolute;
  left: 0;
  right: 0;
  top: var(--sea-y);
  height: 1em;
  background: var(--sea-light);
}

/* far water is brighter: a flat band under the horizon whose lower edge
   breaks up into dashes */
.sea-far {
  position: absolute;
  left: 0;
  right: 0;
  top: var(--sea-y);
  height: 4em;
  background: var(--sea-far);
}

.sea-haze {
  top: calc(var(--sea-y) + 4em);
  --band-light: var(--sea-far);
}

/* the middle band, under the far one */
.sea-mid {
  position: absolute;
  left: 0;
  right: 0;
  top: var(--sea-y);
  height: 20em;
  background: var(--sea-mid);
}

.sea-edge--mid {
  top: calc(var(--sea-y) + 20em);
  --band-light: var(--sea-mid);
}

/* the near band: deeper water along the bottom of the screen. Its top edge
   is the same dashes, flipped so they thin out upwards. */
.sea-near {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(var(--sea-y) + 44em);
  bottom: 0;
  background: var(--sea-near);
}

.sea-edge--near {
  top: calc(var(--sea-y) + 40em);
  transform: scaleY(-1);
  --band-light: var(--sea-near);
}

/* faint patches of lighter and darker water, drifting very slowly */
.sea-patches {
  top: calc(var(--sea-y) + 5em);
  --band-period: 260s;
  --band-light: rgb(255 255 255 / 0.1);
  --band-shade: rgb(5 60 150);
  --band-shade-opacity: 0.1;
}

/* sparkles: two sets of white pixels that take turns */
.glints {
  top: calc(var(--sea-y) + 3em);
  animation: glint 1.8s steps(1, end) infinite;
}

.glints--late {
  animation-delay: -0.9s;
}

@keyframes glint {
  0% {
    opacity: 1;
  }
  50%,
  100% {
    opacity: 0;
  }
}

.bob {
  animation: bob 1.6s steps(1, end) infinite;
}

.bob--late {
  animation-delay: -0.8s;
}

@keyframes bob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-1em);
  }
}

/* ---------- terrain at the bottom of a layer ----------
   Seamounts (experience) and rock spires (skills). Drawn with big pixels so
   they read as large and far away. The near row is exactly the colour of the
   layer below (--next, set by App.vue), so it joins that layer without a
   seam and the terrain itself is the transition; the far row is half-way
   between the two waters. */

.terrain {
  bottom: 0;
  font-size: calc(var(--px) * 3);
}

.terrain--far {
  --band-light: color-mix(in srgb, var(--next) 50%, var(--paper));
}

.terrain--near {
  --band-light: var(--next);
}

/* ---------- sea floor ---------- */

.sand {
  bottom: calc(var(--floor) - 4em);
}

/* dunes behind the sand line: paler the further away they are */
.dunes {
  bottom: var(--floor);
  --band-light: rgb(255 255 255 / 0.05);
}

.dunes--near {
  --band-light: rgb(255 255 255 / 0.07);
}

/* everything below the sand line is ground, not water */
.ground {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: var(--floor);
  background: rgb(255 255 255 / 0.1);
}

/* grains and pebbles, so the ground is not one flat colour */
.grain {
  --band-light: rgb(255 255 255 / 0.14);
  --band-shade: rgb(0 8 30);
  --band-shade-opacity: 0.3;
}

.floor-item {
  position: absolute;
  bottom: calc(var(--floor) - 1.5em);
}

.floor-item--bottle {
  bottom: calc(var(--floor) - 1em);
}

.sway {
  transform-origin: 50% 100%;
  animation: sway 2.8s steps(1, end) infinite;
}

.sway--late {
  animation-delay: -1.4s;
}

@keyframes sway {
  0%,
  100% {
    transform: skewX(0deg);
  }
  50% {
    transform: skewX(-8deg);
  }
}

/* small screens: a smaller sun, and the cloud banks pushed further off the
   edges so they stay clear of the home text */
@media (max-width: 900px) {
  .scene {
    --sun-px: 4px;
    --sun-x: 37%; /* clear of the cloud bank, which takes more of a narrow screen */
  }

  .cloud {
    left: -52em;
  }

  .cloud--right {
    left: auto;
    right: -52em;
  }
}

/* phones: the menu sits along the bottom of the sea, so the sun's path stops
   above it (the wavelets do too, see creatures.js) */
@media (max-width: 600px) {
  .sun-path {
    bottom: 56px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cloudlet,
  .shimmer,
  .twinkle {
    animation: none;
  }

  .twinkle--late {
    display: none;
  }

  .shimmer--late {
    display: none;
  }

  .cloudlet--a {
    left: 12%;
  }

  .cloudlet--b {
    left: 66%;
  }

  .cloudlet--c {
    left: 80%;
  }

  .cloudlet--low {
    left: 58%;
  }

  .glints {
    animation: none;
  }

  .glints--late {
    display: none;
  }

  .bob,
  .patrol,
  .drift,
  .sway {
    animation: none;
  }
}
</style>
