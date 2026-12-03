<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

// A small animated pixel scene that shows what ArtVista does: visitors walk
// round a gallery, stop at a painting, hold up their phone, the phone scans
// the painting, and a little card about it pops up.
//
// There is no box drawn round it: the canvas is transparent, the paintings
// hang straight on the postcard and the visitors walk along its bottom edge.
// What makes it a museum is the furniture: a lamp over every painting, a
// label beside it, wall panelling, a bench, a rope barrier, a vase on a
// plinth.
//
// Plain canvas and plain JS state, like the sea creatures: nothing here goes
// through Vue reactivity. It only animates while its layer is on screen and
// its card is in view.

// ---------- pixel art: every letter is a colour ----------
const ART = { G: '#b98a3e', a: '#2f6fb5', b: '#f4c64a', c: '#e2553d', d: '#3d8f5a', e: '#22314d', f: '#f2c79a', w: '#f7f0dd' }

const PAINTINGS = [
  // a night sky over hills
  ['GGGGGGGGGGGGGGGG', 'GaaaaaabbaaaaaaG', 'GaabaaabbaaaabaG', 'GaaaaaaaaaabaaaG', 'GabaaaeaaaaaaaaG', 'GaaaaaeeaaaaaaaG', 'GaaaaeeeaaddddaG', 'GdddaeeedddddddG', 'GddddddddddddddG', 'GGGGGGGGGGGGGGGG'],
  // a portrait
  ['GGGGGGGGGGGG', 'GddddddddddG', 'GdddeeeedddG', 'GddeeeeeeddG', 'GddeffffeddG', 'GddeffffeddG', 'GdddffffdddG', 'GddcccccccdG', 'GdccccccccdG', 'GdccccccccdG', 'GGGGGGGGGGGG'],
  // flowers in a vase
  ['GGGGGGGGGGGGGG', 'GwwwwwwwwwwwwG', 'GwwbbwwwwbbwwG', 'GwbccbwwbccbwG', 'GwwbbwwwwbbwwG', 'GwwwddwwwdwwwG', 'GwwwwdwwddwwwG', 'GwwaaaaaaaawwG', 'GwwaaaaaaaawwG', 'GGGGGGGGGGGGGG'],
  // a sunset over the sea
  ['GGGGGGGGGGGGGGGG', 'GbbbbbbbbbbbbbbG', 'GbbbbbcccbbbbbbG', 'GbbbbcccccbbbbbG', 'GaaaaaaaaaaaaaaG', 'GawwaaaawwaaaaaG', 'GaaaaawwaaaawwaG', 'GaaaaaaaaaaaaaaG', 'GGGGGGGGGGGGGGGG'],
]

// A visitor, facing right: K hair, F skin, S shirt, L legs, B shoes, P phone
const PERSON_TOP = ['..KKK...', '.KKKKK..', '.KFFFF..', '.FFFFF..', '..FFF...', '.SSSSS..', 'SSSSSSS.', 'SSSSSSS.', 'F.SSS.F.', '..SSS...']
const PERSON = {
  stride: [...PERSON_TOP, '..LLL...', '..L.L...', '.LL.LL..', '.BB.BB..'],
  step: [...PERSON_TOP, '..LLL...', '..LLL...', '..LL....', '..BBB...'],
  // standing, phone held up in front of the face
  phone: ['..KKK...', '.KKKKK..', '.KFFFF.P', '.FFFFF.P', '..FFF.F.', '.SSSSSS.', 'SSSSSS..', 'SSSSSSS.', 'F.SSS...', '..SSS...', '..LLL...', '..LLL...', '..L.L...', '..B.B...'],
}
const PEOPLE = [
  { K: '#3a2a1e', F: '#f2c79a', S: '#e2553d', L: '#22314d', B: '#111827', P: '#111827' },
  { K: '#111827', F: '#c98d5e', S: '#1f9aa8', L: '#3a4a6b', B: '#111827', P: '#111827' },
  { K: '#a8642a', F: '#f2c79a', S: '#f4c64a', L: '#22314d', B: '#111827', P: '#111827' },
]

// museum furniture
// a bench: W seat, D legs
const BENCH = ['WWWWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWW', '.D..............D.', '.D..............D.', '.D..............D.']
// a vase on a plinth: v glaze, V its pale band, P plinth edges, p plinth
const PLINTH = ['...vvvv...', '....vv....', '...vvvv...', '..vvvvvv..', '..vVVVVv..', '..vvvvvv..', '...vvvv...', '.PPPPPPPP.', '..pppppp..', '..pppppp..', '..pppppp..', '..pppppp..', '..pppppp..', '..pppppp..', '..pppppp..', '.PPPPPPPP.']
const PROPS = { W: '#b07a45', D: '#6e4a26', v: '#2f6fb5', V: '#f7f0dd', P: '#bdb39a', p: '#d6ccb2' }
const BRASS = '#b98a3e'
const ROPE = '#c93a3a'
const LABEL = '#8a93a6'
const LAMPLIGHT = 'rgb(255 205 90 / 0.2)'
const PANEL = 'rgb(7 26 48 / 0.16)'

const INK = '#071a30'
const ROWS = 46 // height of the scene in scene pixels
const RAIL_Y = 25 // the rail along the wall; panelling below it
const FEET_Y = ROWS // people stand on the bottom edge, which is the edge of the postcard

const canvas = ref(null)
let ctx = null
let px = 3 // size of one scene pixel on screen
let cols = 0 // width of the scene in scene pixels
let paintings = [] // { map, x, y, w, h }
let people = []
let raf = 0
let last = 0
let observer = null

function drawMap(map, palette, x, y, flip) {
  const w = Math.max(...map.map((row) => row.length))
  map.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const colour = palette[row[rx]]
      if (!colour) continue
      ctx.fillStyle = colour
      ctx.fillRect(Math.round((x + (flip ? w - 1 - rx : rx)) * px), Math.round((y + ry) * px), px, px)
    }
  })
}

const rect = (colour, x, y, w, h) => {
  ctx.fillStyle = colour
  ctx.fillRect(Math.round(x * px), Math.round(y * px), Math.round(w * px), Math.round(h * px))
}

function layout() {
  const el = canvas.value
  const width = el.clientWidth
  if (!width) return
  px = width < 420 ? 2 : 3
  cols = Math.floor(width / px)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  el.height = Math.round(ROWS * px * dpr)
  el.width = Math.round(width * dpr)
  el.style.height = `${ROWS * px}px`
  ctx = el.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  // as many paintings as fit, spread evenly along the wall
  const count = Math.max(2, Math.min(PAINTINGS.length, Math.floor(cols / 44)))
  paintings = PAINTINGS.slice(0, count).map((map, i) => {
    const w = map[0].length
    const h = map.length
    // hung low enough to leave room for the lamp above
    return { map, w, h, x: Math.round((cols * (i + 0.5)) / count - w / 2), y: 8 + Math.floor((11 - h) / 2) }
  })
  if (people.length !== Math.min(3, count)) {
    people = PEOPLE.slice(0, Math.min(3, count)).map((palette, i) => ({
      palette,
      x: (cols * (i + 0.3)) / 3,
      dir: i % 2 ? -1 : 1,
      goal: null, // { x, painting, faceRight } or { x } for a stroll
      state: 'walk',
      since: 0,
      walked: i * 3,
    }))
  }
  for (const p of people) {
    p.goal = null
    p.state = 'walk'
  }
  if (still) poseStill()
}

// With reduced motion there is no animation: one visitor stands reading
// about a painting.
let still = false
function poseStill() {
  const p = people[0]
  if (!p || !paintings[0]) return
  p.goal = spotFor(paintings[0])
  p.x = p.goal.x
  p.dir = p.goal.faceRight ? 1 : -1
  p.state = 'look'
  p.since = performance.now() - (LOOK.scan + 0.5) * 1000
}

// Where to stand to look at a painting: just beside it, facing it.
function spotFor(painting) {
  const left = painting.x - 9
  const right = painting.x + painting.w + 1
  const useLeft = left > 2 && (right > cols - 10 || Math.random() < 0.5)
  return useLeft ? { x: left, painting, faceRight: true } : { x: right, painting, faceRight: false }
}

function pickGoal(p) {
  const taken = people.filter((o) => o !== p && o.goal?.painting).map((o) => o.goal.painting)
  const free = paintings.filter((q) => !taken.includes(q) && q !== p.lastPainting)
  // mostly they go and look at a painting; now and then they just wander
  if (free.length && Math.random() < 0.85) return spotFor(free[Math.floor(Math.random() * free.length)])
  return { x: 4 + Math.random() * (cols - 12) } // just a stroll
}

// what a visitor is doing while standing at a painting, by seconds elapsed
const LOOK = { raise: 0.45, scan: 1.7, read: 3.6 }

function update(dt, now) {
  for (const p of people) {
    if (!p.goal) p.goal = pickGoal(p)
    if (p.state === 'walk') {
      const dx = p.goal.x - p.x
      if (Math.abs(dx) < 0.4) {
        p.x = p.goal.x
        if (p.goal.painting) {
          p.state = 'look'
          p.since = now
          p.dir = p.goal.faceRight ? 1 : -1
        } else if (Math.random() < 0.04) {
          p.goal = null // a short pause before moving on
        }
      } else {
        p.dir = Math.sign(dx)
        const stepX = p.dir * 22 * dt // scene pixels per second
        p.x += stepX
        p.walked += Math.abs(stepX)
      }
    } else if ((now - p.since) / 1000 > LOOK.read) {
      p.lastPainting = p.goal.painting
      p.state = 'walk'
      p.goal = null
    }
  }
}

function draw(now) {
  const w = canvas.value.clientWidth
  ctx.clearRect(0, 0, w, ROWS * px)
  // the wall: a rail, and panelling below it (thin lines, one screen pixel)
  const hair = 1 / px
  rect(PANEL, 0, RAIL_Y, cols + 1, hair)
  rect(PANEL, 0, RAIL_Y + 2, cols + 1, hair)
  for (let x = 6; x < cols; x += 18) rect(PANEL, x, RAIL_Y + 2, hair, ROWS - RAIL_Y - 2)

  // the paintings, hung straight on the postcard: each with a lamp over it,
  // the pool of light it throws, and a label beside it
  for (const q of paintings) {
    const mid = q.x + q.w / 2
    for (let y = q.y - 3; y < q.y + q.h + 1; y++) {
      // the light spreads from the lamp to a little wider than the frame
      const t = (y - (q.y - 3)) / (q.h + 3)
      const half = 3 + t * (q.w / 2)
      rect(LAMPLIGHT, mid - half, y, half * 2, 1)
    }
    rect(INK, mid - 0.5, q.y - 6, 1, 2) // the arm
    rect(INK, mid - 3, q.y - 4, 6, 1) // the shade
    drawMap(q.map, ART, q.x, q.y, false)
    rect(LABEL, q.x + q.w + 2, q.y + q.h - 3, 4, 2)
  }

  // furniture on the floor, behind the visitors
  if (paintings.length >= 3) {
    // a bench between the middle paintings
    const a = paintings[Math.floor(paintings.length / 2) - 1]
    const b2 = paintings[Math.floor(paintings.length / 2)]
    drawMap(BENCH, PROPS, Math.round((a.x + a.w + b2.x) / 2 - 9), ROWS - BENCH.length, false)
  }
  if (cols > 110) drawMap(PLINTH, PROPS, cols - 13, ROWS - PLINTH.length, false)
  // a rope barrier in front of the second painting: two brass posts and a sagging rope
  const roped = paintings[1]
  if (roped) {
    const [l, r] = [roped.x - 1, roped.x + roped.w]
    for (const x of [l, r]) {
      rect(BRASS, x, ROWS - 9, 1, 9)
      rect(BRASS, x - 1, ROWS - 10, 3, 1)
      rect(BRASS, x - 1, ROWS - 1, 3, 1)
    }
    for (let x = l + 1; x < r; x++) {
      const sag = Math.round(Math.sin(((x - l) / (r - l)) * Math.PI) * 2)
      rect(ROPE, x, ROWS - 8 + sag, 1, 1)
    }
  }

  // people further back first (it is a flat frieze, so order by x is enough)
  for (const p of [...people].sort((a, b) => a.x - b.x)) {
    const looking = p.state === 'look' && !!p.goal?.painting
    const t = looking ? (now - p.since) / 1000 : 0
    const phoneUp = looking && t > LOOK.raise * 0.5
    const map = phoneUp ? PERSON.phone : looking ? PERSON.step : Math.floor(p.walked / 2.2) % 2 ? PERSON.stride : PERSON.step
    const top = FEET_Y - map.length
    drawMap(map, p.palette, Math.round(p.x), top, p.dir < 0)

    if (looking && t > LOOK.raise) {
      const q = p.goal.painting
      if (t < LOOK.scan) {
        // scanning: corner brackets round the painting, and a line sweeping down it
        if (Math.floor(now / 160) % 2) {
          const [l, r, u, d] = [q.x - 2, q.x + q.w + 1, q.y - 2, q.y + q.h + 1]
          for (const [x, y, sx, sy] of [
            [l, u, 1, 1],
            [r, u, -1, 1],
            [l, d, 1, -1],
            [r, d, -1, -1],
          ]) {
            rect(INK, sx > 0 ? x : x - 2, y, 3, 1)
            rect(INK, x, sy > 0 ? y : y - 2, 1, 3)
          }
        }
        const sweep = ((t - LOOK.raise) / (LOOK.scan - LOOK.raise)) * (q.h - 2)
        rect('#ffffff', q.x + 1, q.y + 1 + Math.floor(sweep), q.w - 2, 1)
      } else {
        // recognised: a little card about the painting pops up over the phone
        const pop = Math.min(1, (t - LOOK.scan) / 0.18)
        const cw = 22
        const ch = 11
        // beside the visitor, in front of them; but on the other side if
        // someone else is standing there
        const at = (side) => Math.max(1, Math.min(cols - cw - 1, Math.round(p.x) + (side > 0 ? 9 : -cw - 1)))
        const crowded = (x) => people.some((o) => o !== p && o.x + 8 > x - 1 && o.x < x + cw + 1)
        const cx = crowded(at(p.dir)) && !crowded(at(-p.dir)) ? at(-p.dir) : at(p.dir)
        const cy = top - 1 + Math.round((1 - pop) * 3)
        rect(INK, cx - 1, cy - 1, cw + 2, ch + 2)
        rect('#ffffff', cx, cy, cw, ch)
        // a thumbnail of the painting, then a title and two lines of text
        const mid = q.map[Math.floor(q.h / 2)]
        rect(ART[mid[2]] || ART.a, cx + 1, cy + 1, 6, 5)
        rect(ART[q.map[2][Math.floor(q.w / 2)]] || ART.b, cx + 2, cy + 2, 3, 2)
        rect(INK, cx + 8, cy + 2, 11, 1)
        rect('#8a93a6', cx + 8, cy + 4, 9, 1)
        rect('#8a93a6', cx + 1, cy + 7, 19, 1)
        rect('#8a93a6', cx + 1, cy + 9, 14, 1)
        // and a tick on the phone's screen
        rect('#3ecf6b', Math.round(p.x) + (p.dir > 0 ? 7 : 0), top + 2, 1, 2)
      }
    }
  }
}

// only while it can be seen: its layer on screen, its card not scrolled away
function showing() {
  const el = canvas.value
  if (!el || document.hidden || el.closest('.layer')?.hasAttribute('inert')) return false
  const box = el.getBoundingClientRect()
  return box.right > 0 && box.left < window.innerWidth
}

function frame(now) {
  raf = requestAnimationFrame(frame)
  if (!ctx || !showing()) {
    last = now
    return
  }
  const dt = Math.max(0, Math.min(now - last, 50)) / 1000
  last = now
  update(dt, now)
  draw(now)
}

onMounted(() => {
  layout()
  observer = new ResizeObserver(() => {
    layout()
    if (ctx) draw(performance.now())
  })
  observer.observe(canvas.value)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // a still picture instead (re-posed on every layout)
    still = true
    poseStill()
    if (ctx) draw(performance.now())
    return
  }
  last = performance.now()
  raf = requestAnimationFrame(frame)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  observer?.disconnect()
})
</script>

<template>
  <canvas
    ref="canvas"
    class="museum"
    role="img"
    aria-label="visitors in a gallery point their phones at paintings; the phone scans a painting and shows a card about it"
  ></canvas>
</template>

<style scoped>
.museum {
  display: block;
  width: 100%;
}
</style>
