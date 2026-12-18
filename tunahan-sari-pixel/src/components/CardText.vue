<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

// The running text of a postcard that also has parts which stay put: a title
// above it, and a scene standing on the card's bottom edge.
//
// On a phone a card is often not tall enough for everything. There it is
// this text that scrolls, in a window of its own, so the scene stays where
// it is and can always be seen. Under the window is then a dashed line with
// an arrow: there is more to read, and a tap on it turns the page (at the
// end the arrow points up, and takes you back to the start).
//
// If that window would be too small to read in (fewer than MIN_LINES lines),
// it is not used: the text takes its full height and the whole card scrolls
// instead, scene and all (`.layer-content` in App.vue). The line with the
// arrow is then at the bottom edge of the card, and turns the card's page.
//
// On every bigger screen (SMALL is the small-screen layout of App.vue) there
// is neither window nor arrow: the whole card scrolls, as it always did, and
// the desktop layout is left exactly as it was.
const SMALL = '(max-width: 600px), (max-height: 500px)'
const MIN_LINES = 5
const STRIP = 28 // height of the line with the arrow, as in the stylesheet below

const root = ref(null)
const scroller = ref(null)
const inner = ref(null)
const pinned = ref(false) // the text has a window of its own
const long = ref(false) // there is more than fits: the line with the arrow shows
const atEnd = ref(false)
let observer = null
let card = null

// what scrolls: the text's own window, or the whole card
const scrolling = () => (pinned.value ? scroller.value : card)

function measure() {
  const el = root.value
  const win = scroller.value
  if (!el || !card || !win) return
  const small = window.matchMedia(SMALL).matches
  const strip = long.value ? STRIP : 0
  // the height this text can have if everything else on the card stays as it is
  const room = card.clientHeight - (card.scrollHeight - el.offsetHeight)
  const whole = room >= win.scrollHeight - 1
  const line = parseFloat(getComputedStyle(win).lineHeight) || 24
  pinned.value = small && (whole || room >= line * MIN_LINES + STRIP)
  long.value = small && (pinned.value ? !whole : card.scrollHeight - strip > card.clientHeight + 1)
  const box = scrolling()
  atEnd.value = box.scrollTop + box.clientHeight >= box.scrollHeight - 2
}

// While the text scrolls only one thing can change: whether it is at its
// end. (The full measure reads the layout of the whole card; done on every
// scroll event, it gets in the way of the scrolling.)
let scrollFrame = 0
function onScroll() {
  if (scrollFrame) return
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0
    const box = scrolling()
    if (box) atEnd.value = box.scrollTop + box.clientHeight >= box.scrollHeight - 2
  })
}

function page() {
  const box = scrolling()
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  if (atEnd.value) box.scrollTo({ top: 0, behavior })
  // a page less a line or two, so the eye finds its place again
  else box.scrollBy({ top: Math.max(40, box.clientHeight - (pinned.value ? 28 : 72)), behavior })
}

onMounted(() => {
  card = root.value.closest('.layer-content')
  // the card can change size (the screen), and so can the text (its font
  // arriving, its width); either moves the answer
  observer = new ResizeObserver(measure)
  observer.observe(root.value)
  observer.observe(inner.value)
  if (card) {
    observer.observe(card)
    card.addEventListener('scroll', onScroll, { passive: true })
  }
  measure()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  card?.removeEventListener('scroll', onScroll)
  cancelAnimationFrame(scrollFrame)
})
</script>

<template>
  <div ref="root" :class="['card-text', { 'is-pinned': pinned }]">
    <div ref="scroller" class="card-text-window" @scroll.passive="onScroll">
      <div ref="inner"><slot /></div>
    </div>
    <button v-if="long" type="button" :class="['card-more', { 'is-end': atEnd }]" :aria-label="atEnd ? 'back to the start of the text' : 'more text'" @click="page">
      <span aria-hidden="true">&gt;</span>
    </button>
  </div>
</template>

<style scoped>
.card-text {
  flex: none;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* in a card that is too short, this is what gives way */
.card-text.is-pinned {
  flex: 0 1 auto;
}

.card-text-window {
  flex: 0 1 auto;
  min-height: 0;
}

.is-pinned > .card-text-window {
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.is-pinned > .card-text-window::-webkit-scrollbar {
  display: none;
}

/* The line under the text: pixel dashes, where the text is cut off, and
   under them the arrow (the `>` of the card's header, turned to point down).
   The whole line is the button. */
.card-more {
  position: relative;
  z-index: 1;
  flex: none;
  display: grid;
  place-items: center;
  height: 28px;
  padding: 4px 0 0;
  border: 0;
  background:
    repeating-linear-gradient(to right, var(--ink) 0 6px, transparent 6px 10px) 0 2px / 100% 2px no-repeat,
    var(--paper);
  font-family: var(--font-pixel);
  font-size: 24px;
  line-height: 1;
  touch-action: manipulation;
}

/* where it is the whole card that scrolls, the line stays at the card's
   bottom edge (over its padding: --card-pad-bottom, App.vue) until the end
   of the text comes up to it */
.card-text:not(.is-pinned) > .card-more {
  position: sticky;
  bottom: calc(var(--card-pad-bottom, 0px) * -1);
}

/* Above the dashes the text does not stop dead: its last few pixels break
   up into the paper, the way one water breaks into the next (the dashes of
   DITHER_TILE), here a small chequer of paper over the letters. */
.card-more::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 100%;
  height: 8px;
  background: repeating-conic-gradient(var(--paper) 0 25%, transparent 0 50%) 0 0 / 4px 4px;
  pointer-events: none;
}

/* a finger's worth of room (mostly downwards, over the scene: the last line
   of the text above may be a row of links) */
.card-more::after {
  content: '';
  position: absolute;
  inset: -3px 0 -13px;
}

.card-more span {
  display: block;
  rotate: 90deg;
  animation: nudge 1.4s steps(1, end) infinite;
}

.card-more.is-end span {
  rotate: -90deg;
  animation: none;
}

@keyframes nudge {
  0%,
  100% {
    translate: 0 -1px;
  }
  50% {
    translate: 0 2px;
  }
}

.card-more:focus-visible span,
.card-more:active span {
  background: var(--ink);
  color: var(--paper);
}

@media (hover: hover) {
  .card-more:hover span {
    background: var(--ink);
    color: var(--paper);
  }
}

@media (prefers-reduced-motion: reduce) {
  .card-more span {
    animation: none;
  }
}
</style>
