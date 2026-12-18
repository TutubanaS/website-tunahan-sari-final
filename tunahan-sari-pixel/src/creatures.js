// Creatures that react to the pointer, drawn on a canvas inside a sea layer:
//   school  many small fish that swim together and flee from the pointer
//   subs    a few submarines that follow the pointer, with long headlight
//           beams that anything in front of them cuts off, and a few fish
//   deep    jellyfish that drift away from the pointer, plankton that lights
//           up near it, and an anglerfish that slowly swims after it
//   floor   crabs on the sand that run from the pointer, and a diver who
//           walks towards it and jumps
//   ships   the home screen's sea: wavelets that the pointer blows away like
//           wind, and boats that sail away from it
//
// Nothing drawn here may ever cover text: the layer's text column, the menu
// and the name are kept clear. That must not look like an invisible wall,
// so it is done in two layers:
//   1. steerClear: every creature starts turning away from the text long
//      before it gets there and sweeps round it, so its path never leads up
//      to the text in the first place; anything that waits near the pointer
//      waits well away from the text.
//   2. keepOut (and a clip on every frame): the hard guarantee underneath,
//      which should almost never have to do anything.
//
// Plain JS on purpose, like particles.js: the per-frame loop must never touch
// Vue reactivity. CreatureCanvas.vue only mounts, starts, stops and destroys.

import {
  ANGLER,
  BOAT_LAMP,
  BOAT_LIGHTS,
  BOAT_PALETTES,
  BUBBLE,
  CRAB_FRAMES,
  CRAB_PALETTE,
  DIVER_JUMP,
  DIVER_PALETTE,
  DIVER_STAND,
  DIVER_WALK,
  JELLY,
  JELLY_PULSE,
  LONG_FISH,
  LONG_FISH_FLICK,
  SAILBOAT,
  SMALL_FISH,
  SMALL_FISH_FLICK,
  STEAMER,
  SUBMARINE_FRAMES,
  SUB_LAMP,
  SUB_PALETTES,
  SUB_SCREW,
  TALL_FISH,
  TALL_FISH_FLICK,
  WAVELETS,
  spriteSize,
} from './sprites.js'

// ---------- drawing pixel sprites on a canvas ----------

// a sprite as horizontal runs of pixels, ready for fillRect:
// `runs` are the body pixels (X), `light` the white ones (_), `dark` the
// dark ones (o)
function runsOf(map) {
  const { cols, rows } = spriteSize(map)
  const find = (re) => {
    const runs = []
    map.forEach((row, y) => {
      for (const m of row.matchAll(re)) runs.push({ x: m.index, y, w: m[0].length })
    })
    return runs
  }
  return { runs: find(/X+/g), light: find(/_+/g), dark: find(/o+/g), cols, rows }
}

function fillRuns(ctx, runs, sprite, left, top, px, flip) {
  for (const r of runs) {
    const rx = flip ? sprite.cols - r.x - r.w : r.x
    ctx.fillRect(left + rx * px, top + r.y * px, r.w * px, px)
  }
}

// (x, y) is the sprite's centre; `flip` mirrors it so it faces right.
// The body is drawn in the current fill colour. Pass `light` and `dark`
// (colours) to also draw the sprite's white and dark pixels.
function drawSprite(ctx, sprite, x, y, px, flip, light, dark) {
  const left = Math.round(x - (sprite.cols * px) / 2)
  const top = Math.round(y - (sprite.rows * px) / 2)
  fillRuns(ctx, sprite.runs, sprite, left, top, px, flip)
  const body = ctx.fillStyle
  if (light && sprite.light.length) {
    ctx.fillStyle = light
    fillRuns(ctx, sprite.light, sprite, left, top, px, flip)
  }
  if (dark && sprite.dark.length) {
    ctx.fillStyle = dark
    fillRuns(ctx, sprite.dark, sprite, left, top, px, flip)
  }
  ctx.fillStyle = body
}

// the kinds of fish in the school: two frames each, how common they are, and
// how fast they cruise compared to the small ones
const FISH_KINDS = [
  { frames: [runsOf(SMALL_FISH), runsOf(SMALL_FISH_FLICK)], share: 0.68, pace: 1 },
  { frames: [runsOf(TALL_FISH), runsOf(TALL_FISH_FLICK)], share: 0.2, pace: 0.7 },
  { frames: [runsOf(LONG_FISH), runsOf(LONG_FISH_FLICK)], share: 0.12, pace: 1.6 },
]
const BUB = runsOf(BUBBLE)
const JELLY_A = runsOf(JELLY)
const JELLY_B = runsOf(JELLY_PULSE)
const ANGLER_S = runsOf(ANGLER)

// A sprite in several colours: `palette` maps each pixel character to its
// colour. One list of runs per colour, drawn in palette order.
function paletteSprite(map, palette) {
  const { cols, rows } = spriteSize(map)
  const layers = Object.entries(palette).map(([ch, colour]) => {
    const runs = []
    map.forEach((row, y) => {
      for (const m of row.matchAll(new RegExp(`${ch}+`, 'g'))) runs.push({ x: m.index, y, w: m[0].length })
    })
    return { colour, runs }
  })
  return { layers, cols, rows }
}

// (x, y) is the sprite's centre; `flip` mirrors it
function drawPalette(ctx, sprite, x, y, px, flip) {
  const left = Math.round(x - (sprite.cols * px) / 2)
  const top = Math.round(y - (sprite.rows * px) / 2)
  for (const layer of sprite.layers) {
    ctx.fillStyle = layer.colour
    fillRuns(ctx, layer.runs, sprite, left, top, px, flip)
  }
}

// The boats on the home sea. Each kind comes in one or more colour schemes,
// each with a day and a night drawing; `lights` are where its lamps are.
const boat = (map, palettes, lights) => palettes.map((p) => ({ day: paletteSprite(map, p.day), night: paletteSprite(map, p.night), cols: Math.max(...map.map((r) => r.length)), rows: map.length, lights }))
const SAILS = boat(SAILBOAT, BOAT_PALETTES.sail, BOAT_LIGHTS.sail)
const STEAMS = boat(STEAMER, BOAT_PALETTES.steam, BOAT_LIGHTS.steam)

// SUBS[boat][frame]: every boat in its own colours, propeller upright / edge-on
const SUBS = SUB_PALETTES.map((palette) => SUBMARINE_FRAMES.map((map) => paletteSprite(map, palette)))
const SUB = SUBS[0][0] // for its size

// CRABS[claws][legs], and the diver's poses
const CRABS = CRAB_FRAMES.map((byLegs) => byLegs.map((map) => paletteSprite(map, CRAB_PALETTE)))
const CRAB_SIZE = CRABS[0][0]
const DIVER_WALKING = DIVER_WALK.map((map) => paletteSprite(map, DIVER_PALETTE))
const DIVER_STANDING = paletteSprite(DIVER_STAND, DIVER_PALETTE)
const DIVER_JUMPING = paletteSprite(DIVER_JUMP, DIVER_PALETTE)
const DIVER_SIZE = DIVER_STANDING

// ---------- shared: canvas size, pointer, text column, loop ----------

// On a small screen the postcards take most of the layer, and some of what
// is left between them, the name, the menu and the edges of the screen is
// strips too thin for a creature: one squeezed in there shows as a sliver,
// cut off by walls that cannot be seen. So those strips are closed: a wall
// that nearly reaches an edge of the layer is taken to reach it, and a thin
// gap between two walls becomes wall. What stays open is water a creature
// fits in.
const THIN = 40
function sealed(walls, W, H) {
  const out = walls.map((b) => ({
    left: b.left < THIN ? Math.min(b.left, 0) : b.left,
    right: W - b.right < THIN ? Math.max(b.right, W) : b.right,
    top: b.top < THIN ? Math.min(b.top, 0) : b.top,
    bottom: H - b.bottom < THIN ? Math.max(b.bottom, H) : b.bottom,
  }))
  const n = out.length
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = out[i]
      const b = out[j]
      // b under a, with a thin strip between them
      const left = Math.max(a.left, b.left)
      const right = Math.min(a.right, b.right)
      if (b.top - a.bottom > 0 && b.top - a.bottom < THIN && right > left) out.push({ left, right, top: a.bottom, bottom: b.top })
      // b beside a, the same
      const top = Math.max(a.top, b.top)
      const bottom = Math.min(a.bottom, b.bottom)
      if (b.left - a.right > 0 && b.left - a.right < THIN && bottom > top) out.push({ left: a.right, right: b.left, top, bottom })
    }
  }
  return out
}

function createStage(canvas, { setup, update, draw, swims = false }) {
  const ctx = canvas.getContext('2d')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const layer = canvas.closest('.layer')
  const state = {
    W: 0,
    H: 0,
    px: 4, // size of one sprite pixel
    small: false, // a phone, upright or on its side (the compact layout of App.vue)
    // On an upright phone the postcards take the layer from the name down,
    // and the open water is one band: from under the lowest card to the menu
    // ({ top, bottom }; null on any other screen). Creatures live in it.
    band: null,
    floor: 56, // height of the sea floor, from the layer's --floor
    seaY: 0, // where the sea starts on the home screen, from --sea-y
    light: '#ffffff', // the white of sails and foam, from --light
    eye: '#ffffff', // for eyes on ink-coloured creatures: always unlike the ink
    night: false, // true under the night sky, from --night
    seaBands: [], // the home sea's four bands of colour, far to near
    seaLight: '#7fdcfa', // wave crests, from --sea-light
    seaDark: '#1596da', // wave troughs and reflections, from --sea-dark
    pointer: { x: 0, y: 0, active: false }, // in canvas coordinates
    textBox: null, // the layer's postcard (the one nearest the middle), in canvas coordinates (or null)
    sunBox: null, // the sun's reflection on the home sea (or null)
    walls: [], // every box creatures must stay out of: postcards, menu, name, logo fish

    // The heights swimming creatures keep between: the layer less a margin
    // at its top and bottom, or, on an upright phone, the band.
    span(top, bottom) {
      if (!state.band) return [top, state.H - bottom]
      const mid = (state.band.top + state.band.bottom) / 2
      return [Math.min(mid, state.band.top + 12), Math.max(mid, state.band.bottom - 12)]
    },
    // whether a creature that needs this much height (and a little room
    // above and below it) has anywhere to be
    fits(tall) {
      return !state.band || state.band.bottom - state.band.top >= tall + 12
    },

    // true if (x, y) is inside any wall grown by the given padding
    inText(x, y, padX = 0, padY = padX) {
      return state.walls.some((b) => x > b.left - padX && x < b.right + padX && y > b.top - padY && y < b.bottom + padY)
    },

    // Steering round the text. Returns the acceleration to add to `o`
    // (anything with x, y, vx, vy). Within `margin` of a wall it is pushed
    // away, gently at the edge of the margin and firmly close in; and if it
    // is heading towards the wall, that inward motion is turned into motion
    // along it, so it curves round the text instead of running up to it.
    steerClear(o, margin, strength) {
      // (in the band of a phone the two walls are near wherever you are: they
      // are only felt close up, or everything would line up along the middle)
      if (state.band) margin = Math.min(margin, (state.band.bottom - state.band.top) * 0.4)
      let ax = 0
      let ay = 0
      const vx = o.vx || 0
      const vy = o.vy || 0
      for (const b of state.walls) {
        // the nearest point of the wall, and the direction away from it
        const cx = Math.max(b.left, Math.min(b.right, o.x))
        const cy = Math.max(b.top, Math.min(b.bottom, o.y))
        let nx = o.x - cx
        let ny = o.y - cy
        let d = Math.hypot(nx, ny)
        if (d >= margin) continue
        if (d < 0.01) {
          // inside it: straight out through the nearest side
          const out = [
            [o.x - b.left, -1, 0],
            [b.right - o.x, 1, 0],
            [o.y - b.top, 0, -1],
            [b.bottom - o.y, 0, 1],
          ].sort((p, q) => p[0] - q[0])[0]
          nx = out[1]
          ny = out[2]
          d = 0
        } else {
          nx /= d
          ny /= d
        }
        const near = 1 - d / margin
        ax += nx * strength * near * near
        ay += ny * strength * near * near
        const inward = -(vx * nx + vy * ny)
        if (inward > 0) {
          // sideways along the wall, the way it is already drifting; if it is
          // coming in dead straight, towards the nearer end of that side
          const tx = -ny
          const ty = nx
          const along = vx * tx + vy * ty
          const midX = (b.left + b.right) / 2
          const midY = (b.top + b.bottom) / 2
          const side = Math.abs(along) > 0.05 ? Math.sign(along) : Math.sign((o.x - midX) * tx + (o.y - midY) * ty) || 1
          ax += (tx * side * 0.7 + nx * 0.6) * inward * near
          ay += (ty * side * 0.7 + ny * 0.6) * inward * near
        }
      }
      return { ax, ay }
    },

    // How far a beam can shine from (x, y) in direction `fwd` (+1 right, -1
    // left) before it would reach text, given how tall the beam gets.
    clearAhead(x, y, fwd, tall) {
      let reach = Infinity
      for (const b of state.walls) {
        if (y < b.top - tall || y > b.bottom + tall) continue
        const dist = fwd > 0 ? b.left - x : x - b.right
        if (dist > -1) reach = Math.min(reach, Math.max(0, dist))
      }
      return reach
    },

    // The hard rule: if `o` (anything with x, y, vx, vy) is inside a wall
    // grown by its half-size, move it to the nearest edge it can actually
    // stand at and stop it moving further in. Returns true if it had to be
    // moved.
    keepOut(o, padX, padY = padX) {
      let moved = false
      // twice, in case leaving one wall pushed it into another
      for (let pass = 0; pass < 2; pass++) {
        for (const b of state.walls) {
          if (!(o.x > b.left - padX && o.x < b.right + padX && o.y > b.top - padY && o.y < b.bottom + padY)) continue
          const exits = [
            { x: b.left - padX, y: o.y, ok: b.left - padX > padX * 0.5, axis: 'x', sign: -1 },
            { x: b.right + padX, y: o.y, ok: b.right + padX < state.W - padX * 0.5, axis: 'x', sign: 1 },
            { x: o.x, y: b.top - padY, ok: b.top - padY > padY * 0.5, axis: 'y', sign: -1 },
            { x: o.x, y: b.bottom + padY, ok: b.bottom + padY < state.H - padY * 0.5, axis: 'y', sign: 1 },
          ]
          const usable = exits.filter((e) => e.ok)
          const dist = (e) => Math.abs(e.x - o.x) + Math.abs(e.y - o.y)
          const exit = (usable.length ? usable : exits).reduce((best, e) => (dist(e) < dist(best) ? e : best))
          o.x = exit.x
          o.y = exit.y
          const v = exit.axis === 'x' ? 'vx' : 'vy'
          if (o[v] !== undefined && Math.sign(o[v]) !== exit.sign) o[v] = 0
          moved = true
        }
      }
      return moved
    },
  }
  const client = { x: 0, y: 0, active: false }
  let raf = 0
  let last = 0
  let running = false

  // The layer moves while the camera dives, so positions that come from the
  // page (pointer, text column) are converted every frame.
  function measure() {
    const box = canvas.getBoundingClientRect()
    state.pointer.x = client.x - box.left
    state.pointer.y = client.y - box.top
    state.pointer.active = client.active
    const local = (el) => {
      const r = el?.getBoundingClientRect()
      return r && r.width ? { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top } : null
    }
    // The layer's postcards. There can be several side by side, in a row
    // that scrolls; the ones on screen (even partly) are all walls, and so
    // is the note under the row.
    // On a phone the gap between the row and its note is too thin to swim in
    // (a creature there would show only as a sliver between two cards), so
    // there the note's wall reaches up to the row.
    const note = local(layer?.querySelector('.layer-note'))
    const rowBox = local(layer?.querySelector('.cards-row'))
    if (state.small && note && rowBox) note.top = Math.min(note.top, rowBox.bottom)
    const cards = [...(layer?.querySelectorAll('.layer-content') ?? [])].map(local).concat(note).filter((b) => b && b.right > 0 && b.left < state.W)
    const mid = state.W / 2
    const offCentre = (b) => Math.abs((b.left + b.right) / 2 - mid)
    state.textBox = cards.reduce((best, b) => (!best || offCentre(b) < offCentre(best) ? b : best), null)
    // A row of several cards has a card on each side of the middle one,
    // except at its two ends: there the place of the missing neighbour is
    // empty water. Creatures that moved in there would be pushed out again
    // the moment the row slides, so those places are walls all the time,
    // as if a card were always there.
    const row = layer?.querySelector('.cards--many .cards-row')
    const sample = row?.querySelector('.layer-content')
    const slots = []
    if (row && sample) {
      const r = local(row)
      const w = sample.getBoundingClientRect().width
      const pitch = w + (parseFloat(getComputedStyle(row).columnGap) || 0)
      for (const side of [-1, 1]) {
        const left = mid - w / 2 + side * pitch
        if (r && left < state.W && left + w > 0) slots.push({ left, right: left + w, top: r.top, bottom: r.bottom })
      }
    }
    state.sunBox = local(layer?.querySelector('.sun-path'))
    // the menu and the name are fixed on the page, but they are text too;
    // and the logo fish is kept clear as well, so nothing swims across it
    state.walls = [...cards, ...slots, local(document.querySelector('.stops')), local(document.querySelector('.name')), local(document.querySelector('.swimmer'))].filter(Boolean)
    state.band = null
    if (state.W <= 600 && cards.length) {
      // An upright phone. The cards run from under the name down, nearly as
      // wide as the screen, and the menu is a row along the bottom: the open
      // water is the band between the lowest card and the menu, and that is
      // all there is to know. Two walls, one above the band and one below it
      // (wider than the layer, so the only way out of either is into the
      // band). They stand still while the camera dives, unlike the menu and
      // the name, which would sweep across the band and throw everything in
      // it about.
      const under = cards.reduce((low, b) => Math.max(low, b.bottom), 0)
      const menu = document.querySelector('.stops')?.getBoundingClientRect()
      const menuRoom = menu && menu.top > window.innerHeight / 2 ? window.innerHeight - menu.top : 0
      state.band = { top: under, bottom: Math.max(under, state.H - menuRoom) }
      const wide = { left: -1e4, right: state.W + 1e4 }
      state.walls = [
        { ...wide, top: -1e4, bottom: state.band.top },
        { ...wide, top: state.band.bottom, bottom: state.H + 1e4 },
      ]
    } else if (state.small) state.walls = sealed(state.walls, state.W, state.H)
  }

  function paint() {
    ctx.clearRect(0, 0, state.W, state.H)
    // swimming creatures, and no water to speak of (a short phone, where the
    // cards reach down to the menu): nothing is drawn at all
    if (swims && !state.fits(THIN - 12)) return
    // A second lock on the text rule: besides keeping creatures out of the
    // walls, nothing at all is painted inside them (this also cuts off
    // things that are wider than a creature, like a headlight beam).
    // One clip per wall, each cutting that wall out of the whole canvas:
    // done in one path, two walls that overlap would cancel each other out.
    ctx.save()
    for (const b of state.walls) {
      ctx.beginPath()
      ctx.rect(0, 0, state.W, state.H)
      ctx.rect(b.left - 2, b.top - 2, b.right - b.left + 4, b.bottom - b.top + 4)
      ctx.clip('evenodd')
    }
    // colours are read every frame: the sky (and with it the ink and the
    // sea) can change while the page is open
    const css = getComputedStyle(canvas)
    state.light = css.getPropertyValue('--light').trim() || state.light
    state.seaLight = css.getPropertyValue('--sea-light').trim() || state.seaLight
    state.seaDark = css.getPropertyValue('--sea-dark').trim() || state.seaDark
    state.night = css.getPropertyValue('--night').trim() === '1'
    // the flat colours of the home sea, from the horizon towards the viewer
    state.seaBands = [css.getPropertyValue('--sea-far').trim(), css.getPropertyValue('--sea-mid').trim(), css.getPropertyValue('--paper').trim(), css.getPropertyValue('--sea-near').trim()]
    // an eye has to stand out from the body: white on dark ink, dark navy on
    // light ink (at night the ink is white)
    const [r, g, b] = css.color.match(/[\d.]+/g).map(Number)
    const inkIsLight = 0.2126 * r + 0.7152 * g + 0.0722 * b > 140
    state.eye = inkIsLight ? '#071a30' : state.light
    ctx.fillStyle = css.color // the layer's ink
    ctx.globalAlpha = 1
    draw(ctx, state, performance.now())
    ctx.restore()
  }

  function frame(now) {
    // Ask for the next frame first: if anything below throws, the animation
    // carries on with the next frame instead of stopping for good.
    raf = requestAnimationFrame(frame)
    // f = elapsed time in units of one 60fps frame. Never negative: the
    // first frame's timestamp can be slightly earlier than when the loop
    // was started, and a negative step runs everything backwards.
    const f = Math.max(0, Math.min(now - last, 50)) / 16.667
    last = now
    measure()
    update(state, f, now)
    paint()
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const box = canvas.getBoundingClientRect()
    state.W = Math.round(box.width)
    state.H = Math.round(box.height)
    state.px = state.W <= 900 ? 3 : 4
    state.small = state.W <= 600 || state.H <= 500
    const css = getComputedStyle(canvas)
    state.floor = parseFloat(css.getPropertyValue('--floor')) || 56
    state.seaY = ((parseFloat(css.getPropertyValue('--sea-y')) || 72) / 100) * state.H
    canvas.width = Math.round(state.W * dpr)
    canvas.height = Math.round(state.H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    measure()
    setup(state)
    paint()
  }

  function play() {
    cancelAnimationFrame(raf)
    raf = 0
    if (!running || reduce.matches || document.hidden) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const onMove = (e) => {
    client.x = e.clientX
    client.y = e.clientY
    client.active = true
  }
  const onRelease = (e) => {
    if (e.pointerType !== 'mouse') client.active = false
  }
  const onLeave = () => {
    client.active = false
  }

  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerdown', onMove)
  window.addEventListener('pointerup', onRelease)
  window.addEventListener('pointercancel', onRelease)
  window.addEventListener('blur', onLeave)
  document.documentElement.addEventListener('mouseleave', onLeave)
  document.addEventListener('visibilitychange', play)
  reduce.addEventListener('change', play)

  resize()

  return {
    // only the layer on screen animates
    setRunning(on) {
      running = on
      play()
    },
    destroy() {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      window.removeEventListener('pointerup', onRelease)
      window.removeEventListener('pointercancel', onRelease)
      window.removeEventListener('blur', onLeave)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('visibilitychange', play)
      reduce.removeEventListener('change', play)
    },
  }
}

// a random point in open water: inside the layer and outside the text column
function openWater(s, pad, top = 80, bottom = 70) {
  const [lo, hi] = s.span(top, bottom)
  let x = 0
  let y = 0
  for (let tries = 0; tries < 40; tries++) {
    x = pad + Math.random() * (s.W - pad * 2)
    y = lo + Math.random() * (hi - lo)
    if (!s.inText(x, y, pad)) break
  }
  const o = { x, y }
  s.keepOut(o, pad)
  return o
}

// bubbles shared by the submarines and the sea floor: they rise, wobble, and
// pop when they reach the text
function stepBubbles(bubbles, s, f, now, life) {
  for (const b of bubbles) {
    b.y -= 0.7 * f
    b.x += (b.drift + Math.sin((now - b.born) / 300) * 0.25) * f
  }
  // a bubble pops a little before it would reach text
  return bubbles.filter((b) => now - b.born < life && b.y > -10 && !s.inText(b.x, b.y, 26))
}

function drawBubbles(ctx, bubbles, s, now, life) {
  for (const b of bubbles) {
    ctx.globalAlpha = now - b.born > life * 0.75 ? 0.4 : 0.9
    drawSprite(ctx, BUB, b.x, b.y, Math.max(2, s.px - 1), false)
  }
  ctx.globalAlpha = 1
}

// ---------- school of fish ----------

const FLEE_RADIUS = 170

function createSchool(canvas) {
  let fish = []
  let fishFor = ''
  let bubbles = []
  let vents = [] // where columns of bubbles rise from the bottom

  // Two fish may never overlap, so none ever passes in front of or behind
  // another. Every fish has a box (half-width hw, half-height hh) and a move
  // is only made if the box stays clear of every other fish, with a small gap.
  const GAP = 3
  const hitsFish = (a, x, y) => fish.some((b) => b !== a && Math.abs(x - b.x) < a.hw + b.hw + GAP && Math.abs(y - b.y) < a.hh + b.hh + GAP)
  // a spot is free if it is inside the layer, clear of the other fish, and
  // clear of every text wall
  const isFree = (a, x, y, s) =>
    x > a.hw + 2 && x < s.W - a.hw - 2 && y > a.hh + 2 && y < s.H - a.hh - 2 && !hitsFish(a, x, y) && !s.inText(x, y, a.hw + 6, a.hh + 6)

  // A fish can find itself on top of text without having swum there: the
  // menu and the name stay put on the page while the layer scrolls into
  // place under them. Since it only ever moves into free water, it could
  // never leave. So it is lifted out to the nearest free spot.
  function rescue(a, s) {
    const out = { x: a.x, y: a.y }
    s.keepOut(out, a.hw + 8, a.hh + 8)
    if (isFree(a, out.x, out.y, s)) {
      a.x = out.x
      a.y = out.y
      return
    }
    // that spot is taken by another fish: look further out, in rings
    for (let r = 24; r <= 240; r += 24) {
      for (let k = 0; k < 12; k++) {
        const x = out.x + Math.cos((k / 12) * Math.PI * 2) * r
        const y = out.y + Math.sin((k / 12) * Math.PI * 2) * r
        if (isFree(a, x, y, s)) {
          a.x = x
          a.y = y
          return
        }
      }
    }
  }

  function setup(s) {
    // bubble vents: a few spots along the bottom, outside the text column
    vents = [0.07, 0.21, 0.8, 0.93]
      .map((at) => ({ x: s.W * at, next: 0 }))
      .filter((v) => !s.inText(v.x, s.H - 40, 20, 400))

    // a new school whenever the water changes size: old positions could
    // overlap each other or the text in the new layout
    const key = `${s.W}x${s.H}x${s.px}`
    if (key === fishFor) return
    fishFor = key
    // (on an upright phone they share one band of water: a small school)
    const count = s.band ? 7 : Math.max(12, Math.min(44, Math.round((s.W * s.H) / 30000)))
    const [lo, hi] = s.span(90, 70)
    fish = []
    for (let i = 0; i < count; i++) {
      const roll = Math.random()
      const kind = roll < FISH_KINDS[0].share ? FISH_KINDS[0] : roll < FISH_KINDS[0].share + FISH_KINDS[1].share ? FISH_KINDS[1] : FISH_KINDS[2]
      const cruise = (0.5 + Math.random() * 0.6) * kind.pace
      const dir = Math.random() < 0.5 ? -1 : 1
      // far fish are smaller and paler
      const far = Math.random() < 0.35
      const px = far ? s.px - 1 : s.px
      const a = {
        kind,
        x: 0,
        y: 0,
        hw: (kind.frames[0].cols * px) / 2,
        hh: (kind.frames[0].rows * px) / 2,
        vx: dir * cruise,
        vy: 0,
        cruise,
        panic: 0,
        faceRight: dir > 0,
        phase: Math.random() * 1000,
        far,
      }
      // find it a free spot; if the water is too crowded, do without this one
      for (let tries = 0; tries < 80; tries++) {
        const x = 40 + Math.random() * (s.W - 80)
        const y = lo + Math.random() * (hi - lo)
        if (isFree(a, x, y, s)) {
          a.x = x
          a.y = y
          fish.push(a)
          break
        }
      }
    }
  }

  function update(s, f, now) {
    const p = s.pointer

    for (const v of vents) {
      if (now < v.next) continue
      v.next = now + 500 + Math.random() * 1300
      bubbles.push({ x: v.x + (Math.random() - 0.5) * 14, y: s.H - 20, born: now, drift: (Math.random() - 0.5) * 0.2 })
    }
    bubbles = stepBubbles(bubbles, s, f, now, 9000)

    const [lo, hi] = s.span(80, 60)
    for (const a of fish) {
      if (s.inText(a.x, a.y, a.hw + 6, a.hh + 6)) rescue(a, s)

      let ax = (Math.random() - 0.5) * 0.05
      let ay = (Math.random() - 0.5) * 0.03

      // swim with the neighbours: match their heading, drift towards them,
      // and steer away well before touching
      let n = 0
      let avx = 0
      let avy = 0
      let cx = 0
      let cy = 0
      for (const b of fish) {
        if (a === b) continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d = Math.hypot(dx, dy)
        if (d > 95) continue
        n++
        avx += b.vx
        avy += b.vy
        cx += dx
        cy += dy
        const room = a.hw + b.hw + 14
        if (d < room && d > 0.01) {
          const push = (1 - d / room) * 0.22
          ax -= (dx / d) * push
          ay -= (dy / d) * push
        }
      }
      if (n) {
        ax += (avx / n - a.vx) * 0.02 + (cx / n) * 0.0004
        ay += (avy / n - a.vy) * 0.02 + (cy / n) * 0.0004
      }

      // stay in the layer
      if (a.x < 50) ax += 0.08
      if (a.x > s.W - 50) ax -= 0.08
      if (a.y < lo) ay += 0.06
      if (a.y > hi) ay -= 0.06

      // sweep round the text: start turning a long way off, so the school
      // flows past it and never runs up against it
      const clear = s.steerClear(a, a.hw + 120, 0.9)
      ax += clear.ax
      ay += clear.ay

      // flee from the pointer
      if (p.active) {
        const dx = a.x - p.x
        const dy = a.y - p.y
        const d = Math.hypot(dx, dy)
        if (d < FLEE_RADIUS && d > 0.01) {
          const fear = 1 - d / FLEE_RADIUS
          ax += (dx / d) * fear * 1.5
          ay += (dy / d) * fear * 1.5
          a.panic = Math.max(a.panic, fear)
        }
      }

      a.vx += ax * f
      a.vy += ay * f
      a.vy *= Math.pow(0.97, f) // fish mostly swim level
      a.panic *= Math.pow(0.965, f)

      // never stop, and only go fast when scared
      const speed = Math.hypot(a.vx, a.vy) || 0.001
      const max = a.cruise + a.panic * 5.5
      const min = a.cruise * 0.7
      const want = Math.max(min, Math.min(max, speed))
      a.vx *= want / speed
      a.vy *= want / speed

      // Move only into free water. Every fish starts on a free spot and moves
      // one at a time, so no two ever overlap and none ever enters the text.
      // If the way is blocked it slides along the obstacle, or turns back.
      const nx = a.x + a.vx * f
      const ny = a.y + a.vy * f
      if (isFree(a, nx, ny, s)) {
        a.x = nx
        a.y = ny
      } else if (isFree(a, nx, a.y, s)) {
        a.x = nx
        a.vy *= -0.4
      } else if (isFree(a, a.x, ny, s)) {
        a.y = ny
        a.vx *= -0.4
      } else {
        a.vx *= -0.5
        a.vy *= -0.5
      }
      if (Math.abs(a.vx) > 0.15) a.faceRight = a.vx > 0
    }
  }

  function draw(ctx, s, now) {
    drawBubbles(ctx, bubbles, s, now, 9000)
    for (const a of fish) {
      // tail flick, quicker when scared
      const beat = a.panic > 0.15 ? 90 : 260
      const sprite = a.kind.frames[Math.floor((now + a.phase) / beat) % 2]
      ctx.globalAlpha = a.far ? 0.5 : 1
      drawSprite(ctx, sprite, a.x, a.y, a.far ? s.px - 1 : s.px, a.faceRight, s.eye)
    }
  }

  return createStage(canvas, { setup, update, draw, swims: true })
}

// ---------- submarines ----------

const BUBBLE_LIFE = 2600
const WASH_LIFE = 750 // how long a puff of propeller wash lasts

// The headlight beam. It is worked out as a fan of rays from the lamp: each
// ray runs until it meets something (another submarine, a fish), which leaves
// a shadow behind that thing.
const BEAM_STEPS = 115 // how far it shines, in sprite pixels
const BEAM_RAYS = 26 // how finely shadows are resolved across the beam
const BEAM_BASE = 1.5 // half the beam's height at the lamp, in sprite pixels
const BEAM_SPREAD = 0.2 // how much taller it gets per pixel of distance

function createSubs(canvas) {
  let subs = []
  let fish = []
  let bubbles = []
  let wash = [] // water thrown back by the propellers

  // where each submarine waits around the pointer, so they don't pile up
  // (in sprite pixels, scaled by px), and how eagerly it follows
  const SLOTS = [
    { ox: -62, oy: -28, speed: 3.2, pull: 0.035 },
    { ox: 66, oy: 14, speed: 2.4, pull: 0.026 },
    { ox: -22, oy: 54, speed: 1.9, pull: 0.02 },
  ]
  // where they idle when there is no pointer, as fractions of the layer
  const HOMES = [
    [0.16, 0.55],
    [0.84, 0.42],
    [0.5, 0.9],
  ]

  function setup(s) {
    // (an upright phone has one band of open water: one boat patrols it)
    const count = s.band ? 1 : s.W <= 600 ? 2 : 3
    const padX = SUB.cols * s.px * 0.5 + 8
    const padY = SUB.rows * s.px * 0.5 + 8
    subs = SLOTS.slice(0, count).map((slot, i) => {
      const old = subs[i]
      const home = { x: s.W * HOMES[i][0], y: s.H * HOMES[i][1] }
      s.keepOut(home, padX, padY)
      return {
        ...slot,
        frames: SUBS[i % SUBS.length],
        hx: home.x,
        hy: home.y,
        x: old?.x ?? home.x,
        y: old?.y ?? home.y,
        vx: 0,
        vy: 0,
        faceRight: old?.faceRight ?? i === 0,
        nextBubble: 0,
        phase: i * 2.1,
        spin: 0, // how far the propeller has turned
      }
    })

    // a few fish that live among the boats (on a phone only where the band
    // is tall enough for them to get out of the boat's way)
    const shoal = s.band ? (s.fits(130) ? 3 : 0) : s.W <= 600 ? 4 : 8
    if (fish.length !== shoal) {
      fish = Array.from({ length: shoal }, (_, i) => {
        const kind = FISH_KINDS[i % 4 === 3 ? 1 : 0] // mostly small ones, the odd tall one
        const cruise = (0.45 + Math.random() * 0.5) * kind.pace
        const dir = Math.random() < 0.5 ? -1 : 1
        return {
          kind,
          ...openWater(s, 60, 90, 90),
          hw: (kind.frames[0].cols * s.px) / 2,
          hh: (kind.frames[0].rows * s.px) / 2,
          vx: dir * cruise,
          vy: 0,
          cruise,
          panic: 0,
          faceRight: dir > 0,
          phase: Math.random() * 1000,
        }
      })
    }
    bubbles = []
    wash = []
  }

  // a point on the sprite (in sprite pixels) as a place on the canvas
  const onBoat = (a, at, px) => {
    const fwd = a.faceRight ? 1 : -1
    return { x: a.x - fwd * (at.x + 0.5 - SUB.cols / 2) * px, y: a.y + (at.y + 0.5 - SUB.rows / 2) * px }
  }

  function updateFish(s, f) {
    const p = s.pointer
    const [lo, hi] = s.span(80, 110)
    for (const a of fish) {
      let ax = (Math.random() - 0.5) * 0.05
      let ay = (Math.random() - 0.5) * 0.03

      // keep a little apart from each other, and well out of the boats' way
      for (const b of fish) {
        if (a === b) continue
        const dx = a.x - b.x
        const dy = a.y - b.y
        const d = Math.hypot(dx, dy)
        const room = a.hw + b.hw + 26
        if (d < room && d > 0.01) {
          ax += (dx / d) * (1 - d / room) * 0.3
          ay += (dy / d) * (1 - d / room) * 0.3
        }
      }
      for (const b of subs) {
        const dx = a.x - b.x
        const dy = a.y - b.y
        const d = Math.hypot(dx, dy)
        const room = SUB.cols * s.px * 0.5 + a.hw + 40
        if (d < room && d > 0.01) {
          const close = 1 - d / room
          ax += (dx / d) * close * 0.9
          ay += (dy / d) * close * 0.9
          a.panic = Math.max(a.panic, close * 0.6)
        }
      }

      // stay in the layer, and sweep round the text
      if (a.x < 50) ax += 0.08
      if (a.x > s.W - 50) ax -= 0.08
      if (a.y < lo) ay += 0.06
      if (a.y > hi) ay -= 0.06
      const clear = s.steerClear(a, a.hw + 120, 0.9)
      ax += clear.ax
      ay += clear.ay

      // shy of the pointer, like the school upstairs
      if (p.active) {
        const dx = a.x - p.x
        const dy = a.y - p.y
        const d = Math.hypot(dx, dy)
        if (d < 150 && d > 0.01) {
          const fear = 1 - d / 150
          ax += (dx / d) * fear * 1.3
          ay += (dy / d) * fear * 1.3
          a.panic = Math.max(a.panic, fear)
        }
      }

      a.vx += ax * f
      a.vy += ay * f
      a.vy *= Math.pow(0.97, f)
      a.panic *= Math.pow(0.965, f)
      const speed = Math.hypot(a.vx, a.vy) || 0.001
      const want = Math.max(a.cruise * 0.7, Math.min(a.cruise + a.panic * 4.5, speed))
      a.vx *= want / speed
      a.vy *= want / speed
      a.x = Math.max(a.hw + 2, Math.min(s.W - a.hw - 2, a.x + a.vx * f))
      a.y = Math.max(a.hh + 2, Math.min(s.H - a.hh - 2, a.y + a.vy * f))
      s.keepOut(a, a.hw + 6, a.hh + 6)
      if (Math.abs(a.vx) > 0.15) a.faceRight = a.vx > 0
    }
  }

  function update(s, f, now) {
    const p = s.pointer
    const padX = SUB.cols * s.px * 0.5 + 8
    const padY = SUB.rows * s.px * 0.5 + 8

    for (const a of subs) {
      const beforeX = a.vx
      const beforeY = a.vy
      if (s.band) {
        // An upright phone: the boat patrols the band of open water under
        // the postcards from end to end, level, and comes to a finger that
        // is down. Where the band is too low for a boat, there is none.
        a.away = !s.fits(SUB.rows * s.px + 8)
        if (a.away) continue
        const goal = p.active ? p.x : s.W / 2 + Math.cos(now / 5200 + a.phase) * (s.W / 2 - padX)
        const want = Math.max(-1.6, Math.min(1.6, (Math.max(padX, Math.min(s.W - padX, goal)) - a.x) * a.pull))
        a.vx += (want - a.vx) * 0.045 * f
        a.vy = 0
        a.x += a.vx * f
        a.y = (s.band.top + s.band.bottom) / 2 + Math.sin(now / 1900 + a.phase) * 2
        if (Math.abs(a.vx) > 0.2) a.faceRight = a.vx > 0
      } else {
      // target: its slot beside the pointer, or a slow drift around home.
      // If the pointer is over the text, the target is moved well away from
      // it, so the boat waits at a distance instead of pressing up to it.
      const target = p.active
        ? { x: p.x + a.ox * s.px, y: p.y + a.oy * s.px }
        : { x: a.hx + Math.cos(now / 2600 + a.phase) * 40, y: a.hy + Math.sin(now / 1900 + a.phase) * 14 }
      // and never off the screen, however near the edge the pointer is
      target.x = Math.max(padX, Math.min(s.W - padX, target.x))
      target.y = Math.max(padY + 20, Math.min(s.H - padY, target.y))
      s.keepOut(target, padX + 90, padY + 70)

      let wantX = (target.x - a.x) * a.pull
      let wantY = (target.y - a.y) * a.pull
      const want = Math.hypot(wantX, wantY)
      if (want > a.speed) {
        wantX *= a.speed / want
        wantY *= a.speed / want
      }
      // heavy boats: they pick up and lose speed slowly
      a.vx += (wantX - a.vx) * 0.045 * f
      a.vy += (wantY - a.vy) * 0.045 * f

      // keep well clear of each other: they start easing apart at more than
      // two boat-lengths, and push hard when closer
      for (const b of subs) {
        if (a === b) continue
        const dx = a.x - b.x
        const dy = a.y - b.y
        const d = Math.hypot(dx, dy)
        const room = SUB.cols * s.px * 2.2
        if (d < room && d > 0.01) {
          const close = 1 - d / room
          a.vx += (dx / d) * close * close * 0.9 * f
          a.vy += (dy / d) * close * close * 0.9 * f
        }
      }

      // sweep round the text instead of running up to it
      const clear = s.steerClear(a, padX + 130, 0.5)
      a.vx += clear.ax * f
      a.vy += clear.ay * f

      a.x += a.vx * f
      a.y += a.vy * f
      s.keepOut(a, padX, padY) // the hard rule underneath: never inside the text
      if (Math.abs(a.vx) > 0.2) a.faceRight = a.vx > 0
      }

      // The engine. How hard it is working: its speed, plus a kick whenever
      // it is speeding up. That drives the propeller and the wash behind it.
      const speed = Math.hypot(a.vx, a.vy)
      const push = Math.hypot(a.vx - beforeX, a.vy - beforeY) / Math.max(f, 0.01)
      const power = Math.min(1, speed / 2.4 + push * 6)
      a.spin += (0.05 + power * 0.5) * f

      // wash: puffs of water thrown straight back from the propeller
      const fwd = a.faceRight ? 1 : -1
      const screw = onBoat(a, SUB_SCREW, s.px)
      const puffs = power * 1.6 * f
      for (let n = Math.floor(puffs) + (Math.random() < puffs % 1 ? 1 : 0); n > 0; n--) {
        wash.push({
          x: screw.x - fwd * s.px,
          y: screw.y + (Math.random() - 0.5) * 3 * s.px,
          vx: -fwd * (1.4 + power * 2.6) * (0.7 + Math.random() * 0.6) + a.vx * 0.3,
          vy: (Math.random() - 0.5) * 0.7,
          born: now,
          big: Math.random() < 0.4,
        })
      }

      // air from the conning tower, more of it when moving
      if (now > a.nextBubble) {
        a.nextBubble = now + (speed > 0.6 ? 420 : 1100) + Math.random() * 300
        bubbles.push({ x: a.x + fwd * 1 * s.px, y: a.y - (SUB.rows / 2 + 1) * s.px, born: now, drift: (Math.random() - 0.5) * 0.3 })
      }
    }

    updateFish(s, f)

    // the wash slows down and spreads as it trails away
    for (const w of wash) {
      w.x += w.vx * f
      w.y += w.vy * f
      w.vx *= Math.pow(0.95, f)
      w.vy *= Math.pow(0.97, f)
    }
    wash = wash.filter((w) => now - w.born < WASH_LIFE && !s.inText(w.x, w.y, 26))
    bubbles = stepBubbles(bubbles, s, f, now, BUBBLE_LIFE)
  }

  // One boat's headlight. `blockers` are the boxes of everything that can
  // stand in the light (the other boats and the fish).
  function drawBeam(ctx, s, a, blockers, now) {
    const px = s.px
    const fwd = a.faceRight ? 1 : -1
    const lamp = onBoat(a, SUB_LAMP, px)
    const base = BEAM_BASE * px
    // The beam never reaches the text: the whole beam is shortened to stop
    // short of it and still ends in its broken tip, so it is never sliced off.
    const tallest = base + BEAM_SPREAD * BEAM_STEPS * px
    const reach = s.clearAhead(lamp.x, lamp.y, fwd, tallest)
    const steps = Math.max(0, Math.min(BEAM_STEPS, Math.floor(reach / px) - 4))
    if (!steps) return

    // Ray r runs from the lamp along y = lamp.y + u * (base + spread * t),
    // where t is the distance ahead and u goes from -1 (top edge) to 1.
    // Find how far each ray gets before something is in its way.
    const hits = []
    for (let r = 0; r < BEAM_RAYS; r++) {
      const u = ((r + 0.5) / BEAM_RAYS) * 2 - 1
      let hit = Infinity
      for (const box of blockers) {
        // the stretch of the ray that is level with the blocker, in distance ahead
        const t1 = Math.max(0, fwd > 0 ? box.left - lamp.x : lamp.x - box.right)
        const t2 = fwd > 0 ? box.right - lamp.x : lamp.x - box.left
        if (t2 <= 0 || t1 >= hit) continue
        const y1 = lamp.y + u * (base + BEAM_SPREAD * t1)
        const y2 = lamp.y + u * (base + BEAM_SPREAD * t2)
        if (Math.max(y1, y2) < box.top || Math.min(y1, y2) > box.bottom) continue
        // where it comes level with the blocker's near face, or crosses its top or bottom
        let t = t1
        if (y1 < box.top || y1 > box.bottom) {
          const edge = y1 < box.top ? box.top : box.bottom
          t = ((edge - lamp.y) / u - base) / BEAM_SPREAD
        }
        hit = Math.min(hit, t)
      }
      hits.push(hit)
    }

    const flicker = Math.floor(now / 130 + a.phase * 7) % 11 === 0 ? 0.6 : 1
    ctx.fillStyle = s.light
    const core = [Math.floor(BEAM_RAYS / 3), Math.ceil((BEAM_RAYS * 2) / 3)] // the brighter middle
    for (let i = 0; i < steps; i++) {
      // the far end breaks up into every other step, then every fourth
      if (i > steps * 0.72 && i % 2) continue
      if (i > steps * 0.9 && i % 4) continue
      const t = (i + 0.5) * px
      const half = base + BEAM_SPREAD * t
      const cell = (half * 2) / BEAM_RAYS
      const x = Math.round(lamp.x + fwd * (i + 1) * px - (fwd < 0 ? px : 0))
      // one rectangle for each unbroken run of rays that still reach this far
      const run = (from, to, alpha) => {
        ctx.globalAlpha = alpha * flicker
        let start = -1
        for (let r = from; r <= to; r++) {
          const lit = r < to && hits[r] > t
          if (lit && start < 0) start = r
          if (!lit && start >= 0) {
            const top = Math.round(lamp.y - half + start * cell)
            ctx.fillRect(x, top, px, Math.max(1, Math.round(lamp.y - half + r * cell) - top))
            start = -1
          }
        }
      }
      run(0, BEAM_RAYS, 0.1)
      run(core[0], core[1], 0.12)
    }

    // where the light lands on something, that face is lit
    ctx.globalAlpha = 0.5 * flicker
    for (let r = 0; r < BEAM_RAYS; r++) {
      const t = hits[r]
      if (t === Infinity || t > steps * px) continue
      const u = ((r + 0.5) / BEAM_RAYS) * 2 - 1
      const half = base + BEAM_SPREAD * t
      const cell = Math.max(2, (half * 2) / BEAM_RAYS)
      ctx.fillRect(Math.round(lamp.x + fwd * t - (fwd < 0 ? px : 0)), Math.round(lamp.y + u * half - cell / 2), px, Math.ceil(cell))
    }

    // and a small glow around the lamp itself
    ctx.globalAlpha = 0.3 * flicker
    ctx.fillRect(Math.round(lamp.x - 2 * px), Math.round(lamp.y - 2 * px), 4 * px, 4 * px)
    ctx.globalAlpha = 1
  }

  function draw(ctx, s, now) {
    const ink = ctx.fillStyle
    const px = s.px
    drawBubbles(ctx, bubbles, s, now, BUBBLE_LIFE)

    // the wash: white specks that shrink and fade in three steps
    ctx.fillStyle = s.light
    for (const w of wash) {
      const age = (now - w.born) / WASH_LIFE
      ctx.globalAlpha = age < 0.35 ? 0.85 : age < 0.7 ? 0.5 : 0.25
      const size = (w.big && age < 0.5 ? 2 : 1) * Math.max(2, px - 1)
      ctx.fillRect(Math.round(w.x / 2) * 2, Math.round(w.y / 2) * 2, size, size)
    }
    ctx.globalAlpha = 1

    // the beams first, so the boats and fish are drawn in front of the light.
    // Everything that can stand in a beam, as a box (hulls a little slimmer
    // than the sprite, which has empty corners):
    const hullBox = (b) => ({ owner: b, left: b.x - SUB.cols * px * 0.46, right: b.x + SUB.cols * px * 0.46, top: b.y - SUB.rows * px * 0.2, bottom: b.y + SUB.rows * px * 0.42 })
    const fishBox = (b) => ({ owner: b, left: b.x - b.hw, right: b.x + b.hw, top: b.y - b.hh, bottom: b.y + b.hh })
    const afloat = subs.filter((a) => !a.away)
    const boxes = [...afloat.map(hullBox), ...fish.map(fishBox)]
    for (const a of afloat) drawBeam(ctx, s, a, boxes.filter((box) => box.owner !== a), now)

    ctx.fillStyle = ink
    for (const a of fish) {
      const beat = a.panic > 0.15 ? 90 : 260
      drawSprite(ctx, a.kind.frames[Math.floor((now + a.phase) / beat) % 2], a.x, a.y, px, a.faceRight, s.eye)
    }

    // the boats; the propeller's two frames alternate as it turns
    for (const a of afloat) drawPalette(ctx, a.frames[Math.abs(Math.floor(a.spin)) % 2], a.x, a.y, px, a.faceRight)
    ctx.globalAlpha = 1
    ctx.fillStyle = ink
  }

  return createStage(canvas, { setup, update, draw, swims: true })
}

// ---------- deep sea: jellyfish, glowing plankton, anglerfish ----------

// A soft round glow in pixels: a flat octagon (three overlapping bars) in the
// current fill colour. `rx`, `ry` are its half-sizes; the caller sets alpha.
function glowBlob(ctx, x, y, rx, ry) {
  const cut = 0.42 // how much the corners are cut off
  for (const [w, h] of [
    [rx, ry * (1 - cut)],
    [rx * (1 - cut * 0.5), ry * (1 - cut * 0.5)],
    [rx * (1 - cut), ry],
  ]) {
    ctx.fillRect(Math.round(x - w), Math.round(y - h), Math.round(w * 2), Math.round(h * 2))
  }
}

const GLOW_RADIUS = 190
// bioluminescence: the jellyfish each glow in one of these, the plankton in
// cyan; the anglerfish is a dark shape with a yellow lure
const JELLY_COLOURS = ['#ff8fd0', '#b79bff', '#7df0ff']
const PLANKTON = '#8ff7ff'
const ANGLER_BODY = '#04122e'
const LURE = '#fff27a'

function createDeep(canvas) {
  let jellies = []
  let plankton = []
  let angler = null

  function setup(s) {
    const count = s.W <= 600 ? 3 : 6
    if (jellies.length !== count) {
      jellies = Array.from({ length: count }, () => ({
        ...openWater(s, 40, 110, 110),
        vx: 0,
        vy: 0,
        phase: Math.random() * 2400,
        period: 2000 + Math.random() * 900, // one pulse of the bell
        colour: JELLY_COLOURS[Math.floor(Math.random() * JELLY_COLOURS.length)],
        far: Math.random() < 0.34,
        wasPulsing: false,
      }))
    }
    const dots = Math.max(30, Math.min(110, Math.round((s.W * s.H) / 12000)))
    if (plankton.length !== dots) {
      plankton = Array.from({ length: dots }, () => ({
        ...openWater(s, 6, 20, 20),
        vx: 0,
        vy: 0,
        glow: 0,
        twinkle: Math.random() * 1000,
        big: Math.random() < 0.25,
      }))
    }
    // the anglerfish starts in the left margin on wide screens, beside the
    // logo fish on narrow ones, and swims from there
    if (!angler) {
      const spot = s.W > 1200 ? { x: s.W * 0.25 - 140, y: s.H * 0.52 } : s.band ? { x: s.W * 0.2, y: (s.band.top + s.band.bottom) / 2 } : { x: s.W * 0.18, y: s.H * 0.2 }
      angler = { x: spot.x, y: spot.y, vx: 0, vy: 0, faceRight: false, goal: null, nextGoal: 0 }
    }
    angler.goal = null
    s.keepOut(angler, ANGLER_S.cols * s.px * 0.5 + 8, ANGLER_S.rows * s.px * 0.5 + 8)
  }

  function update(s, f, now) {
    const p = s.pointer

    const [lo, hi] = s.span(120, 120)
    for (const j of jellies) {
      // the bell squeezes once per period; each squeeze is a small push up
      // (a smaller one in the low band of water of a phone)
      const pulsing = ((now + j.phase) % j.period) / j.period < 0.28
      if (pulsing && !j.wasPulsing) j.vy -= s.band ? 0.5 : 1.1
      j.wasPulsing = pulsing
      j.vy += 0.012 * f // and it sinks slowly in between
      j.vx += (Math.random() - 0.5) * 0.02 * f

      // drift away from the pointer
      if (p.active) {
        const dx = j.x - p.x
        const dy = j.y - p.y
        const d = Math.hypot(dx, dy)
        if (d < 170 && d > 0.01) {
          const push = (1 - d / 170) * 0.22
          j.vx += (dx / d) * push * f
          j.vy += (dy / d) * push * f
        }
      }

      // in the band of a phone they are all at one height: they keep apart
      // sideways, or one would drift across another
      if (s.band) {
        const room = JELLY_A.cols * s.px + 18
        for (const k of jellies) {
          const dx = j.x - k.x
          if (k !== j && Math.abs(dx) < room) j.vx += (dx < 0 || (dx === 0 && j.phase < k.phase) ? -1 : 1) * (1 - Math.abs(dx) / room) * 0.09 * f
        }
      }

      // stay in the layer
      if (j.x < 60) j.vx += 0.03 * f
      if (j.x > s.W - 60) j.vx -= 0.03 * f
      if (j.y < lo) j.vy += 0.05 * f
      if (j.y > hi) j.vy -= 0.06 * f

      // drift round the text, never up against it
      const clear = s.steerClear(j, JELLY_A.cols * s.px * 0.5 + 110, 0.16)
      j.vx += clear.ax * f
      j.vy += clear.ay * f

      j.vx *= Math.pow(0.96, f)
      j.vy *= Math.pow(0.97, f)
      j.x += j.vx * f
      j.y += j.vy * f
      s.keepOut(j, JELLY_A.cols * s.px * 0.5 + 6, JELLY_A.rows * s.px * 0.5 + 6)
    }

    for (const d of plankton) {
      let near = 0
      if (p.active) {
        const dx = p.x - d.x
        const dy = p.y - d.y
        const dist = Math.hypot(dx, dy)
        if (dist < GLOW_RADIUS) {
          near = 1 - dist / GLOW_RADIUS
          // lit plankton swirls a little towards the light, but not when the
          // light is over the text: it would pile up along its edge
          if (!s.inText(p.x, p.y, 30)) {
            d.vx += (dx / (dist + 1)) * near * 0.02 * f
            d.vy += (dy / (dist + 1)) * near * 0.02 * f
          }
        }
      }
      // light up fast, fade slowly
      d.glow += (near - d.glow) * (near > d.glow ? 0.25 : 0.03) * f
      d.vx += (Math.random() - 0.5) * 0.01 * f
      d.vy += (Math.random() - 0.5) * 0.01 * f
      // and it drifts away from the text rather than gathering beside it
      const clear = s.steerClear(d, 46, 0.03)
      d.vx += clear.ax * f
      d.vy += clear.ay * f
      d.vx *= Math.pow(0.95, f)
      d.vy *= Math.pow(0.95, f)
      d.x += d.vx * f
      d.y += d.vy * f
      if (d.x < 0) d.x += s.W
      if (d.x > s.W) d.x -= s.W
      if (d.y < 0) d.y += s.H
      if (d.y > s.H) d.y -= s.H
      s.keepOut(d, 6)
    }

    updateAngler(s, f, now)
  }

  // The anglerfish prowls between random spots in open water. When there is
  // a pointer it is drawn to it like prey to its own lure: it swims after it,
  // slowly, and stops a little way off.
  function updateAngler(s, f, now) {
    const a = angler
    const p = s.pointer
    // In the band of water of a phone it could not pass a jellyfish without
    // swimming through it: it only comes where the band is tall enough.
    a.away = !s.fits(130)
    if (a.away) return
    const padX = ANGLER_S.cols * s.px * 0.5 + 8
    const padY = ANGLER_S.rows * s.px * 0.5 + 8

    let target
    let top = 0.55 // prowling speed
    if (p.active) {
      const dx = p.x - a.x
      const dy = p.y - a.y
      const d = Math.hypot(dx, dy) || 1
      const keep = 26 * s.px // how close it comes
      target = { x: p.x - (dx / d) * keep, y: p.y - (dy / d) * keep }
      top = 1.25
    } else {
      if (!a.goal || now > a.nextGoal || Math.hypot(a.goal.x - a.x, a.goal.y - a.y) < 30) {
        a.goal = openWater(s, padX, 110, 110)
        a.nextGoal = now + 7000 + Math.random() * 6000
      }
      target = { x: a.goal.x, y: a.goal.y }
    }
    // a target over the text is moved well away from it, so the fish waits
    // at a distance (in the band of a phone there is no distance to keep)
    if (s.band) s.keepOut(target, padX, padY)
    else s.keepOut(target, padX + 80, padY + 60)

    let wantX = (target.x - a.x) * 0.02
    let wantY = (target.y - a.y) * 0.02
    const want = Math.hypot(wantX, wantY)
    if (want > top) {
      wantX *= top / want
      wantY *= top / want
    }
    a.vx += (wantX - a.vx) * 0.05 * f
    a.vy += (wantY - a.vy) * 0.05 * f
    // and it swims round the text, not up to it
    const clear = s.steerClear(a, padX + 110, 0.3)
    a.vx += clear.ax * f
    a.vy += clear.ay * f
    a.x += a.vx * f
    a.y += a.vy * f + Math.sin(now / 900) * 0.06 * f // a slow bob as it swims
    s.keepOut(a, padX, padY) // the wall: never inside the text

    // face the way it swims; when hovering near the pointer, face the pointer
    if (Math.abs(a.vx) > 0.12) a.faceRight = a.vx > 0
    else if (p.active && Math.abs(p.x - a.x) > 20) a.faceRight = p.x > a.x
  }

  function draw(ctx, s, now) {
    const p = s.pointer
    const ink = ctx.fillStyle

    ctx.fillStyle = PLANKTON
    for (const d of plankton) {
      const size = d.big ? 3 : 2
      // a faint twinkle when dark, bright when lit
      const idle = 0.12 + 0.08 * Math.sin(now / 700 + d.twinkle)
      ctx.globalAlpha = Math.min(1, idle + d.glow * 0.95)
      ctx.fillRect(Math.round(d.x / 2) * 2, Math.round(d.y / 2) * 2, size, size)
    }

    for (const j of jellies) {
      const pulsing = ((now + j.phase) % j.period) / j.period < 0.28
      const px = j.far ? s.px - 1 : s.px
      const sprite = pulsing ? JELLY_B : JELLY_A
      ctx.fillStyle = j.colour
      // a round halo of its own light, brighter while the bell squeezes
      // (the three bars of the octagon overlap, so it is brightest in the middle)
      ctx.globalAlpha = (pulsing ? 0.085 : 0.05) * (j.far ? 0.6 : 1)
      glowBlob(ctx, j.x, j.y - px, (sprite.cols / 2 + 5) * px, (sprite.rows / 2 + 3.5) * px)
      ctx.globalAlpha = j.far ? 0.55 : 1
      drawSprite(ctx, sprite, j.x, j.y, px, false, s.light)
    }

    if (angler && !angler.away) {
      // a dark shape with white eye and teeth
      ctx.globalAlpha = 1
      ctx.fillStyle = ANGLER_BODY
      drawSprite(ctx, ANGLER_S, angler.x, angler.y, s.px, angler.faceRight, s.light)
      // the lure: a light on the end of its rod, with a halo, that blinks
      // faster as the pointer comes closer
      const lureX = angler.x + (angler.faceRight ? 1 : -1) * (ANGLER_S.cols / 2 - 1) * s.px
      const lureY = angler.y - (ANGLER_S.rows / 2 - 4) * s.px
      const dist = p.active ? Math.hypot(p.x - lureX, p.y - lureY) : 9999
      const near = dist < 260
      const lit = Math.floor(now / (near ? 160 : 620)) % 2 === 0
      ctx.fillStyle = LURE
      const halo = s.px * (near ? 6 : 4.5)
      ctx.globalAlpha = lit ? 0.14 : 0.06
      glowBlob(ctx, lureX, lureY, halo, halo)
      ctx.globalAlpha = lit ? 1 : 0.6
      ctx.fillRect(Math.round(lureX - s.px), Math.round(lureY - s.px), s.px * 2, s.px * 2)
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = ink
  }

  return createStage(canvas, { setup, update, draw, swims: true })
}

// ---------- sea floor: crabs and a diver ----------

const TRAIL_LIFE = 2400
const GRAVITY = 0.11 // low: everything is slow under water

function createFloor(canvas) {
  let crabs = []
  let diver = null
  let bubbles = [] // the diver's air

  // y of the sand line, where feet and claws stand
  const sandY = (s) => s.H - s.floor + s.px

  function setup(s) {
    const count = s.W <= 600 ? 2 : 4
    if (crabs.length !== count) {
      crabs = Array.from({ length: count }, (_, i) => ({
        x: s.W * ((i + 0.5) / count) + (Math.random() - 0.5) * 60,
        dir: Math.random() < 0.5 ? -1 : 1,
        speed: 0,
        walked: 0,
        turnAt: 0,
        scared: 0,
      }))
    }
    diver = {
      x: diver ? Math.min(diver.x, s.W - 40) : s.W * 0.38,
      up: 0, // height above the sand
      vy: 0,
      dir: diver?.dir ?? 1,
      speed: 0,
      walked: 0,
      turnAt: 0,
      nextJump: 0,
      nextBubble: 0,
    }
  }

  // Crabs never walk through each other: when two meet they are held a
  // body-width apart and both turn back.
  function separateCrabs(s) {
    const gap = CRAB_SIZE.cols * s.px + 8
    crabs.sort((a, b) => a.x - b.x)
    for (let i = 0; i < crabs.length - 1; i++) {
      const a = crabs[i]
      const b = crabs[i + 1]
      if (b.x - a.x >= gap) continue
      const mid = (a.x + b.x) / 2
      a.x = mid - gap / 2
      b.x = mid + gap / 2
      if (a.scared < 0.05) a.dir = -1
      if (b.scared < 0.05) b.dir = 1
    }
    // keep the row on screen without squeezing anyone back together
    const lo = 30
    const hi = s.W - 30
    for (let i = 0; i < crabs.length; i++) crabs[i].x = Math.max(crabs[i].x, lo + i * gap)
    for (let i = crabs.length - 1; i >= 0; i--) crabs[i].x = Math.min(crabs[i].x, hi - (crabs.length - 1 - i) * gap)
  }

  function updateCrabs(s, f, now) {
    const p = s.pointer
    const y = sandY(s)
    for (const c of crabs) {
      // stroll: pick a direction, walk a while, sometimes stand still
      if (now > c.turnAt) {
        c.turnAt = now + 1200 + Math.random() * 2600
        c.dir = Math.random() < 0.5 ? -1 : 1
        c.speed = Math.random() < 0.3 ? 0 : 0.35 + Math.random() * 0.3
      }
      let v = c.dir * c.speed

      // run sideways from the pointer when it comes down near the sand
      if (p.active && Math.abs(p.y - y) < 190) {
        const dx = c.x - p.x
        if (Math.abs(dx) < 190) {
          c.scared = 1
          c.dir = dx >= 0 ? 1 : -1
        }
      }
      if (c.scared > 0.05) v = c.dir * (0.6 + c.scared * 3.4)
      c.scared *= Math.pow(0.96, f)

      // turn round at the edges of the screen
      if (c.x < 34 && v < 0) c.dir = 1
      if (c.x > s.W - 34 && v > 0) c.dir = -1

      const before = c.x
      c.x += v * f
      c.moved = c.x - before
    }
    separateCrabs(s)
    for (const c of crabs) c.walked += Math.abs(c.moved)
  }

  function updateDiver(s, f, now) {
    const p = s.pointer
    const d = diver
    const tall = DIVER_SIZE.rows * s.px
    const ground = sandY(s)
    // how high he may jump: never up into the text
    const room = s.textBox ? ground - tall - s.textBox.bottom - 10 : 90
    const maxJump = Math.max(0, Math.min(86, room))
    const jump = (height) => {
      if (d.up > 0 || height < 6) return false
      d.vy = Math.sqrt(2 * GRAVITY * height)
      d.nextJump = now + 700
      return true
    }

    // where to go: under the pointer if there is one, otherwise a stroll
    if (p.active) {
      const dx = p.x - d.x
      d.dir = dx >= 0 ? 1 : -1
      d.speed = Math.abs(dx) > 26 ? 0.95 : 0
      // the pointer is above his head: jump for it
      const head = ground - tall - d.up
      if (Math.abs(dx) < 120 && p.y < head - 20 && now > d.nextJump) jump(Math.min(maxJump, head - p.y + 20))
    } else if (now > d.turnAt) {
      d.turnAt = now + 1600 + Math.random() * 2800
      d.dir = Math.random() < 0.5 ? -1 : 1
      d.speed = Math.random() < 0.25 ? 0 : 0.55
      if (Math.random() < 0.3) jump(maxJump * 0.7) // a hop, just because
    }

    // a crab in the way: hop over it, or turn back if there is no room to jump
    const crabTall = CRAB_SIZE.rows * s.px
    for (const c of crabs) {
      const ahead = (c.x - d.x) * d.dir
      if (d.speed > 0 && d.up === 0 && ahead > 0 && ahead < CRAB_SIZE.cols * s.px + 26) {
        if (maxJump >= crabTall + 8) jump(Math.max(crabTall + 14, maxJump * 0.6))
        else if (!p.active) d.dir = -d.dir
        else d.speed = 0
      }
    }

    // walk (he keeps moving while in the air), and stay on screen
    const before = d.x
    d.x = Math.max(24, Math.min(s.W - 24, d.x + d.dir * d.speed * f))
    if (d.up === 0) d.walked += Math.abs(d.x - before)
    if (!p.active && (d.x <= 24 || d.x >= s.W - 24)) d.dir = -d.dir

    // jump physics
    if (d.up > 0 || d.vy > 0) {
      d.up += d.vy * f
      d.vy -= GRAVITY * f
      if (d.up <= 0) {
        d.up = 0
        d.vy = 0
      }
      if (d.up > maxJump) {
        d.up = maxJump
        d.vy = Math.min(d.vy, 0)
      }
    }

    // air from the helmet
    if (now > d.nextBubble) {
      d.nextBubble = now + 900 + Math.random() * 700
      bubbles.push({ x: d.x + d.dir * 4 * s.px, y: ground - tall - d.up + s.px, born: now, drift: (Math.random() - 0.5) * 0.3 })
    }
  }

  function update(s, f, now) {
    updateCrabs(s, f, now)
    updateDiver(s, f, now)
    bubbles = stepBubbles(bubbles, s, f, now, TRAIL_LIFE)
  }

  function draw(ctx, s, now) {
    const ink = ctx.fillStyle
    drawBubbles(ctx, bubbles, s, now, TRAIL_LIFE)
    const ground = sandY(s)

    crabs.forEach((c, i) => {
      // legs alternate with every few pixels walked
      const legs = Math.floor(c.walked / 5) % 2
      // claws snap fast when scared, and once in a while when calm
      const snapping = c.scared > 0.25 ? Math.floor(now / 110) % 2 === 0 : (now + i * 900) % 3600 < 220
      drawPalette(ctx, CRABS[snapping ? 1 : 0][legs], c.x, ground - (CRAB_SIZE.rows * s.px) / 2, s.px, false)
    })

    if (diver) {
      // tucked legs in the air, a four-step walk on the sand, feet together
      // when standing; the sprite faces right
      const pose =
        diver.up > 0 ? DIVER_JUMPING : diver.speed > 0 ? DIVER_WALKING[Math.floor(diver.walked / 7) % DIVER_WALKING.length] : DIVER_STANDING
      drawPalette(ctx, pose, diver.x, ground - (DIVER_SIZE.rows * s.px) / 2 - diver.up, s.px, diver.dir < 0)
    }
    ctx.fillStyle = ink
  }

  return createStage(canvas, { setup, update, draw })
}

// ---------- home sea: wavelets and boats ----------

// every wavelet shape as runs of light (crest), dark (trough) and foam pixels
const runsBy = (stamp, ch) => {
  const runs = []
  stamp.forEach((row, y) => {
    for (const m of row.matchAll(new RegExp(`[${ch}]+`, 'g'))) runs.push({ x: m.index, y, w: m[0].length })
  })
  return runs
}
const WAVE_SHAPES = Object.fromEntries(
  Object.entries(WAVELETS).map(([size, stamps]) => [
    size,
    stamps.map((stamp) => ({
      cols: Math.max(...stamp.map((row) => row.length)),
      rows: stamp.length,
      light: runsBy(stamp, '_'),
      dark: runsBy(stamp, 'o'),
      foam: runsBy(stamp, 'X'),
    })),
  ]),
)

// The sea in depth, from the horizon towards the viewer. `from`/`to` are rows
// below the horizon (in sprite pixels; to: null = the bottom of the screen),
// `per` is how many wavelets per 1000 sprite pixels of sea (a 100 x 10 patch),
// `speed` is the drift in sprite pixels per second. Far water is small, crowded and slow.
const SEA_BANDS = [
  { from: 5, to: 15, kinds: ['s'], per: 19, speed: 0.65 },
  { from: 16, to: 32, kinds: ['s', 'm', 'm', 'm'], per: 8.5, speed: 1.15 },
  { from: 33, to: 55, kinds: ['m', 'l', 'l'], per: 4.2, speed: 1.9 },
  { from: 56, to: null, kinds: ['m', 'l', 'l', 'l'], per: 3.6, speed: 2.4 },
]

const WIND_RADIUS = 210

function createShips(canvas) {
  let ships = []
  let waves = []
  let wavesFor = ''

  // Scatter the wavelets over the sea, band by band, without overlaps.
  function makeWaves(s) {
    const px = s.px
    // phones have the menu along the bottom of the sea: keep it clear
    const bottom = s.H - (s.W <= 600 ? 60 : 0)
    waves = []
    for (const band of SEA_BANDS) {
      const top = s.seaY + band.from * px
      const end = band.to === null ? bottom : Math.min(bottom, s.seaY + band.to * px)
      if (end - top < 5 * px) continue
      const cols = s.W / px + 30 // a little wider than the screen, for wrapping
      const rows = (end - top) / px
      const count = Math.round((cols * rows * band.per) / 1000)
      const placed = []
      for (let guard = 0; placed.length < count && guard < count * 30; guard++) {
        const shapes = WAVE_SHAPES[band.kinds[Math.floor(Math.random() * band.kinds.length)]]
        const shape = shapes[Math.floor(Math.random() * shapes.length)]
        if (rows < shape.rows) continue
        const x = Math.floor(Math.random() * cols)
        const y = Math.floor(Math.random() * (rows - shape.rows + 1))
        const clash = placed.some((o) => x < o.x + o.shape.cols + 2 && o.x < x + shape.cols + 2 && y < o.y + o.shape.rows + 1 && o.y < y + shape.rows + 1)
        if (clash) continue
        placed.push({ x, y, shape })
      }
      for (const o of placed) {
        waves.push({
          shape: o.shape,
          // home position, in screen pixels; it drifts with the band
          hx: o.x * px,
          hy: top + o.y * px,
          span: cols * px, // wraps round after this many pixels
          speed: band.speed * px,
          // how far the wind has blown it from home, and how fast it is moving
          ox: 0,
          oy: 0,
          vx: 0,
          vy: 0,
        })
      }
    }
  }

  // The pointer is wind: wavelets near it are blown outwards (mostly
  // sideways, the sea is seen at a shallow angle) and drift back afterwards.
  function updateWaves(s, f) {
    const p = s.pointer
    const windy = p.active && p.y > s.seaY - 30
    const settle = Math.pow(0.9, f)
    for (const w of waves) {
      w.hx += (w.speed / 60) * f
      if (w.hx > w.span - 15 * s.px) w.hx -= w.span
      if (windy) {
        const dx = w.hx + w.ox + (w.shape.cols * s.px) / 2 - p.x
        const dy = (w.hy + w.oy - p.y) * 1.6 // squash the circle into an ellipse
        const d = Math.hypot(dx, dy)
        if (d < WIND_RADIUS && d > 0.01) {
          const gust = (1 - d / WIND_RADIUS) ** 2 * 3.8
          w.vx += (dx / d) * gust * f
          w.vy += (dy / d) * gust * 0.45 * f
        }
      }
      // a soft spring home
      w.vx -= w.ox * 0.009 * f
      w.vy -= w.oy * 0.009 * f
      w.vx *= settle
      w.vy *= settle
      w.ox += w.vx * f
      w.oy += w.vy * f
      // never blown up into the sky
      if (w.hy + w.oy < s.seaY + 2 * s.px) w.oy = s.seaY + 2 * s.px - w.hy
    }
  }

  function drawWaves(ctx, s) {
    const px = s.px
    const snap = (v) => Math.round(v / px) * px // keep them on the pixel grid
    // No wavelets inside the sun's reflection: the two together are a mess.
    const sun = s.sunBox
    const inSun = (w) => {
      if (!sun) return false
      const x = w.hx + w.ox
      return x + w.shape.cols * px > sun.left - 2 * px && x < sun.right + 2 * px
    }
    // at night the sea is quieter: every other wavelet, and no white foam
    const tones = [
      [s.seaDark, 'dark'],
      [s.seaLight, 'light'],
    ]
    if (!s.night) tones.push([s.light, 'foam'])
    for (const [colour, key] of tones) {
      ctx.fillStyle = colour
      for (let i = 0; i < waves.length; i++) {
        if (s.night && i % 2) continue
        const w = waves[i]
        const runs = w.shape[key]
        if (!runs.length || inSun(w)) continue
        const x = snap(w.hx + w.ox)
        const y = snap(w.hy + w.oy)
        for (const r of runs) ctx.fillRect(x + r.x * px, y + r.y * px, r.w * px, px)
      }
    }
  }

  function setup(s) {
    // new wavelets only when the sea itself changed size
    const key = `${s.W}x${s.H}x${s.px}`
    if (key !== wavesFor) {
      wavesFor = key
      makeWaves(s)
    }

    // Rows of the sea from far (near the horizon) to near. A boat stays on
    // its row; far boats are drawn smaller and move slower.
    const small = s.W <= 600
    const lanes = small
      ? [
          { at: 0.1, px: 2, sprite: STEAMS[0] },
          { at: 0.34, px: 3, sprite: SAILS[0] },
        ]
      : [
          { at: 0.08, px: 2, sprite: STEAMS[0] },
          { at: 0.26, px: 3, sprite: SAILS[0] },
          { at: 0.5, px: 4, sprite: STEAMS[0] },
          { at: 0.74, px: 5, sprite: SAILS[1] },
        ]
    // the usable sea: below the horizon, above the bottom edge (and the menu on phones)
    const top = s.seaY
    const depth = s.H - top - (small ? 64 : 30)
    ships = lanes.map((lane, i) => {
      const old = ships[i]
      const dir = old?.dir ?? (i % 2 ? -1 : 1)
      return {
        ...lane,
        // the water line of this boat
        y: top + depth * lane.at + lane.sprite.rows * lane.px * 0.5,
        x: old ? Math.min(old.x, s.W) : s.W * [0.22, 0.68, 0.4, 0.82][i],
        dir,
        cruise: 0.06 + lane.px * 0.035,
        vx: dir * (0.06 + lane.px * 0.035),
        fear: 0,
        faceRight: dir > 0,
        phase: i * 1.7,
      }
    })
  }

  function update(s, f) {
    const p = s.pointer
    updateWaves(s, f)
    for (const b of ships) {
      // sail away from the pointer, sideways only
      if (p.active) {
        const dx = b.x - p.x
        const dy = b.y - p.y
        const d = Math.hypot(dx, dy)
        const reach = 150 + b.px * 22
        if (d < reach) {
          b.fear = Math.max(b.fear, 1 - d / reach)
          b.dir = dx >= 0 ? 1 : -1
        }
      }
      const want = b.dir * (b.cruise + b.fear * (1.2 + b.px * 0.75))
      b.vx += (want - b.vx) * 0.06 * f // boats turn and speed up slowly
      b.fear *= Math.pow(0.97, f)
      b.x += b.vx * f
      if (Math.abs(b.vx) > 0.05) b.faceRight = b.vx > 0

      // off one side, back in on the other
      const half = b.sprite.cols * b.px * 0.5
      if (b.x < -half - 10) b.x = s.W + half
      if (b.x > s.W + half + 10) b.x = -half
    }
  }

  // Each boat is drawn into the water rather than on top of it:
  //   1. its dark reflection on the water below the hull
  //   2. the boat, bobbing a pixel at a time
  //   3. wavelets lapping over the bottom of the hull
  //   4. foam at the bow and a wake behind, both growing with speed
  function draw(ctx, s, now) {
    drawWaves(ctx, s)

    const ink = getComputedStyle(canvas).color
    const row = (colour, x, y, w, px) => {
      ctx.fillStyle = colour
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), px)
    }

    for (const b of ships) {
      const px = b.px
      const wide = b.sprite.cols * px
      const bob = Math.sin(now / 520 + b.phase) > 0 ? 0 : px
      const water = b.y + bob // the water line: bottom of the hull
      const left = b.x - wide / 2
      const fwd = b.faceRight ? 1 : -1
      const bow = b.x + fwd * wide * 0.5
      const stern = b.x - fwd * wide * 0.5
      const speed = Math.abs(b.vx)
      const tick = Math.floor(now / 340 + b.phase * 3) // slow shimmer

      // 0. A boat on the sun's or moon's path is in the way of the light: the
      // reflection on the water just in front of the hull is gone. It is
      // painted out with the flat colour the sea has at that distance (the
      // same bands as in LayerScene: 4, 20 and 44 scenery pixels below the
      // horizon), tapering and breaking up towards the viewer.
      const sun = s.sunBox
      const from = sun ? Math.max(left, sun.left) : 0
      const to = sun ? Math.min(left + wide, sun.right) : 0
      if (to > from) {
        const waterAt = (y) => {
          const rows = (y - s.seaY) / s.px
          return s.seaBands[rows < 4 ? 0 : rows < 20 ? 1 : rows < 44 ? 2 : 3] || s.seaDark
        }
        const shade = Math.round(b.sprite.rows * 1.5)
        for (let k = 0; k < shade; k++) {
          if (k > shade * 0.65 && k % 2) continue
          const trim = Math.round(((k / shade) * (to - from) * 0.3) / px) * px
          row(waterAt(water + k * px), from + trim, water + k * px, to - from - trim * 2, px)
        }
      }

      // 1. reflection: broken dark rows under the hull, narrower further down
      for (let r = 0; r < 4; r++) {
        const w = wide * (0.86 - r * 0.2)
        const sway = (((tick + r) % 3) - 1) * px
        const x = b.x - w / 2 + sway
        if (r % 2 === 0) row(s.seaDark, x, water + r * px, w, px)
        else {
          row(s.seaDark, x, water + r * px, w * 0.42, px)
          row(s.seaDark, x + w * 0.58, water + r * px, w * 0.42, px)
        }
      }

      // 2. the boat
      ctx.fillStyle = ink
      const boatY = water - (b.sprite.rows * px) / 2
      ctx.globalAlpha = 1
      drawPalette(ctx, s.night ? b.sprite.night : b.sprite.day, b.x, boatY, px, b.faceRight)

      // At night the boat's lamps are lit: a glow round each one, and their
      // light lying on the water below in short broken dashes.
      if (s.night) {
        ctx.fillStyle = BOAT_LAMP
        for (const lamp of b.sprite.lights) {
          const lx = b.x + fwd * (lamp.x + 0.5 - b.sprite.cols / 2) * -px
          const ly = boatY + (lamp.y + 0.5 - b.sprite.rows / 2) * px
          ctx.globalAlpha = 0.1
          glowBlob(ctx, lx, ly, 3.5 * px, 3.5 * px)
          for (let r = 0; r < 3; r++) {
            ctx.globalAlpha = 0.55 - r * 0.15
            const w = (3 - r) * px
            const sway = (((tick + r) % 3) - 1) * px
            ctx.fillRect(Math.round(lx - w / 2 + sway), Math.round(water + (1 + r * 2) * px), w, px)
          }
        }
        ctx.globalAlpha = 1
      }

      // 3. water lapping over the hull's bottom row
      for (let i = 0; i < 3; i++) {
        const at = ((tick * 2 + i * 5) % (b.sprite.cols - 4)) + 1
        row(s.seaLight, left + at * px, water - px, (2 + (i % 2)) * px, px)
      }

      // 4. foam at the bow: a little always, more when hurrying
      const foam = 1 + Math.min(3, Math.floor(speed * 1.6))
      for (let i = 0; i < foam; i++) {
        const x = bow + fwd * i * px - (fwd < 0 ? px : 0)
        row(s.light, x, water - px - (i % 2) * px, px, px)
        if (i > 0) row(s.light, x, water, px, px)
      }
      // and the wake: white dashes trailing from the stern
      const trail = 1 + Math.min(3, Math.floor(speed * 2))
      for (let i = 0; i < trail; i++) {
        const len = (4 - i) * px
        const gap = (1 + i * 5) * px
        const x = fwd > 0 ? stern - gap - len : stern + gap
        row(i % 2 ? s.seaLight : s.light, x, water - (i % 2 ? 0 : px), len, px)
      }
      ctx.fillStyle = ink
    }
  }

  return createStage(canvas, { setup, update, draw })
}

const KINDS = { school: createSchool, subs: createSubs, deep: createDeep, floor: createFloor, ships: createShips }

export function createCreatures(canvas, kind) {
  return KINDS[kind](canvas)
}
