<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watchEffect } from 'vue'
import { SECTIONS, SKIES, SPACE, SURFACE, skyForHour, underSky } from './sections.js'
import { DITHER_TILE } from './sprites.js'
import PixelBand from './components/PixelBand.vue'
import ParticleField from './components/ParticleField.vue'
import PixelFish from './components/PixelFish.vue'
import SideNav from './components/SideNav.vue'
import LayerScene from './components/LayerScene.vue'
import WaterBackdrop from './components/WaterBackdrop.vue'
import RealmCanvas from './components/RealmCanvas.vue'
import FishFire from './components/FishFire.vue'

// The cursor-following particle swarm is switched off for now (Tunahan's call).
// Set to true to bring it back; the engine is still in particles.js.
const SHOW_PARTICLES = false

// The page is a sea seen from the side. Layer 0 is the home screen: the fish
// and the text are in the air, and the sea starts below the text. Each section
// is one layer deeper. The only page state is which section we are at
// (null = home).
const active = ref(null)
// The home screen is 0 and the sections count down from it, 1, 2, 3...;
// space is the one layer above home, at -1.
const index = computed(() => (active.value === SPACE.key ? -1 : SECTIONS.findIndex((s) => s.key === active.value) + 1))

// The sky over the home screen: day, sunset or night. It starts as whatever
// fits the visitor's clock and can be stepped through. At night the water of
// every layer is darker too, so the colours below all depend on it.
const sky = ref(skyForHour(new Date().getHours()))
const cycleSky = () => (sky.value = SKIES[(SKIES.indexOf(sky.value) + 1) % SKIES.length])
const surface = computed(() => underSky(SURFACE, sky.value))
const sections = computed(() => SECTIONS.map((s) => underSky(s, sky.value)))

// the layer we are on; its ink colours the fixed parts of the page (name, menu)
const here = computed(() => (index.value === -1 ? SPACE : sections.value[index.value - 1] ?? surface.value))
// The logo fish is drawn in that ink too, except on the home screen, where
// it rests on the cream postcard and is always dark (also at night, when
// the rest of the page is in white), and in hell, where it is inside a ball
// of fire.
const CARD_INK = '#071a30'

// Where the sea starts on the home screen, and where the fish rests there and
// in the deeper layers, as fractions of the screen height. They position
// things (as CSS variables) and also time the splash.
const SEA_Y = 0.72
const HOME_FISH_Y = 0.42
const DEEP_FISH_Y = 0.2

// Small screens (a phone, upright or on its side) have no room for the fish
// to float between the name and the postcards. There, once it has dived, it
// rests at the top beside the name, like a logo, COMPACT_FISH_Y pixels down,
// and the postcards start right under that line. `nameRight` is where the
// name ends, so the fish can stand next to it. (The same query is in the
// stylesheet below, and in SideNav.vue.)
const COMPACT = '(max-width: 600px), (max-height: 500px)'
const COMPACT_FISH_Y = 31
const compact = ref(false)
const nameRight = ref(141)
let compactQuery = null

function measurePage() {
  compact.value = compactQuery.matches
  const box = document.querySelector('.name-button')?.getBoundingClientRect()
  if (box?.width) nameRight.value = Math.round(box.right)
}

// The water is one tall column behind all the layers, so diving scrolls
// through it. It is made of flat blocks of colour with hard edges; where two
// meet, a band of dashes (DITHER_TILE) breaks one colour up into the other.
// Nothing fades.
//
// Each underwater layer is three blocks: its own colour, then two steps
// towards the next layer's colour at 40% and 70% of its height (the dashes
// for those are drawn by WaterBackdrop, which uses the same two numbers).
const LAYERS = [SURFACE, ...SECTIONS]
const ABYSS = '#170404' // what the deepest layer (hell) darkens towards
const STEP_AT = [0.4, 0.7]
const STEP_MIX = [0.1, 0.2] // small, so text stays readable all the way down

function mix(a, b, t) {
  const ch = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  return '#' + [0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('')
}

// the two darker steps of every underwater layer (index 0 = first section)
const steps = computed(() => sections.value.map((l, i) => STEP_MIX.map((t) => mix(l.water, sections.value[i + 1]?.water ?? ABYSS, t))))

const water = computed(() => {
  const n = LAYERS.length
  // screen heights from the top of the page -> % of the water column
  const pct = (v) => `${(((v - SEA_Y) / (n - SEA_Y)) * 100).toFixed(3)}%`
  const block = (colour, from, to) => [`${colour} ${pct(from)}`, `${colour} ${pct(to)}`]
  const stops = [
    ...block(surface.value.water, SEA_Y, 1),
    ...sections.value.flatMap((l, i) => [
      ...block(l.water, i + 1, i + 1 + STEP_AT[0]),
      ...block(steps.value[i][0], i + 1 + STEP_AT[0], i + 1 + STEP_AT[1]),
      ...block(steps.value[i][1], i + 1 + STEP_AT[1], i + 2),
    ]),
  ]
  return `linear-gradient(to bottom, ${stops.join(', ')})`
})

// travel state
const swim = ref(0) // direction the fish is swimming: 1 down, -1 up, 0 resting
const leaping = ref(false) // the jump before a dive from the home screen
const travelMs = ref(0)
const delayMs = ref(0)
const fishInkDelayMs = ref(0) // when the fish changes colour, see goTo
const splash = ref(null) // { id, delay } while a splash is playing
const burning = ref(false) // in hell, once the fish has arrived: it catches fire
const particles = ref(null)
let timers = []
let splashId = 0
let wheelLock = 0
let touchStart = null

const LEAP_MS = 380
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const later = (fn, ms) => timers.push(setTimeout(fn, ms))

function goTo(i) {
  const next = Math.max(-1, Math.min(SECTIONS.length, i))
  const from = index.value
  if (next === from) return
  const layers = Math.abs(next - from)
  const dir = Math.sign(next - from)

  timers.forEach(clearTimeout)
  timers = []
  leaping.value = false
  swim.value = 0
  splash.value = null
  burning.value = false // leaving hell puts the fire out at once
  const toHell = SECTIONS[next - 1]?.key === 'hell'

  if (reduceMotion()) {
    travelMs.value = 0
    delayMs.value = 0
    fishInkDelayMs.value = 0
    burning.value = toHell
  } else {
    // longer dives take a little longer, but not proportionally
    const travel = 950 + (layers - 1) * 280
    // leaving the home screen, the fish first jumps, then the camera follows it in
    const delay = from === 0 ? LEAP_MS : 0
    travelMs.value = travel
    delayMs.value = delay
    // The fish is dark on the postcard and the water's ink elsewhere. It
    // changes just as it leaves the card, and, coming home, only as it
    // lands on it; otherwise it would be dark against the night sky, or
    // white against the card, for most of the trip.
    fishInkDelayMs.value = next === 0 ? delay + travel - 380 : 120
    leaping.value = from === 0
    later(() => {
      swim.value = dir
      particles.value?.rush(dir)
    }, delay)
    later(() => {
      swim.value = 0
      leaping.value = false
    }, delay + travel - 220)
    // the fish catches fire only when the dive is over and it has come to rest
    if (toHell) later(() => (burning.value = true), delay + travel + 150)

    // A splash where the fish crosses the sea surface, on the way in or out
    // (not on the way up to space and back: that never touches the sea).
    if ((from === 0 && next > 0) || (next === 0 && from > 0)) {
      // fraction of the camera move at which the surface line meets the fish
      const deepFishY = compact.value ? COMPACT_FISH_Y / window.innerHeight : DEEP_FISH_Y
      const e = (SEA_Y - HOME_FISH_Y) / (layers - (HOME_FISH_Y - deepFishY))
      const t = Math.cbrt(e / 4) // inverse of the ease-in half of the camera curve
      const at = delay + travel * (from === 0 ? t : 1 - t)
      splash.value = { id: ++splashId, delay: Math.round(at) }
      later(() => (splash.value = null), at + 900)
    }
  }
  active.value = next === -1 ? SPACE.key : next === 0 ? null : SECTIONS[next - 1].key
}

function select(key) {
  // null is the home screen; clicking the layer we are already on goes back to it
  if (key === null || key === active.value) goTo(0)
  else if (key === SPACE.key) goTo(-1)
  else goTo(SECTIONS.findIndex((s) => s.key === key) + 1)
}

// ---------- the postcards of a layer ----------
// A layer's text is on postcards that stand side by side in a row (`cards`
// in sections.js). Most layers have one. Where there are several (one per
// project), the row scrolls sideways and snaps to a card: by swipe, trackpad
// or shift + wheel (all native scrolling), the arrows on each card, the left
// and right arrow keys, or a click on a card that is peeking in at the side.
const scrollers = {} // layer key -> the scrolling row's element
const cardAt = reactive({}) // layer key -> index of the card in the middle

function nearestCard(el) {
  const mid = el.scrollLeft + el.clientWidth / 2
  let best = 0
  let bestGap = Infinity
  el.querySelectorAll('.layer-content').forEach((card, i) => {
    const gap = Math.abs(card.offsetLeft + card.offsetWidth / 2 - mid)
    if (gap < bestGap) {
      best = i
      bestGap = gap
    }
  })
  return best
}

// (once a frame at most: a swipe sends many scroll events between frames,
// and each answer costs a look at every card)
let cardsFrame = 0
function onCardsScroll(key) {
  if (cardsFrame) return
  cardsFrame = requestAnimationFrame(() => {
    cardsFrame = 0
    const el = scrollers[key]
    if (el) cardAt[key] = nearestCard(el)
  })
}

function showCard(key, i) {
  const el = scrollers[key]
  const card = el?.querySelectorAll('.layer-content')[i]
  if (!card) return
  el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: reduceMotion() ? 'auto' : 'smooth' })
}

// A click on a card at the side brings it to the middle (and does nothing
// else: a link on it is not followed until the card is in front).
function onCardClick(e, key, i) {
  if (i === (cardAt[key] ?? 0)) return
  e.preventDefault()
  e.stopPropagation()
  showCard(key, i)
}

// left / right on the layer we are on, if it has more than one card
function stepCard(dir) {
  const s = SECTIONS[index.value - 1]
  if (!s || s.cards.length < 2) return false
  showCard(s.key, (cardAt[s.key] ?? 0) + dir)
  return true
}

function onKeydown(e) {
  if (e.key === 'Escape') goTo(0)
  else if (e.key === 'ArrowDown' || e.key === 'PageDown') goTo(index.value + 1)
  else if (e.key === 'ArrowUp' || e.key === 'PageUp') goTo(index.value - 1)
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    if (!stepCard(e.key === 'ArrowRight' ? 1 : -1)) return
  } else return
  e.preventDefault()
}

// Scrolling (wheel or swipe) moves one layer at a time, unless it happens over
// text that can still scroll in that direction: a card's text window
// (CardText.vue), or a whole card that is too tall for the screen.
function contentCanScroll(target, down) {
  return ['.card-text-window', '.layer-content'].some((selector) => {
    const box = target.closest?.(selector)
    return box && (down ? box.scrollTop + box.clientHeight < box.scrollHeight - 1 : box.scrollTop > 0)
  })
}

function step(dir) {
  const now = performance.now()
  if (now < wheelLock) return
  wheelLock = now + 1100
  goTo(index.value + dir)
}

function onWheel(e) {
  // a sideways scroll belongs to the row of postcards, not to the dive
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
  if (Math.abs(e.deltaY) < 12) return
  if (contentCanScroll(e.target, e.deltaY > 0)) return
  step(Math.sign(e.deltaY))
}

// A swipe belongs to the text under the finger if that text could still
// scroll that way when the finger came down. (Asked when it comes up, the
// answer would be wrong: the swipe that brings a text to its end would also
// dive, and take the text away just as its last line arrives.)
function onTouchStart(e) {
  if (e.touches.length > 1) return (touchStart = null) // a pinch, not a swipe
  const t = e.touches[0]
  touchStart = { x: t.clientX, y: t.clientY, down: contentCanScroll(e.target, true), up: contentCanScroll(e.target, false) }
}

// The dive starts while the finger is still moving, as soon as the swipe is
// clearly up or down: waiting for the finger to lift made the page feel late.
function onTouchMove(e) {
  if (!touchStart || e.touches.length > 1) return
  const t = e.touches[0]
  const dy = touchStart.y - t.clientY // positive = finger moved up = go deeper
  const dx = touchStart.x - t.clientX
  if (Math.abs(dy) < 36 || Math.abs(dy) < Math.abs(dx) * 1.5) return
  const start = touchStart
  touchStart = null
  if (dy > 0 ? start.down : start.up) return
  step(Math.sign(dy))
}

// (a short flick can be over before a move has said enough)
function onTouchEnd(e) {
  if (!touchStart) return
  const t = e.changedTouches[0]
  const dy = touchStart.y - t.clientY
  const dx = touchStart.x - t.clientX
  const start = touchStart
  touchStart = null
  if (Math.abs(dy) < 36 || Math.abs(dy) < Math.abs(dx)) return
  if (dy > 0 ? start.down : start.up) return
  step(Math.sign(dy))
}

const onTouchCancel = () => (touchStart = null)

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: true })
  window.addEventListener('touchend', onTouchEnd, { passive: true })
  window.addEventListener('touchcancel', onTouchCancel, { passive: true })
  compactQuery = window.matchMedia(COMPACT)
  compactQuery.addEventListener('change', measurePage)
  window.addEventListener('resize', measurePage)
  document.fonts?.ready.then(measurePage) // the name is narrower in its own font
  measurePage()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('wheel', onWheel)
  window.removeEventListener('touchstart', onTouchStart)
  window.removeEventListener('touchmove', onTouchMove)
  window.removeEventListener('touchend', onTouchEnd)
  window.removeEventListener('touchcancel', onTouchCancel)
  compactQuery?.removeEventListener('change', measurePage)
  window.removeEventListener('resize', measurePage)
  timers.forEach(clearTimeout)
})

// A phone's browser draws its own bars in the page's theme colour, and shows
// the page background wherever the page does not reach (beside the notch,
// with the phone on its side). Both follow the dive: the top of the sky on
// the home screen, the water of the layer further down.
const SKY_TOP = { day: '#4bb1ee', sunset: '#eba9a6', night: '#0a1233' } // --sky-1 in style.css
watchEffect(() => {
  const colour = index.value === 0 ? SKY_TOP[sky.value] : (here.value.water ?? here.value.sky)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour)
  document.body.style.backgroundColor = colour
})

// A few specks of "plankton" per layer. They move with the layers, so the
// dive is visible even where there is no text. Deterministic so they don't
// jump between renders. On the home screen they only appear in the water.
function specks(layer) {
  let seed = (layer + 1) * 9973
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const top = layer === 0 ? SEA_Y * 100 + 8 : 2
  return Array.from({ length: layer === 0 ? 6 : 14 }, () => ({
    left: `${(rand() * 96 + 2).toFixed(2)}%`,
    top: `${(top + rand() * (98 - top)).toFixed(2)}%`,
    size: rand() < 0.3 ? '3px' : '2px',
  }))
}
const SPECKS = LAYERS.map((_, i) => specks(i))

// the stars of the space layer: small white squares, a few of them bigger
const STARS = (() => {
  let seed = 424243
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  return Array.from({ length: 90 }, () => ({ left: `${(rand() * 98 + 1).toFixed(2)}%`, top: `${(rand() * 86 + 2).toFixed(2)}%`, size: rand() < 0.15 ? '4px' : '2px', dim: rand() < 0.5 }))
})()

// The space layer comes down to the sky in three flat steps (no fade): how
// high each starts and how tall it is, in % of the layer, and its colour,
// a mix of space and the sky's top colour.
const SKY_STEPS = [
  { at: 16, tall: 9, mix: 22 },
  { at: 7, tall: 9, mix: 50 },
  { at: 0, tall: 7, mix: 78 },
].map((step) => ({ ...step, colour: `color-mix(in srgb, var(--sky-1) ${step.mix}%, ${SPACE.sky})` }))

// droplets of the splash: how far each one flies (in scenery pixels)
const DROPS = [
  { dx: -9, dy: -9 },
  { dx: -5, dy: -14 },
  { dx: -1, dy: -10 },
  { dx: 3, dy: -15 },
  { dx: 7, dy: -8 },
  { dx: 11, dy: -11 },
]
</script>

<template>
  <main
    :class="['page', `sky--${sky}`, `at--${active ?? 'home'}`, index === 0 ? 'is-surface' : 'is-deep']"
    :style="{
      '--travel': `${travelMs}ms`,
      '--travel-delay': `${delayMs}ms`,
      '--fish-ink-delay': `${fishInkDelayMs}ms`,
      '--layer': index,
      '--ink': here.ink,
      '--fish-ink': index === 0 || burning ? CARD_INK : here.ink,
      '--sea-y': `${SEA_Y * 100}%`,
      '--home-fish-y': `${HOME_FISH_Y * 100}%`,
      '--deep-fish-y': compact ? `${COMPACT_FISH_Y}px` : `${DEEP_FISH_Y * 100}%`,
      '--name-right': `${nameRight}px`,
    }"
  >
    <ParticleField v-if="SHOW_PARTICLES" ref="particles" />

    <div class="world">
      <!-- the water column: starts under the home text and runs to the sea floor -->
      <div class="water" :style="{ background: water }" aria-hidden="true"></div>

      <!-- space: the layer above the home screen: stars, the scene on its
           canvas, and one postcard; where it meets the sky, dashes of the
           sky's colour rise into it. -->
      <section class="layer layer--space" :style="{ top: '-100%', '--ink': SPACE.ink, '--paper': SPACE.sky }" :inert="index !== -1 || null" aria-labelledby="layer-space">
        <span v-for="(star, i) in STARS" :key="i" :class="['star', { 'star--dim': star.dim }]" :style="{ left: star.left, top: star.top, width: star.size, height: star.size }"></span>
        <!-- Down to the sky in steps: three flat bands, each closer to the
             sky's colour, each breaking into the one above it in dashes. -->
        <template v-for="step in SKY_STEPS" :key="step.at">
          <div class="sky-step" :style="{ bottom: `${step.at}%`, height: `${step.tall}%`, background: step.colour }"></div>
          <PixelBand :map="DITHER_TILE" class="dither dither--sky" :style="{ bottom: `${step.at + step.tall}%`, '--band-light': step.colour }" aria-hidden="true" />
        </template>
        <RealmCanvas kind="space" />
        <!-- its one postcard, like contact's -->
        <div class="cards">
          <div class="cards-inner">
            <div class="cards-row">
              <article v-for="card in SPACE.cards" :key="card.key" class="layer-content postcard">
                <h2 id="layer-space" class="layer-title">{{ SPACE.label }}</h2>
                <component :is="card.component" v-bind="card.props" />
              </article>
            </div>
          </div>
        </div>
      </section>

      <section class="layer" :style="{ '--ink': surface.ink, '--paper': surface.water }" :inert="index !== 0 || null">
        <span v-for="(s, i) in SPECKS[0]" :key="i" class="speck" :style="{ left: s.left, top: s.top, width: s.size, height: s.size }"></span>
        <LayerScene kind="surface" :active="index === 0" :sky="sky" @cycle-sky="cycleSky" />
        <!-- The home screen's postcard. The logo fish rests on it, above the
             introduction: the card leaves room for it at the top, and the
             fish (drawn by .swimmer, which stays on screen) sits in that
             space until it jumps off to dive. -->
        <div class="home-card postcard">
        <p class="home-text">
          ankara born, amsterdam based. ai engineer at accenture, founder of artvista. next to code, i paint, dance and surf.
        </p>
        </div>
        <PixelBand :map="DITHER_TILE" class="dither dither--below" :style="{ '--band-light': sections[0].water }" aria-hidden="true" />
        <div v-if="splash" :key="splash.id" class="splash" :style="{ '--splash-delay': `${splash.delay}ms` }" aria-hidden="true">
          <i v-for="(d, i) in DROPS" :key="i" :style="{ '--dx': d.dx, '--dy': d.dy }"></i>
        </div>
      </section>

      <section
        v-for="(s, i) in sections"
        :key="s.key"
        :class="['layer', `layer--${s.scene}`]"
        :style="{ top: `${(i + 1) * 100}%`, '--ink': s.ink, '--paper': s.water, '--next': sections[i + 1]?.water ?? ABYSS }"
        :inert="index !== i + 1 || null"
        :aria-labelledby="`layer-${s.key}`"
      >
        <WaterBackdrop :steps="steps[i]" />
        <!-- The pixel transition between depths. Wide screens: dashes of the
             next layer's colour rise from the bottom edge. Phones have the menu
             there, so instead dashes of the previous colour hang from the top. -->
        <PixelBand :map="DITHER_TILE" class="dither dither--above" :style="{ '--band-light': (i === 0 ? surface : sections[i - 1]).water }" aria-hidden="true" />
        <PixelBand
          v-if="sections[i + 1]"
          :map="DITHER_TILE"
          class="dither dither--below"
          :style="{ '--band-light': sections[i + 1].water }"
          aria-hidden="true"
        />
        <LayerScene :kind="s.scene" :active="index === i + 1" />
        <RealmCanvas v-if="s.scene === 'hell'" kind="hell" />
        <!-- The text is written on postcards, so it reads the same on any
             water. They stand side by side in a row; where a layer has
             several, the row scrolls sideways (see "the postcards of a
             layer" in the script). -->
        <h2 v-if="s.cards.length !== 1" :id="`layer-${s.key}`" class="visually-hidden">{{ s.label }}</h2>
        <div
          :ref="(el) => (scrollers[s.key] = el)"
          :class="['cards', { 'cards--many': s.cards.length > 1, 'cards--noted': s.note }]"
          @scroll.passive="onCardsScroll(s.key)"
        >
          <div class="cards-inner">
          <div class="cards-row">
            <article
              v-for="(card, c) in s.cards"
              :key="card.key"
              :class="['layer-content', 'postcard', { 'is-aside': c !== (cardAt[s.key] ?? 0) }]"
              @click.capture="onCardClick($event, s.key, c)"
            >
              <!-- several cards: each says which layer it belongs to, which
                   one of the row it is, and has the arrows to its neighbours -->
              <header v-if="s.cards.length > 1" class="card-head">
                <span class="card-kicker">{{ s.label }}</span>
                <span class="card-count">{{ c + 1 }} / {{ s.cards.length }}</span>
                <button type="button" class="card-step" :disabled="c === 0" :aria-label="`previous: ${s.cards[c - 1]?.key}`" @click="showCard(s.key, c - 1)">&lt;</button>
                <button type="button" class="card-step" :disabled="c === s.cards.length - 1" :aria-label="`next: ${s.cards[c + 1]?.key}`" @click="showCard(s.key, c + 1)">&gt;</button>
              </header>
              <h2 v-else :id="`layer-${s.key}`" class="layer-title">{{ s.label }}</h2>
              <component :is="card.component" v-bind="card.props" />
            </article>
          </div>
          <!-- a small postcard under the row; it does not slide with the cards -->
          <aside v-if="s.note" class="layer-note postcard"><component :is="s.note" /></aside>
          </div>
        </div>
      </section>
    </div>

    <div :class="['swimmer', { 'is-down': swim === 1, 'is-up': swim === -1 }]">
      <div :class="['leap', { 'is-leaping': leaping }]">
        <!-- in hell, once it has arrived, the fish catches fire: a ball of flame grows round it -->
        <FishFire v-if="burning" />
        <PixelFish :swimming="swim !== 0 || leaping" />
      </div>
    </div>

    <SideNav :active="active" :sky="sky" @select="select" @cycle-sky="cycleSky" />
  </main>
</template>

<style scoped>
.page {
  position: fixed;
  inset: 0;
  overflow: hidden;
  --ease: cubic-bezier(0.65, 0, 0.35, 1);

  /* The home screen's background is air (--sky); the sea starts at --sea-y.
     The fixed parts of the page (name, menu, logo fish) are drawn in --ink,
     which is set inline from the layer we are on.
     Each layer sets its own fixed --ink and --paper (its water colour), so
     nothing inside a layer changes colour as it scrolls past. */
  background: var(--sky);
  color: var(--ink);
  --ink-muted: color-mix(in srgb, var(--ink) 78%, transparent);
  /* the ink of the fixed parts (name, menu, logo fish) fades between dark
     and white over the dive; the water itself never fades */
  transition:
    --ink var(--travel) linear var(--travel-delay),
    --fish-ink 300ms linear var(--fish-ink-delay);

  /* where the fish rests: above the sea on the home screen, above the text when deep */
  --fish-top: var(--home-fish-y);
  --home-fish-w: 160px; /* its size on the home screen; the postcard is built round it */
  --fish-w: var(--home-fish-w);
  --content-top: calc(var(--deep-fish-y) + 56px);
  --content-bottom: 48px;

  /* scenery: size of one scenery pixel, and the sea floor's height */
  --px: 4px;
  --floor: 56px;
}

.page.is-deep {
  --fish-top: var(--deep-fish-y);
  --fish-w: 96px;
}

.world {
  position: absolute;
  inset: 0;
  z-index: 2;
  transform: translateY(calc(var(--layer) * -100%));
  transition: transform var(--travel) var(--ease) var(--travel-delay);
  pointer-events: none;
}

.water {
  position: absolute;
  left: 0;
  right: 0;
  top: var(--sea-y);
  bottom: -500%;
}

.layer {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  color: var(--ink);
  --ink-muted: color-mix(in srgb, var(--ink) 78%, transparent);
}

.dither {
  font-size: var(--px);
}

/* previous colour hanging down from the top edge: phones only */
.dither--above {
  top: 0;
  display: none;
}

/* next colour rising from the bottom edge: the tile is flipped, so its dense
   rows touch the edge */
.dither--below {
  bottom: 0;
  transform: scaleY(-1);
}

/* Where a layer ends in terrain (seamounts, rock spires), the terrain is
   drawn in the next layer's colour and is the transition itself; dashes on
   top of it would only make a mess. */
.layer--submarine .dither--below,
.layer--seabed .dither--below,
.layer--deep .dither--below {
  display: none;
}

/* on the sea floor the text stops above the scenery */
.layer--seabed .cards {
  bottom: calc(var(--floor) + 64px - var(--shadow-room));
}

/* space: a flat dark sky of its own, over the home screen's */
.layer--space {
  background: var(--paper);
}

.star {
  position: absolute;
  background: #ffffff;
}

.star--dim {
  opacity: 0.5;
}

/* a flat band of the step down to the sky, and the dashes it breaks into above */
.sky-step {
  position: absolute;
  left: 0;
  right: 0;
}

.dither--sky {
  transform: scaleY(-1);
}

.speck {
  position: absolute;
  background: var(--ink);
  opacity: 0.22;
}

/* The home screen's postcard, above the sea. The fish (twice as wide as it
   is tall, centred on --home-fish-y) rests on its upper part, so the card
   starts 24px above the fish and keeps that space free; the introduction
   follows 16px below the fish. */
.home-card {
  position: absolute;
  left: 50%;
  top: calc(var(--home-fish-y) - var(--home-fish-w) / 4 - 24px);
  transform: translateX(-50%);
  width: min(440px, calc(100vw - 32px));
  padding: calc(var(--home-fish-w) / 2 + 24px + 16px) 22px 20px;
  pointer-events: auto;
}

.home-text {
  margin: 0;
  font-size: 15px;
  line-height: 1.6;
  text-align: center;
  text-wrap: balance;
}

/* Droplets thrown up where the fish crosses the sea surface. Each one flies
   out by (--dx, --dy) scenery pixels and falls back. */
.splash {
  position: absolute;
  left: 50%;
  top: var(--sea-y);
  font-size: var(--px);
}

.splash i {
  position: absolute;
  left: -0.5em;
  top: -1em;
  width: 1em;
  height: 1em;
  background: var(--ink);
  opacity: 0;
  animation: drop 560ms steps(8, end) var(--splash-delay) both;
}

@keyframes drop {
  0% {
    transform: translate(0, 0);
    opacity: 0;
  }
  8% {
    opacity: 1;
  }
  55% {
    transform: translate(calc(var(--dx) * 0.7em), calc(var(--dy) * 1em));
    opacity: 1;
  }
  100% {
    transform: translate(calc(var(--dx) * 1em), 0);
    opacity: 0;
  }
}

/* A postcard: paper and ink that are fixed (cream and dark navy), whatever
   the water or the time of day, so the text on it is always easy to read.
   Used for the section texts and for the introduction on the home screen. */
.postcard {
  --paper: #f7f0dd;
  --ink: #071a30;
  --ink-muted: color-mix(in srgb, var(--ink) 72%, transparent);
  background: var(--paper);
  color: var(--ink);
  border: 2px solid var(--ink);
  box-shadow: 6px 6px 0 rgb(3 16 48 / 0.4);
}

/* The postcards of a layer: a row across the whole layer, from under the
   logo fish down to the bottom margin. A layer with one card just centres
   it. A layer with several scrolls sideways and snaps each card to the
   middle; the next one peeks in at the edge of the screen (--card-peek). */
.cards {
  position: absolute;
  left: 0;
  right: 0;
  top: var(--content-top);
  /* room below for the cards' hard shadow, which the scroller would cut off */
  --shadow-room: 8px;
  bottom: calc(var(--content-bottom) - var(--shadow-room));
  padding-bottom: var(--shadow-room);
  --card-w: min(600px, calc(100vw - 32px));
  --card-gap: 32px;
}

/* what scrolls inside .cards: the row, and under it the layer's note (if it
   has one). As wide as the row, so the note can stay put as the row slides. */
.cards-inner {
  height: 100%;
}

.cards--many .cards-inner {
  width: max-content;
}

/* the room the note takes under the row */
.cards--noted {
  --note-room: 96px;
}

/* The note: a small postcard under the row, the width of a card. `sticky`
   holds it in the middle of the screen while the cards slide past above. */
.layer-note {
  position: sticky;
  left: calc(50vw - var(--card-w) / 2);
  width: var(--card-w);
  margin-top: 20px;
  padding: 14px 26px;
  font-size: 14px;
  line-height: 1.6;
  pointer-events: auto;
}

.cards-row {
  display: flex;
  justify-content: center;
  /* postcards in one row are all the same height: that of the tallest, but
     never more than the room there is (then a card scrolls inside itself) */
  align-items: stretch;
  gap: var(--card-gap);
  max-height: calc(100% - var(--note-room, 0px));
}

.cards--many {
  --card-peek: 150px;
  --card-gap: max(32px, calc((100vw - var(--card-w)) / 2 - var(--card-peek)));
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  pointer-events: auto;
}

.cards--many::-webkit-scrollbar {
  display: none;
}

/* On a low screen the menu (top right) reaches down to where the cards
   start, and the card peeking in there would run under its words. So only a
   sliver of it shows, beside the menu instead of behind it. */
@media (max-height: 760px) and (min-width: 601px) {
  .cards--many {
    --card-peek: 20px;
  }
}

.cards--many .cards-row {
  width: max-content;
  justify-content: flex-start;
}

/* empty space before the first card and after the last, so that they too
   can stand in the middle of the screen */
.cards--many .cards-row::before,
.cards--many .cards-row::after {
  content: '';
  flex: none;
  width: calc(50vw - var(--card-w) / 2 - var(--card-gap));
}

/* one postcard of section text */
.layer-content {
  position: relative;
  flex: none;
  width: var(--card-w);
  scroll-snap-align: center;
  overflow-y: auto;
  /* the padding is in variables so content can reach the card's edges */
  --card-pad-x: 26px;
  --card-pad-bottom: 24px;
  padding: 22px var(--card-pad-x) var(--card-pad-bottom);
  font-size: 16px;
  font-weight: 400;
  line-height: 1.6;
  scrollbar-width: thin;
  scrollbar-color: var(--ink) transparent;
  pointer-events: auto;
}

/* In a row of several, a card is a column, so that what it ends in (a
   project's scene) can stand on its bottom edge however tall the row is. */
.cards--many .layer-content {
  display: flex;
  flex-direction: column;
}

.cards--many .layer-content.is-aside {
  cursor: pointer;
}

/* the top line of a card in a row: layer name, "1 / 2", and the arrows */
.card-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: -4px 0 12px;
  font-family: var(--font-pixel);
  font-size: 22px;
  line-height: 1;
}

.card-kicker {
  margin-right: auto;
}

.card-count {
  margin-right: 4px;
  color: var(--ink-muted);
}

.card-step {
  position: relative;
  width: 30px;
  height: 30px;
  padding: 0 0 2px;
  border: 2px solid var(--ink);
  background: none;
  font: inherit;
  line-height: 1;
  touch-action: manipulation;
}

.card-step:focus-visible,
.card-step:active:not(:disabled) {
  background: var(--ink);
  color: var(--paper);
}

/* (not on touch screens, where "hover" stays on the last thing tapped) */
@media (hover: hover) {
  .card-step:hover:not(:disabled) {
    background: var(--ink);
    color: var(--paper);
  }
}

.card-step:disabled {
  border-color: var(--ink-muted);
  color: var(--ink-muted);
  opacity: 0.45;
  cursor: default;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.layer-title {
  margin: 0 0 18px;
  font-family: var(--font-pixel);
  font-size: 34px;
  font-weight: 400;
  line-height: 1;
}

/* The fish stays on screen (the camera follows it). While travelling it tips
   its nose towards where it is going; it faces left, so nose-down is a
   counter-clockwise turn. */
.swimmer {
  position: absolute;
  z-index: 2;
  left: var(--fish-left, 50%); /* the middle, except on small screens (below) */
  top: var(--fish-top);
  --ink: var(--fish-ink); /* PixelFish is drawn in --ink */
  width: var(--fish-w);
  height: calc(var(--fish-w) / 2);
  transform: translate(-50%, -50%) rotate(0deg);
  transition:
    top var(--travel) var(--ease) var(--travel-delay),
    left var(--travel) var(--ease) var(--travel-delay),
    width var(--travel) var(--ease) var(--travel-delay),
    height var(--travel) var(--ease) var(--travel-delay),
    transform 260ms var(--ease);
  pointer-events: none;
}

.swimmer.is-down {
  transform: translate(-50%, -50%) rotate(-32deg);
}

.swimmer.is-up {
  transform: translate(-50%, -50%) rotate(32deg);
}

/* The jump before a dive from the home screen: up with the nose raised, then
   over the top and down, just as the camera starts to follow. */
.leap {
  width: 100%;
  height: 100%;
}

.leap.is-leaping {
  animation: leap 640ms both;
}

@keyframes leap {
  0% {
    transform: translateY(0) rotate(0deg);
    animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
  }
  42% {
    transform: translateY(-78px) rotate(20deg);
    animation-timing-function: cubic-bezier(0.6, 0, 0.8, 0.4);
  }
  100% {
    transform: translateY(0) rotate(0deg);
  }
}

@media (max-width: 900px) {
  .page {
    --px: 3px;
  }
}

/* ---------- small screens ----------
   Compact: a phone, upright (narrow) or on its side (low). There is no room
   for the fish to float between the name and the postcards, so once it has
   dived it rests at the top beside the name, like a logo (--deep-fish-y and
   --name-right are set from the script, which uses the same query), and the
   postcards start right under that line. */
@media (max-width: 600px), (max-height: 500px) {
  .page {
    --home-fish-w: 112px;
    --content-top: 58px;
  }

  .page.is-deep {
    --fish-w: 64px;
    --fish-left: calc(var(--name-right) + 14px + var(--fish-w) / 2);
  }

  .home-card {
    top: calc(var(--home-fish-y) - var(--home-fish-w) / 4 - 18px);
    width: min(440px, calc(100vw - 24px));
    padding: calc(var(--home-fish-w) / 2 + 18px + 12px) 14px 14px;
  }

  .postcard {
    box-shadow: 4px 4px 0 rgb(3 16 48 / 0.4);
  }

  .cards {
    --shadow-room: 6px;
  }

  .cards--noted {
    --note-room: 90px;
  }

  .layer-note {
    margin-top: 12px;
    padding: 12px 16px;
  }

  .layer-content {
    --card-pad-x: 16px;
    --card-pad-bottom: 18px;
    padding-top: 16px;
    font-size: 15px;
    /* a quick flick of the thumb goes to the next card, not past it */
    scroll-snap-stop: always;
  }

  .card-head {
    margin-bottom: 10px;
    font-size: 20px;
  }

  .layer-title {
    font-size: 30px;
    margin-bottom: 14px;
  }

  /* a finger's worth of room round each arrow (they stand 8px apart) */
  .card-step::after {
    content: '';
    position: absolute;
    inset: -9px -5px;
  }
}

/* A phone held upright. The menu is a row along the bottom (SideNav.vue),
   so everything stops above it. */
@media (max-width: 600px) {
  .page {
    --floor: 72px;
    --content-bottom: 58px;
  }

  .dither {
    font-size: 2px;
  }

  .dither--above {
    display: block;
  }

  /* the layers under terrain: the terrain above them is already the transition */
  .layer--deep .dither--above,
  .layer--seabed .dither--above,
  .layer--hell .dither--above {
    display: none;
  }

  .dither--below {
    display: none;
  }

  /* fewer specks on small screens, where they would sit on the text */
  .speck:nth-child(n + 6) {
    display: none;
  }

  .cards {
    --card-w: calc(100vw - 24px);
  }

  /* several cards: each a little narrower, so the next one shows at the edge */
  .cards--many {
    --card-w: calc(100vw - 52px);
    --card-gap: 12px;
  }

  /* The postcards take nearly the whole screen here, and the fish, the
     submarines and the jellyfish need somewhere to be: where the screen is
     tall enough, the cards stop a little higher and leave them a band of
     open water above the menu. (On a shorter phone every line of that goes
     to the text.) */
  @media (min-height: 660px) {
    .layer--fish .cards,
    .layer--submarine .cards,
    .layer--deep .cards {
      bottom: calc(var(--content-bottom) + 52px - var(--shadow-room));
    }
  }

  /* the narrowest phones: the note takes three lines */
  @media (max-width: 340px) {
    .cards--noted {
      --note-room: 112px;
    }
  }

  /* In hell the fish is inside a ball of fire, which needs room above it
     and to both sides: there it hangs lower, in the middle, over the card. */
  .page.is-deep.at--hell {
    --fish-top: 104px;
    --fish-left: 50%;
  }

  .layer--hell .cards {
    top: 146px;
  }

  /* Hell: its floor (the house, the demons, the flames in front) would be
     under the menu. So the scene ends above it, and the menu is written on
     a strip of the same rock underneath (ROCK in realmScenes.js). */
  .layer--hell {
    --menu-room: 54px;
  }

  .layer--hell .realm {
    height: calc(100% - var(--menu-room));
  }

  .layer--hell::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: var(--menu-room);
    background: #1c0707;
  }
}

/* A phone on its side. The menu is at the top, on the line of the name, so
   the postcards can run down to the bottom of the screen. */
@media (min-width: 601px) and (max-height: 500px) {
  .page {
    --content-bottom: 14px;
  }

  /* there is no height to keep the sea floor clear: the contact card runs
     down over it, and the crabs walk behind */
  .layer--seabed .cards {
    bottom: calc(var(--content-bottom) - var(--shadow-room));
  }
}

@media (prefers-reduced-motion: reduce) {
  .page,
  .world,
  .swimmer {
    transition: none;
  }
}
</style>
