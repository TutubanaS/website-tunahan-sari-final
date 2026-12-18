import { INK, outline } from './tennisSprites.js'

// The scenery of the two layers at the ends of the page, each a canvas that
// fills its layer (RealmCanvas.vue, on the machine in sceneKit.js):
//   space  above the home screen: a pair of fighters flying about, a
//          satellite going slowly by, a rocket trailing smoke
//          crossing the sky, and kerbals drifting about, who fire their
//          laser guns at the pointer one at a time and can shoot both down
//   hell   under the sea floor: a crust of rock overhead, fire along the
//          bottom, small demons wandering about, and a dog having its coffee
//          at a table while everything around it burns
// The kerbals are fan art of Kerbal Space Program's astronauts; the dog is
// this site's own drawing, with the line everyone knows from a certain comic.

// a pixel map with an ink outline round it (k is ink already and gets none)
function outlined(rows) {
  const w = Math.max(...rows.map((row) => row.length)) + 2
  const g = [Array(w).fill('.'), ...rows.map((row) => [...`.${row.padEnd(w - 2, '.')}.`]), Array(w).fill('.')]
  outline(g)
  return g.map((row) => row.join(''))
}
// The postcards on this canvas's layer, as boxes in scene pixels
// ({ l, t, r, b }). Nothing in a scene goes behind them: whatever comes near
// one is turned aside (the cards are drawn over the canvas anyway).
function postcardsOf(s) {
  const canvas = s.ctx?.canvas
  const layer = canvas?.closest?.('.layer')
  if (!layer) return []
  const own = canvas.getBoundingClientRect()
  return [...layer.querySelectorAll('.postcard')].map((card) => {
    const box = card.getBoundingClientRect()
    return { l: (box.left - own.left) / s.px, t: (box.top - own.top) / s.px, r: (box.right - own.left) / s.px, b: (box.bottom - own.top) / s.px }
  })
}
const inBox = (box, x, y, padX = 0, padY = padX) => x > box.l - padX && x < box.r + padX && y > box.t - padY && y < box.b + padY

const mulberry = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// ====================== space ======================
// The crew: kerbals, fan art of the little green astronauts of Kerbal Space
// Program (Tunahan asked for them by name), drawn as small and simple as the
// demons in hell: a tall green head with wide-set eyes and a tuft of hair,
// inside a helmet, on a small suited body. Two drawings, to kick and wave.
//   H helmet · g head · h hair · W eye · k ink · m mouth · S suit · s its
//   pack · B boots
const KERBAL = ['kick', 'wave'].map((pose) =>
  outlined([
    '..HHHHHHHHHH..',
    '.HH...hh...HH.',
    '.H.gggggggg.H.',
    '.HggggggggggH.',
    '.HgWWggggWWgH.',
    '.HgWkggggWkgH.',
    '.HggggggggggH.',
    '.H.gmmmmmmg.H.',
    '.HH.gggggg.HH.',
    pose === 'wave' ? '..HHHHHHHHHHSS' : '..HHHHHHHHHH..',
    pose === 'wave' ? 'ss.SSSSSSSSSS.' : 'ss.SSSSSSSS...',
    pose === 'wave' ? 'ssSSSSssSSS...' : 'ssSSSSssSSSSS.',
    pose === 'wave' ? 'ss.SSSSSSSS...' : 'ss.SSSSSSSS.SS',
    pose === 'wave' ? '...SS....SS...' : '....SS..SS....',
    pose === 'wave' ? '...BB....BB...' : '....BB..BB....',
  ]),
)
const kerbal = (suit, pack) => ({ H: '#f3efdd', g: '#8fd66a', h: '#3d2a1e', W: '#ffffff', k: INK, o: INK, m: '#2f6b24', S: suit, s: pack, B: '#3a4a6b' })
const SUITS = [kerbal('#ef8a2a', '#8a93a6'), kerbal('#f3efdd', '#8a93a6'), kerbal('#ef8a2a', '#c8c0a0'), kerbal('#f3efdd', '#ef8a2a')]
// a blank pixel map to draw into, and a way to turn it back into strings
const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill('.'))
const rowsOf = (g) => g.map((row) => row.join(''))
// a built map with room round it for its ink outline, then outlined
function inked(g, closePockets = true) {
  const w = g[0].length + 2
  const out = [Array(w).fill('.'), ...g.map((row) => ['.', ...row, '.']), Array(w).fill('.')]
  outline(out, closePockets)
  return out
}

// A satellite, built rather than typed: a box wrapped in crinkled gold foil
// with a dish on top, a whip aerial with a light that blinks, and a wing of
// solar cells out on a boom to each side. A glint of sunlight sweeps across
// the cells now and then: one baked drawing per step of the sweep.
//   y foil · Y its creases · z its shine · a metal · m dark metal · d dish
//   rim · D inside the dish · e its underside · r the light · f panel frame ·
//   l the lines between cells · P cell · p its lower edge · q its lit corner · g glint · k ink
const SAT_W = 52
const SAT_H = 22
const SAT_GLINT_STEPS = 14
const SATELLITE = (() => {
  const g = blank(SAT_W, SAT_H)
  const set = (x, y, c) => (g[y][x] = c)
  // the body: rows 7..17, columns 20..31
  const crease = mulberry(5)
  for (let y = 7; y <= 17; y++) {
    for (let x = 20; x <= 31; x++) {
      const v = crease()
      set(x, y, x === 31 || y === 17 ? 'Y' : v < 0.1 ? 'Y' : v > 0.93 || (x === 20 && y < 16) ? 'z' : 'y')
    }
  }
  for (let x = 20; x <= 31; x++) set(x, 6, 'm') // a dark band top and bottom
  for (let x = 20; x <= 31; x++) set(x, 18, 'm')
  for (const x of [22, 23, 28, 29]) set(x, 19, 'a') // thrusters underneath
  // the dish on a short mast, opening upwards: a white rim, the inside of
  // the bowl, its grey underside, and the feed held up over it on a stick
  for (let x = 20; x <= 32; x++) set(x, 2, 'd')
  for (let x = 20; x <= 32; x++) set(x, 3, x === 20 || x === 32 ? 'e' : 'D')
  for (let x = 21; x <= 31; x++) set(x, 4, 'e')
  for (let x = 23; x <= 29; x++) set(x, 5, 'e')
  set(26, 6, 'a')
  set(26, 1, 'a')
  set(26, 0, 'm')
  // the whip aerial, with its light at the tip
  for (let y = 1; y <= 6; y++) set(15 + Math.ceil(y / 2), y, 'a')
  set(16, 0, 'r')
  // booms out to the wings
  for (let x = 14; x <= 19; x++) set(x, 12, 'a')
  for (let x = 32; x <= 37; x++) set(x, 12, 'a')
  set(16, 12, 'm')
  set(35, 12, 'm')
  // the wings: a silver frame round 3 x 3 cells of 3 x 3, a dark line between them
  for (const x0 of [1, 38]) {
    for (let y = 6; y <= 18; y++) for (let x = x0; x <= x0 + 12; x++) set(x, y, y === 6 || y === 18 || x === x0 || x === x0 + 12 ? 'f' : 'l')
    for (let cy = 0; cy < 3; cy++)
      for (let cx = 0; cx < 3; cx++)
        for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) set(x0 + 1 + cx * 4 + x, 7 + cy * 4 + y, y === 2 ? 'p' : x === 0 && y === 0 ? 'q' : 'P')
  }
  return inked(g)
})()
// the glint: a slanting band of light that crosses both wings, left to right
const SATELLITE_FRAMES = Array.from({ length: SAT_GLINT_STEPS }, (_, step) =>
  rowsOf(
    SATELLITE.map((row, y) =>
      row.map((c, x) => {
        if (c !== 'P' && c !== 'p' && c !== 'q') return c
        const along = x + (19 - y) * 0.6 - (step - 2) * 4.6
        return along >= 0 && along < 3 ? 'g' : c
      }),
    ),
  ),
)
const SATELLITE_STILL = rowsOf(SATELLITE)
const satellite = (light) => ({ y: '#e0b040', Y: '#a8761a', z: '#f9e08a', a: '#c8c0a0', m: '#6b7386', d: '#f3efdd', D: '#c9ced6', e: '#8a93a6', r: light, f: '#c9ced6', l: '#16264a', P: '#2f5fa8', p: '#1f3f78', q: '#5a8fd6', g: '#bfe3ff', k: INK, o: INK })
const SATELLITE_COLOURS = [satellite('#ff4d6d'), satellite('#5a1a22')]

// A rocket in the kerbals' own style, nose to the right: a flared engine
// bell, a white fuel tank with an orange band and the black-and-white roll
// pattern, red fins (one of them seen edge-on), a dark decoupler ring, and a
// grey command pod with a round window that a kerbal looks out of. Shaded as
// a cylinder: light along the top, darker underneath.
//   n bell · N its mouth · m light metal · d ring · L W s S the tank, light
//   to dark · O q Q its orange band · K its black · R r fins · G g H the pod ·
//   B window · F the kerbal's face · E its eyes · c the cap · k ink
const ROCKET_W = 48
const ROCKET_H = 17
const ROCKET = (() => {
  const g = blank(ROCKET_W, ROCKET_H)
  const cy = 8
  const set = (x, y, c) => (g[y][x] = c)
  const column = (x, hh, shade) => {
    for (let y = cy - hh; y <= cy + hh; y++) set(x, y, shade(y - cy, hh))
  }
  // the bell, flaring backwards, its mouth dark
  for (let x = 0; x <= 5; x++) column(x, Math.round(2 + (5 - x) * 0.5), (dy, hh) => (x === 0 ? 'N' : dy === -hh ? 'm' : dy >= hh - 1 ? 'N' : 'n'))
  for (let x = 6; x <= 8; x++) column(x, 3, (dy) => (dy === -3 ? 'm' : 'd'))
  // the tank
  const tank = (dy) => (dy <= -4 ? 'L' : dy <= 1 ? 'W' : dy <= 3 ? 's' : 'S')
  for (let x = 9; x <= 31; x++) {
    column(x, 4, (dy) => {
      if (x >= 13 && x <= 18) return dy <= -4 ? 'q' : dy <= 2 ? 'O' : 'Q' // the orange band
      if (x >= 22 && x <= 24) return dy < 0 ? 'K' : tank(dy) // the roll pattern
      if (x >= 25 && x <= 27) return dy < 0 ? tank(dy) : 'K'
      return tank(dy)
    })
  }
  // the fins: swept back, one above, one below, and one edge-on in between
  for (let x = 6; x <= 17; x++) {
    const reach = x <= 9 ? 4 : Math.round(4 - ((x - 9) * 4) / 8)
    for (let k = 1; k <= reach; k++) {
      set(x, cy - 4 - k, k === reach ? 'R' : 'R')
      set(x, cy + 4 + k, 'r')
    }
  }
  for (let x = 6; x <= 15; x++) set(x, cy + 1, x === 15 ? 'R' : 'r')
  // the decoupler ring
  for (let x = 32; x <= 33; x++) column(x, 4, (dy) => (dy === -4 ? 'm' : 'd'))
  // the pod: a cone, light on top
  for (let x = 34; x <= 45; x++) {
    const hh = Math.round(4 - ((x - 34) * 3) / 11)
    column(x, hh, (dy, h) => (dy <= -h + (hh > 2 ? 1 : 0) ? 'g' : dy >= h - 1 ? 'H' : 'G'))
  }
  for (let y = cy - 1; y <= cy + 1; y++) set(46, y, 'c') // the cap on its nose
  set(47, cy, 'c')
  // the window, a kerbal's face in it
  const win = ['.kkk.', 'kBFBk', 'kEFEk', 'kFFFk', '.kkk.']
  win.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && set(35 + x, cy - 2 + y, c)))
  return rowsOf(inked(g))
})()
const ROCKET_COLOURS = {
  n: '#6b7386', N: '#2a2f3a', m: '#c9ced6', d: '#3a4a6b',
  L: '#ffffff', W: '#f3efdd', s: '#d6cfb4', S: '#a89f80',
  O: '#ef8a2a', q: '#f9b26a', Q: '#b8601a', K: '#2a2f3a',
  R: '#d8384a', r: '#9a2030',
  G: '#8a93a6', g: '#c9ced6', H: '#5a6275', c: '#f3efdd',
  B: '#2f8fc4', F: '#8fd66a', E: '#ffffff', k: INK, o: INK,
}
const FLAME = ['#ffffff', '#f9d77a', '#ef8a2a', '#d8384a'] // from the core outwards
const SMOKE = ['#e6e2d6', '#a8a8b8'] // a puff, and its shaded underside
// its fighters (the twin-panelled kind): p panel · g ball · w window
const FIGHTER = outlined(['p.......p', 'p.......p', 'p..ggg..p', 'pppgwgppp', 'p..ggg..p', 'p.......p', 'p.......p'])
const FIGHTER_COLOURS = { p: '#3a4a6b', g: '#8a93a6', w: '#d8384a', k: INK, o: INK }
const LASER = ['#ff4d6d', '#7dff8a', '#7fdcfa', '#f9d77a'] // a colour per kerbal
const BLAST = ['#f9d77a', '#ef8a2a', '#d8384a']
const BOLT_SPEED = 150 // scene pixels a second: quick, but you can watch it go
const BOLT_LENGTH = 9
const ROCKET_HIT = 13 // how near a kerbal's middle may come to the rocket's before it is struck
const KERBAL_ROOM = 18 // the least room between two kerbals: closer than this and they knock into each other

function space() {
  let crew = []
  let rocket = null
  let sat = null
  let fighters = null // a pair of fighters, flying as one
  let puffs = [] // the rocket's smoke, left hanging where it was made: { x, y, at, life, size }
  let nextPuff = 0
  const things = () => [rocket, sat, fighters] // what a bolt can shoot down
  let bolts = [] // laser bolts in flight: { x, y, dx, dy, colour, by }
  let fish = null // where the logo fish is, in scene pixels: { x, y, r }
  let shieldAt = -9 // when its shield last went up
  let shieldHit = 0 // where on the shield the bolt struck (an angle), and its colour
  let shieldColour = '#ffffff'
  let blasts = [] // { x, y, at }
  let bumps = [] // where two kerbals have just knocked into each other: { x, y, at }
  let nextShot = 0
  let shooter = 0
  const rand = Math.random

  // which way a kerbal's gun points: from its hand towards the pointer (straight ahead if there is none)
  function aimOf(a, pointer) {
    if (!pointer.active) return { dx: a.vx < 0 ? -1 : 1, dy: 0 }
    const x = pointer.x - (a.x + (pointer.x < a.x ? -8 : 8))
    const y = pointer.y - (a.y + 3)
    const far = Math.hypot(x, y) || 1
    return { dx: x / far, dy: y / far }
  }

  // a new rocket or satellite comes in from one side of the screen
  function launch(thing, s, speed) {
    const fromLeft = rand() < 0.5
    thing.x = fromLeft ? -40 : s.cols + 40
    thing.vx = (fromLeft ? 1 : -1) * speed
    // The satellite crosses high up, over the postcard. On a small screen the
    // card starts right under the name and the logo fish and there is no sky
    // above it: there the satellite passes below the card instead.
    const card = postcardsOf(s)[0]
    const high = !card || card.t > SAT_H * 1.5
    if (thing === sat) sat.low = !high
    thing.y = thing === sat ? (high ? s.rows * (0.05 + rand() * 0.06) : card.b + SAT_H + rand() * s.rows * 0.06) : s.rows * (0.36 + rand() * 0.3)
    thing.vy = thing === sat ? 0 : thing === fighters ? (rand() - 0.5) * 8 : -(rand() * 2)
    thing.alive = true
  }

  return {
    fill: true,
    init(s) {
      const seeded = mulberry(77)
      const count = Math.max(3, Math.min(7, Math.floor(s.cols / 48)))
      crew = Array.from({ length: count }, (_, i) => ({
        x: (s.cols * (i + 0.5)) / count + (seeded() - 0.5) * 20,
        y: s.rows * (0.22 + seeded() * 0.45),
        vx: (seeded() < 0.5 ? -1 : 1) * (1.5 + seeded() * 2),
        vy: (seeded() - 0.5) * 2,
        phase: seeded() * 10,
        suit: SUITS[i % SUITS.length],
        laser: LASER[i % LASER.length],
      }))
      rocket = { r: 14, speed: 22 }
      sat = { r: 9, speed: (s.cols + 80) / 90 }
      fighters = { r: 8, speed: 46 }
      launch(fighters, s, fighters.speed)
      launch(rocket, s, 22)
      launch(sat, s, (s.cols + 80) / 90) // a minute and a half to cross the sky
      sat.x = s.cols * 0.4 // the first one is already on its way
      bolts = []
      blasts = []
      bumps = []
      puffs = []
    },
    pose() {},
    update(s, dt) {
      // where the logo fish is (it is not part of this canvas: ask the page)
      const swimmer = typeof document === 'undefined' ? null : document.querySelector('.swimmer')
      const box = swimmer?.getBoundingClientRect()
      const own = s.ctx.canvas?.getBoundingClientRect?.()
      fish = box && own ? { x: (box.left + box.width / 2 - own.left) / s.px, y: (box.top + box.height / 2 - own.top) / s.px, r: box.width / s.px / 2 + 5 } : null
      // Nothing ever passes behind the fish: whatever comes near it is turned
      // aside, up or down, whichever is nearer, and leaves it a clear berth.
      const clearOfFish = (o, padX, padY) => {
        if (!fish || Math.abs(o.x - fish.x) > fish.r + padX || Math.abs(o.y - fish.y) > fish.r * 0.66 + padY) return
        const away = o.y < fish.y ? -1 : 1
        o.y += away * 50 * dt
        o.vy = away * Math.max(Math.abs(o.vy ?? 0), 6)
      }
      // the postcard: kerbals bounce off it (turned back from the nearest
      // side, well short of it); anything flying is sent over or under it
      const cards = postcardsOf(s)
      const clearOfCards = (o, padX, padY) => {
        for (const box of cards) {
          if (!inBox(box, o.x, o.y, padX, padY)) continue
          const away = o.y < (box.t + box.b) / 2 ? -1 : 1
          o.y += away * 50 * dt
          o.vy = away * Math.max(Math.abs(o.vy ?? 0), 6)
        }
      }
      const bounceOffCards = (a, pad, boxes = cards) => {
        for (const box of boxes) {
          if (!inBox(box, a.x, a.y, pad)) continue
          // out through the nearest side, and moving away from it
          const sides = [
            [a.x - (box.l - pad), 'l'],
            [box.r + pad - a.x, 'r'],
            [a.y - (box.t - pad), 't'],
            [box.b + pad - a.y, 'b'],
          ].sort((m, n) => m[0] - n[0])
          const side = sides[0][1]
          if (side === 'l') (a.x = box.l - pad), (a.vx = -Math.abs(a.vx))
          if (side === 'r') (a.x = box.r + pad), (a.vx = Math.abs(a.vx))
          if (side === 't') (a.y = box.t - pad), (a.vy = -Math.abs(a.vy))
          if (side === 'b') (a.y = box.b + pad), (a.vy = Math.abs(a.vy))
        }
      }
      // a satellite that passes low (a small screen) is in among the kerbals:
      // they bounce off it as they do off the card, so none drifts across it
      const solid = sat.alive && sat.low ? [...cards, { l: sat.x - SAT_W / 2, r: sat.x + SAT_W / 2, t: sat.y - SAT_H / 2, b: sat.y + SAT_H / 2 }] : cards
      for (const a of crew) {
        clearOfFish(a, 22, 14)
        bounceOffCards(a, 14, solid)
        // one that has just been thrown in is still fast: it slows to a drift
        if (Math.abs(a.vx) > 3.5) a.vx *= Math.exp(-2.4 * dt)
        if (Math.abs(a.vy) > 2.5) a.vy *= Math.exp(-2.4 * dt)
        // they drift, and turn round well before the edges (and before the sky below)
        a.x += a.vx * dt
        a.y += a.vy * dt
        if (a.x < 18) a.vx = Math.abs(a.vx)
        if (a.x > s.cols - 18) a.vx = -Math.abs(a.vx)
        if (a.y < s.rows * 0.14) a.vy = Math.abs(a.vy)
        if (a.y > s.rows * 0.7) a.vy = -Math.abs(a.vy)
      }
      // Two kerbals never overlap. When two drift into each other they knock
      // heads and bounce apart: pushed clear at once, sent off in opposite
      // directions with a shove (which the drag above wears off again), a
      // star where they met, and a moment of being shaken about.
      for (let i = 0; i < crew.length; i++) {
        for (let j = i + 1; j < crew.length; j++) {
          const a = crew[i]
          const b = crew[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const far = Math.hypot(dx, dy)
          if (far >= KERBAL_ROOM) continue
          const nx = far ? dx / far : 1
          const ny = far ? dy / far : 0
          const overlap = (KERBAL_ROOM - far) / 2
          a.x -= nx * overlap
          a.y -= ny * overlap
          b.x += nx * overlap
          b.y += ny * overlap
          a.vx = -nx * 30
          a.vy = -ny * 22
          b.vx = nx * 30
          b.vy = ny * 22
          a.bumped = b.bumped = s.t
          bumps.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, at: s.t })
        }
      }
      // The rocket runs kerbals over: one it touches is flung away from the
      // spot where it was struck (straight off its side, or ahead of its
      // nose), carried along with some of the rocket's own speed, and sent
      // tumbling. The rocket is taken as a rod with rounded ends.
      if (rocket.alive) {
        const reach = ROCKET_W / 2 - 4
        for (const a of crew) {
          const cx = Math.max(rocket.x - reach, Math.min(rocket.x + reach, a.x)) // nearest point on the rod
          const dx = a.x - cx
          const dy = a.y - rocket.y
          const far = Math.hypot(dx, dy)
          if (far >= ROCKET_HIT) continue
          const nx = far ? dx / far : 0
          const ny = far ? dy / far : rand() < 0.5 ? -1 : 1
          a.x = cx + nx * ROCKET_HIT // pushed clear at once, so it is struck only once
          a.y = rocket.y + ny * ROCKET_HIT
          a.vx = nx * 90 + rocket.vx * 1.4
          a.vy = ny * 90 + rocket.vy
          a.bumped = a.flung = s.t
          bumps.push({ x: cx + nx * 6, y: rocket.y + ny * 6, at: s.t })
        }
      }
      bumps = bumps.filter((b) => s.t - b.at < 0.35)
      // the rocket's smoke: a puff from the nozzle every moment, which stays
      // where it was made (the rocket flies on) and drifts a little
      if (rocket.alive && s.t >= nextPuff) {
        const back = rocket.vx > 0 ? -1 : 1
        puffs.push({ x: rocket.x + back * (ROCKET_W / 2 + 6), y: rocket.y + (rand() - 0.5) * 2, at: s.t, life: 1.1 + rand() * 0.7, size: 2 + rand() * 1.5, vx: back * 3, vy: (rand() - 0.5) * 3 })
        nextPuff = s.t + 0.07
      }
      for (const p of puffs) {
        p.x += p.vx * dt
        p.y += p.vy * dt
      }
      puffs = puffs.filter((p) => s.t - p.at < p.life)
      for (const thing of things()) {
        if (!thing.alive) {
          // shot down: a new one comes in from the side after a moment
          if (s.t >= thing.back) launch(thing, s, thing.speed)
          continue
        }
        thing.x += thing.vx * dt
        thing.y += thing.vy * dt
        clearOfFish(thing, 34, 12)
        clearOfCards(thing, thing === rocket ? 34 : 30, 14)
        if (thing.x < -45 || thing.x > s.cols + 45 || thing.y < -20) launch(thing, s, Math.abs(thing.vx))
      }
      blasts = blasts.filter((b) => s.t - b.at < 0.6)

      // The kerbals fire at the pointer, one at a time: shots are always a
      // good moment apart, so no two guns ever go off together.
      if (s.pointer.active && s.t >= nextShot) {
        shooter = (shooter + 1 + Math.floor(rand() * (crew.length - 1))) % crew.length
        const a = crew[shooter]
        const aim = aimOf(a, s.pointer)
        bolts.push({ x: a.x + (s.pointer.x < a.x ? -8 : 8) + aim.dx * 6, y: a.y + 3 + aim.dy * 6, dx: aim.dx, dy: aim.dy, colour: a.laser, by: a })
        nextShot = s.t + 0.45 + rand() * 0.9
      }
      // a bolt flies on in a straight line, past where it was aimed, until it
      // leaves the screen or hits something
      for (const bolt of bolts) {
        bolt.x += bolt.dx * BOLT_SPEED * dt
        bolt.y += bolt.dy * BOLT_SPEED * dt
        // the fish: a shield goes up round it and the bolt is gone
        if (fish && Math.hypot(bolt.x - fish.x, (bolt.y - fish.y) * 1.5) < fish.r) {
          bolt.spent = true
          shieldAt = s.t
          shieldHit = Math.atan2((bolt.y - fish.y) * 1.5, bolt.x - fish.x)
          shieldColour = bolt.colour
          continue
        }
        // the postcard: the bolt goes out against it with a small star
        if (cards.some((box) => inBox(box, bolt.x, bolt.y, 1))) {
          bolt.spent = true
          bumps.push({ x: bolt.x - bolt.dx * 2, y: bolt.y - bolt.dy * 2, at: s.t })
          continue
        }
        // another kerbal: it is knocked out, and a new one is thrown in from the side
        for (const a of crew) {
          if (a === bolt.by || bolt.spent || Math.hypot(bolt.x - a.x, bolt.y - a.y) > 8) continue
          bolt.spent = true
          blasts.push({ x: a.x, y: a.y, at: s.t })
          const fromLeft = rand() < 0.5
          a.x = fromLeft ? -16 : s.cols + 16
          a.y = s.rows * (0.2 + rand() * 0.45)
          a.vx = (fromLeft ? 1 : -1) * 110 // in fast; it slows to a drift (see above)
          a.vy = (rand() - 0.5) * 2
        }
        for (const thing of things()) {
          if (!thing.alive || Math.hypot(bolt.x - thing.x, (bolt.y - thing.y) * 1.6) > thing.r) continue
          thing.alive = false
          thing.back = s.t + 1.6 // a new one comes in from the side after a moment
          blasts.push({ x: thing.x, y: thing.y, at: s.t })
          bolt.spent = true
        }
      }
      bolts = bolts.filter((bolt) => !bolt.spent && bolt.x > -12 && bolt.x < s.cols + 12 && bolt.y > -12 && bolt.y < s.rows + 12)
    },
    draw(s) {
      // its two fighters, one a little behind the other
      if (fighters.alive) {
        const back = fighters.vx > 0 ? -1 : 1
        s.sprite(FIGHTER, FIGHTER_COLOURS, fighters.x - 5, fighters.y - 5)
        s.sprite(FIGHTER, FIGHTER_COLOURS, fighters.x - 5 + back * 14, fighters.y + 3)
      }
      // the satellite, its light blinking, a glint crossing its cells every few seconds
      if (sat.alive) {
        const sweep = Math.floor(((s.t % 5) / 5) * 2.6 * SAT_GLINT_STEPS)
        const frame = sweep < SAT_GLINT_STEPS ? SATELLITE_FRAMES[sweep] : SATELLITE_STILL
        s.sprite(frame, SATELLITE_COLOURS[Math.floor(s.t / 0.6) % 2], sat.x - SAT_W / 2 - 1, sat.y - SAT_H / 2 - 1)
      }
      // the rocket's smoke, behind it: round puffs that swell, then shrink away
      for (const p of puffs) {
        const u = (s.t - p.at) / p.life
        const r = Math.round(p.size * (u < 0.25 ? 0.5 + u * 2 : 1.5 * (1 - u) + 0.3))
        if (r < 1) continue
        for (let dy = -r; dy <= r; dy++) {
          const half = Math.round(Math.sqrt(r * r - dy * dy))
          s.rect(SMOKE[dy > r / 3 ? 1 : 0], p.x - half, p.y + dy, half * 2 + 1, 1)
        }
      }
      // the rocket, its flame flickering behind it: a white core inside yellow, orange and red
      if (rocket.alive) {
        const back = rocket.vx > 0 ? -1 : 1
        const fx = rocket.x + back * (ROCKET_W / 2 + 1) // where the bell's mouth is
        const flicker = Math.floor(s.t / 0.06) % 4
        const long = 8 + [0, 3, 1, 4][flicker]
        // outermost first: the red is as wide as the bell and the longest, the core thin and short
        for (let i = FLAME.length - 1; i >= 0; i--) {
          const len = Math.round(long * (0.3 + i * 0.25))
          for (let k = 0; k < len; k++) {
            const h = Math.round((i + 1) * (1 - k / len))
            s.rect(FLAME[i], fx + back * k, rocket.y - h, 1, h * 2 + 1)
          }
        }
        s.sprite(ROCKET, ROCKET_COLOURS, rocket.x - ROCKET_W / 2 - 1, rocket.y - ROCKET_H / 2 - 1, rocket.vx < 0)
      }
      // the kerbals: they turn to face the pointer, and carry a small laser gun
      for (const a of crew) {
        // just after a knock it is shaken about: a quick rattle from side to side, arms out
        const dazed = s.t - (a.bumped ?? -9) < 0.3
        const rattle = dazed ? (Math.floor(s.t / 0.04) % 2 ? 1 : -1) : 0
        const bob = Math.sin(s.t * 1.3 + a.phase) * 2
        // one the rocket has struck tumbles for a moment: it turns over and over, arms out
        const tumbling = s.t - (a.flung ?? -9) < 0.9
        const left = tumbling ? Math.floor(s.t / 0.08) % 2 === 0 : s.pointer.active ? s.pointer.x < a.x : a.vx < 0
        s.sprite(KERBAL[dazed || tumbling ? 1 : Math.floor(s.t / 0.45 + a.phase) % 2], a.suit, a.x - 8 + rattle, a.y + bob - 8, left)
        // its gun: held out in front, pointing wherever the pointer is
        const aim = aimOf(a, s.pointer)
        const hx = a.x + (left ? -8 : 8)
        const hy = a.y + bob + 3
        s.line('#8a93a6', hx, hy, hx + aim.dx * 4, hy + aim.dy * 4)
        s.line('#8a93a6', hx, hy + 1, hx + aim.dx * 4, hy + 1 + aim.dy * 4)
        s.rect(a.laser, hx + aim.dx * 5, hy + aim.dy * 5, 1, 2)
      }
      // where two kerbals have knocked into each other: a star that bursts and is gone
      for (const b of bumps) {
        const u = (s.t - b.at) / 0.35
        const r = 2 + Math.round(u * 6)
        if (u < 0.4) s.rect('#ffffff', b.x - 1, b.y - 1, 3, 3)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) s.rect(dx && dy ? '#f9d77a' : '#ffffff', b.x + dx * r, b.y + dy * r, u < 0.5 ? 2 : 1, u < 0.5 ? 2 : 1)
      }
      // the bolts: a short streak of light in the gun's colour, white at its head
      for (const bolt of bolts) {
        s.line(bolt.colour, bolt.x - bolt.dx * BOLT_LENGTH, bolt.y - bolt.dy * BOLT_LENGTH, bolt.x, bolt.y)
        s.line(bolt.colour, bolt.x - bolt.dx * BOLT_LENGTH, bolt.y - bolt.dy * BOLT_LENGTH + 1, bolt.x, bolt.y + 1)
        s.rect('#ffffff', bolt.x - 1, bolt.y, 2, 2)
      }
      // The fish's shield: a dome of blue energy that snaps up round it when a
      // bolt arrives. A faint flat fill, a double rim, a honeycomb of cells
      // that lights up in a wave running round from where the bolt struck, a
      // white flash at that spot, and the bolt's sparks flying off it.
      const up = (s.t - shieldAt) / 0.7
      if (fish && up >= 0 && up < 1) {
        const rx = fish.r + 2
        const ry = rx * 0.66
        const on = (x, y) => (x / rx) ** 2 + (y / ry) ** 2
        // how far round from the strike a point is (0..pi), and the wave that runs there
        const round = (x, y) => Math.abs(((Math.atan2(y * 1.5, x) - shieldHit + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
        const front = up * 1.8 * Math.PI
        const fading = up > 0.65 // it breaks up as it goes: every other pixel drops out
        for (let y = -Math.ceil(ry) - 1; y <= ry + 1; y++) {
          for (let x = -Math.ceil(rx) - 1; x <= rx + 1; x++) {
            const d = on(x, y)
            if (d > 1.12 || (fading && (x + y) & 1)) continue
            const behind = front - round(x, y) // > 0: the wave has passed here
            const lit = behind > 0 && behind < 0.9
            let colour = null
            if (d > 0.86) colour = lit ? '#ffffff' : d > 1 ? '#2f8fc4' : '#7fdcfa' // the rim, two pixels deep
            else if ((x + (y & 2 ? 2 : 0)) % 4 === 0 && y % 2 === 0) colour = lit ? '#d9f3ff' : behind > 0 ? '#2f8fc4' : null // the cells
            else if (!fading && (x + y) % 2 === 0) colour = 'rgb(127 220 250 / 0.22)' // the fill
            if (colour) s.rect(colour, fish.x + x, fish.y + y, 1, 1)
          }
        }
        // where it struck: a flash, then sparks thrown back off the shield
        const hx = fish.x + Math.cos(shieldHit) * rx
        const hy = fish.y + Math.sin(shieldHit) * ry
        if (up < 0.25) {
          s.rect('#ffffff', hx - 3, hy - 1, 7, 2)
          s.rect('#ffffff', hx - 1, hy - 3, 2, 7)
        }
        for (let i = 0; i < 7; i++) {
          const angle = shieldHit + (i - 3) * 0.32
          const far = 3 + up * (16 + (i % 3) * 6)
          s.rect(i % 2 ? shieldColour : '#ffffff', hx + Math.cos(angle) * far, hy + Math.sin(angle) * far * 0.8, up < 0.5 ? 2 : 1, up < 0.5 ? 2 : 1)
        }
      }
      // what is left of anything that was hit: a flash, and bits flying outwards
      for (const b of blasts) {
        const u = (s.t - b.at) / 0.6
        const core = Math.round(9 * (1 - u))
        if (u < 0.5) s.rect(BLAST[u < 0.2 ? 0 : 1], b.x - core / 2, b.y - core / 2, core, core)
        for (let i = 0; i < 10; i++) {
          const angle = (i / 10) * Math.PI * 2 + b.at
          const far = 4 + u * (14 + (i % 3) * 5)
          s.rect(BLAST[i % 3], b.x + Math.cos(angle) * far, b.y + Math.sin(angle) * far, u < 0.5 ? 2 : 1, u < 0.5 ? 2 : 1)
        }
      }
    },
  }
}

// ====================== hell ======================
const ROCK = '#1c0707'
const ROCK_LIT = '#3a1010'
const FIRE = ['#b3202a', '#ef8a2a', '#f9d77a']
// a small demon: r body · h horns · W eye · k ink · m mouth · t tail
const DEMON = ['walk', 'step'].map((pose) =>
  outlined([
    '.h......h..',
    '.hh....hh..',
    '..rrrrrr...',
    '.rrrrrrrr..',
    '.rWkrrWkr..',
    '.rrrrrrrr.t',
    '.rrmWWmrr.t',
    '..rrrrrr.tt',
    '..rrrrrrtt.',
    pose === 'walk' ? '..rr..rr...' : '.rr....rr..',
    pose === 'walk' ? '..rr..rr...' : '.rr....rr..',
  ]),
)
const DEMONS = [
  { r: '#d8384a', h: '#f3efdd', W: '#ffffff', k: INK, o: INK, m: '#6b0f1c', t: '#9c2233' },
  { r: '#ef8a2a', h: '#f3efdd', W: '#ffffff', k: INK, o: INK, m: '#7a3a0a', t: '#a8501a' },
  { r: '#8c3ab0', h: '#f3efdd', W: '#ffffff', k: INK, o: INK, m: '#3a124f', t: '#5e2379' },
]
// a bat, wings up and wings down: b body · W eye
const BAT = [
  ['bb....b.b....bb', 'bbbb.bbbbb.bbbb', '.bbbbbWbWbbbbb.', '..bbbbbbbbbbb..', '....bb.b.bb....'],
  ['......b.b......', '..bbbbbbbbbbb..', '.bbbbbWbWbbbbb.', 'bbbb.bbbbb.bbbb', 'bb....bbb....bb'],
]
const BAT_COLOURS = { b: '#16070f', W: '#f9d77a' }
// How a demon gets past things: a vault this far, this high, taking this
// long. A small one over another demon, a huge one over the dog's house.
const VAULT = { far: 28, high: 15, time: 0.6 }
const HOUSE_VAULT = { far: 128, high: 84, time: 1.5 }
const SPACE_BETWEEN = 13 // the least room between two demons on the ground
const FORK = ['k.k.k', 'k.k.k', 'kkkkk', '..k..', '..k..', '..k..', '..k..', '..k..', '..k..', '..k..', '..k..']
// The dog at its table, in profile. (Tunahan likes this drawing: keep it.)
//   d coat · e ear · k ink (eye, nose) · m mouth · t tail
const DOG = outlined([
  '....ee...........',
  '...eeddddd.......',
  '..eedddddddd.....',
  '..eeddkdddddd....',
  '..eedddddddddkk..',
  '...ddddddddddd...',
  '...dddddmmmm.....',
  '....dddddd.......',
  '....ddddddd......',
  '...dddddddddddd..',
  '...ddddddddd.dd..',
  '...ddddddddd.....',
  '..dddddddddd.....',
  '..ddddddddddd....',
  't.dddddddddddd...',
  'tt.ddd....dddd...',
  '.ttddd....dddd...',
])
const DOG_COLOURS = { d: '#e0a84a', e: '#a8642a', k: INK, o: INK, m: '#7a3a0a', t: '#a8642a' }
// the house it sits in: its wall and the wall's boards, its roof and the roof's tiles
const WALL = '#6b2a1c'
const WALL_DK = '#4a1a12'
const ROOF = '#8c3a1e'
const ROOF_DK = '#5e2412'
// 3 x 5 letters, just the ones the dog needs
const LETTERS = {
  t: '.X. XXX .X. .X. ..X',
  h: 'X.. X.. XX. X.X X.X',
  i: '.X. ... .X. .X. .X.',
  s: '.XX X.. .X. ..X XX.',
  f: '.XX X.. XX. X.. X..',
  n: '... XX. X.X X.X X.X',
  e: '... .X. XXX X.. .XX',
}
const MUG = ['kkkkk.', 'kwwwkk', 'kwwwkk', '.kkk..']
const MUG_COLOURS = { k: INK, w: '#ffffff' }

// Steve (fan art of Minecraft's player, asked for by name), in profile and
// facing right, as blocky as the game: a square head with the hair over the
// top and the back, a cyan shirt, an arm that swings, blue trousers and grey
// shoes. Four steps of a walk; the back leg is a shade darker.
//   H hair · s skin · S its shade · E eye white · e eye · m beard · C shirt ·
//   c sleeve · L front leg · l back leg · B shoes · k ink
const STEVE_HEAD = ['HHHHHHH', 'HHHHHHH', 'HHsssss', 'HssssEe', 'Hssssss', 'HSssmms', '.Ssmmm.']
const STEVE = (() => {
  const legs = {
    together: ['.LLLL..', '.LLLL..', '.LLLL..', '.LLLL..', '.LLLL..', '.BBBB..'],
    apart: ['.lLLL..', 'llLLL..', 'll..LL.', 'll..LL.', 'l...LL.', 'BB..BBB'],
    other: ['.LlllL.', 'LLllll.', 'LL..ll.', 'LL..ll.', 'L...ll.', 'BB..BBB'],
  }
  const arms = { down: ['..cc', '..cc', '..ss', '..ss', '..ss'], fore: ['..cc', '..ccs', '...ss', '....ss', '.....'], back: ['..cc', '.ccc', 'ss..', 's...', '.....'] }
  const frame = (leg, arm) => {
    const body = ['.CCCC..', '.CCCC..', '.CCCC..', '.CCCC..', '.CCCC..']
    const g = [...STEVE_HEAD, ...body, ...legs[leg]].map((row) => [...row.padEnd(8, '.')])
    arms[arm].forEach((row, y) => [...row].forEach((c, x) => c !== '.' && (g[STEVE_HEAD.length + y][x] = c)))
    return outlined(g.map((row) => row.join('')))
  }
  return { stand: frame('together', 'down'), walk: [frame('apart', 'back'), frame('together', 'down'), frame('other', 'fore'), frame('together', 'down')] }
})()
const STEVE_COLOURS = { H: '#4a2f1a', s: '#c99a6e', S: '#a8784e', E: '#ffffff', e: '#4a3a8c', m: '#6b4a2e', C: '#2fb3b8', c: '#1f8a8f', L: '#3a3fa0', l: '#2a2d78', B: '#6b6b6b', k: INK, o: INK }
// A nether portal, as in the game: a frame of obsidian blocks, 4 wide and 5
// tall, round a sheet of purple that swirls. Each block is BLOCK pixels.
const BLOCK = 6
const PORTAL_W = 4 * BLOCK
const PORTAL_H = 5 * BLOCK
const OBSIDIAN = (() => {
  const g = blank(PORTAL_W, PORTAL_H)
  const fleck = mulberry(9)
  for (let y = 0; y < PORTAL_H; y++) {
    for (let x = 0; x < PORTAL_W; x++) {
      const inside = x >= BLOCK && x < PORTAL_W - BLOCK && y >= BLOCK && y < PORTAL_H - BLOCK
      if (inside) continue
      const edge = x % BLOCK === BLOCK - 1 || y % BLOCK === BLOCK - 1 // the seam between blocks
      const v = fleck()
      g[y][x] = edge ? 'q' : v < 0.12 ? 'p' : v < 0.2 ? 'P' : 'O'
    }
  }
  return rowsOf(inked(g, false)) // (the opening stays open: the swirl is drawn behind it)
})()
const OBSIDIAN_COLOURS = { O: '#140b22', q: '#0a0612', p: '#3a2160', P: '#5a3a8a', k: INK, o: INK }
const SWIRL = ['#3a0a78', '#5a1aa8', '#7a2bd6', '#b06cff'] // dark to light
const STEVE_ROOM = 10 // how near a demon and Steve may come on the ground

function hell() {
  let imps = []
  let vaulter = null // the one demon in the air, if any: never two at once
  let bats = []
  let embers = []
  let crust = null
  // Steve and his portal (only where there is room for them beside the house):
  //   state  'out' walking about · 'home' going back in · 'away' in the nether
  let portal = null // { x } the portal's middle, or null on a narrow screen
  let steve = null // { x, dir, state, until, walked, rest }
  let motes = [] // purple specks drifting off the portal: { x, y, at, life, vx, vy }
  const rand = Math.random

  // flames: a row of tongues whose height flickers; three colours, one inside the other
  function flames(s, base, tall, speed, from = 0, to = s.cols) {
    for (let x = from; x < to; x += 2) {
      const h = tall * (0.45 + 0.3 * Math.sin(x * 0.37 + s.t * speed) + 0.25 * Math.sin(x * 0.11 - s.t * speed * 0.6 + 2))
      FIRE.forEach((colour, i) => {
        const part = Math.max(0, Math.round(h * (1 - i * 0.34)))
        if (part) s.rect(colour, x, base - part, 2, part)
      })
    }
  }

  return {
    fill: true,
    init(s) {
      const count = 3
      imps = Array.from({ length: count }, (_, i) => ({ x: (s.cols * (i + 0.5)) / count, dir: i % 2 ? -1 : 1, palette: DEMONS[i % DEMONS.length], fork: i % 2 === 0, walked: i * 3, hop: 0, turn: 2 + rand() * 4 }))
      vaulter = null
      // bats, each on a slow wavy course of its own across the upper air
      bats = Array.from({ length: Math.max(3, Math.min(6, Math.floor(s.cols / 60))) }, (_, i) => ({ x: rand() * s.cols, y: s.rows * (0.2 + rand() * 0.3), v: (i % 2 ? -1 : 1) * (12 + rand() * 10), phase: rand() * 10, swing: 4 + rand() * 6 }))
      embers = []
      // the portal stands between the house and the right-hand edge, if it fits
      const middle = s.cols / 2
      const room = s.cols - (middle + 56)
      portal = room >= 44 ? { x: Math.round(middle + 56 + Math.max(22, room * 0.5)) } : null
      steve = portal ? { x: portal.x - 10, dir: -1, state: 'out', until: 8 + rand() * 8, walked: 0, rest: 0 } : null
      motes = []
      // the crust overhead: the underside of the sea floor, hanging down in teeth
      const jag = mulberry(13)
      crust = s.layer((g) => {
        for (let x = 0; x < s.cols; x += 3) {
          const deep = 5 + Math.floor(jag() * 9) + (jag() < 0.12 ? 10 : 0)
          g.fillStyle = ROCK
          g.fillRect(x, 0, 3, deep)
          g.fillRect(x + 1, deep, 1, 2 + Math.floor(jag() * 3))
          g.fillStyle = ROCK_LIT
          g.fillRect(x, deep - 1, 3, 1)
        }
      })
    },
    pose() {},
    update(s, dt) {
      const mid = s.cols / 2
      const house = (x) => Math.abs(x - mid) < 56 // the dog's house: they do not walk through it
      // Steve, when he is about, is someone to get past like any demon
      const steveOut = steve && steve.state !== 'away'
      const taken = (x, but) => imps.some((b) => b !== but && Math.abs(b.x - x) < SPACE_BETWEEN) || (steveOut && Math.abs(steve.x - x) < SPACE_BETWEEN)
      const leap = (a, vault) => {
        vaulter = a
        a.vault = vault
        a.hop = vault.time
      }
      const pointer = s.pointer
      for (const a of imps) {
        if (a === vaulter) {
          // in the air: carried forward until it lands
          a.hop -= dt
          a.x += a.dir * (a.vault.far / a.vault.time) * dt
          if (a.hop <= 0) {
            a.hop = 0
            vaulter = null
            // landed on someone after all? Then straight up again, onwards
            // (or back, if that would take it off the screen or into the house)
            if (taken(a.x, a)) {
              const on = a.x + a.dir * VAULT.far
              if (on < 12 || on > s.cols - 12 || house(on)) a.dir = -a.dir
              leap(a, VAULT)
            }
          }
          continue
        }
        // they run from the pointer when it comes near them
        const scared = pointer.active && Math.abs(pointer.x - a.x) < 46 && pointer.y > s.rows - 70
        if (scared) a.dir = Math.sign(a.x - pointer.x) || a.dir
        a.turn -= dt
        if (a.turn < 0) {
          a.turn = 2 + rand() * 5
          if (!scared && rand() < 0.5) a.dir = -a.dir
        }
        if (a.x < 10) a.dir = 1
        if (a.x > s.cols - 10) a.dir = -1
        // at the dog's house: over the roof in one great leap, if nobody else
        // is in the air and the far side is clear; otherwise turn back
        if (house(a.x + a.dir * 3)) {
          const land = a.x + a.dir * HOUSE_VAULT.far
          const over = Math.sign(mid - a.x) === a.dir && !house(land) && land > 12 && land < s.cols - 12 && !taken(land, a)
          if (!vaulter && over) {
            leap(a, HOUSE_VAULT)
            continue
          }
          a.dir = Math.sign(a.x - mid) || 1
        }
        const step = a.dir * (scared ? 34 : 14) * dt
        a.x += step
        a.walked += Math.abs(step)
      }
      // Two demons never stand on top of each other. When two meet, one of
      // them vaults over the other, if nobody else is in the air and there
      // is room to land; otherwise they both turn back.
      for (const a of imps) {
        for (const b of imps) {
          if (a === b || a === vaulter || b === vaulter || Math.abs(a.x - b.x) >= SPACE_BETWEEN) continue
          const towards = Math.sign(b.x - a.x) || 1
          const land = a.x + towards * VAULT.far
          const free = !house(land) && land > 12 && land < s.cols - 12 && !imps.some((c) => c !== a && c !== b && Math.abs(c.x - land) < SPACE_BETWEEN)
          if (!vaulter && a.dir === towards && free) {
            leap(a, VAULT)
          } else {
            // step apart, each back the way it came
            const gap = (SPACE_BETWEEN - Math.abs(a.x - b.x)) / 2
            a.x -= towards * gap
            b.x += towards * gap
            a.dir = -towards
            b.dir = towards
          }
        }
      }
      // Steve is got past the same way: vaulted over, if there is room to land, or turned back from
      if (steveOut) {
        for (const a of imps) {
          if (a === vaulter || Math.abs(a.x - steve.x) >= STEVE_ROOM + 3) continue
          const towards = Math.sign(steve.x - a.x) || 1
          const land = a.x + towards * VAULT.far
          if (!vaulter && a.dir === towards && !house(land) && land > 12 && land < s.cols - 12 && !taken(land, a)) leap(a, VAULT)
          else {
            a.x = steve.x - towards * (STEVE_ROOM + 3)
            a.dir = -towards
          }
        }
      }
      // and whatever the above left too close (a landing, a chase): ease them apart
      for (let pass = 0; pass < 4; pass++) {
        const ground = imps.filter((a) => a !== vaulter).sort((a, b) => a.x - b.x)
        for (let i = 1; i < ground.length; i++) {
          const short = SPACE_BETWEEN - (ground[i].x - ground[i - 1].x)
          if (short <= 0) continue
          ground[i - 1].x -= short / 2
          ground[i].x += short / 2
        }
      }
      // Steve: out of the portal, a wander along his side of the house (a
      // stop now and then to look about), and back in after a while, or at
      // once, at a run, if the pointer comes near him
      if (steve) {
        const burst = (x, y, n) => {
          for (let i = 0; i < n; i++) motes.push({ x, y: y - rand() * 16, at: s.t, life: 0.6 + rand() * 0.6, vx: (rand() - 0.5) * 30, vy: -6 - rand() * 14 })
        }
        const ground = s.rows - 12
        if (steve.state === 'away') {
          if (s.t >= steve.until) {
            steve.state = 'out'
            steve.x = portal.x
            steve.dir = -1
            steve.until = s.t + 10 + rand() * 10
            burst(portal.x, ground - 4, 12)
          }
        } else {
          const near = s.pointer.active && Math.abs(s.pointer.x - steve.x) < 34 && s.pointer.y > s.rows - 70
          if (near || (steve.state === 'out' && s.t >= steve.until)) steve.state = 'home'
          const lo = mid + 64 // his side of the house
          const hi = s.cols - 8
          if (steve.state === 'home') {
            steve.dir = Math.sign(portal.x - steve.x) || 1
            steve.rest = 0
            if (Math.abs(portal.x - steve.x) < 1.5) {
              steve.state = 'away'
              steve.until = s.t + 4 + rand() * 6
              burst(portal.x, ground - 4, 12)
            }
          } else {
            steve.rest -= dt
            if (steve.rest < -3 - rand() * 4) {
              steve.rest = 0.8 + rand() * 1.6 // a stop to look about
              if (rand() < 0.5) steve.dir = -steve.dir
            }
            if (steve.x < lo) steve.dir = 1
            if (steve.x > hi) steve.dir = -1
          }
          // a demon in his way: he waits for it (it will vault him) or, out walking, turns round
          const blocked = imps.some((b) => b !== vaulter && Math.sign(b.x - steve.x) === steve.dir && Math.abs(b.x - steve.x) < STEVE_ROOM + 4)
          if (blocked && steve.state === 'out') steve.dir = -steve.dir
          if (!blocked && steve.rest <= 0 && steve.state !== 'away') {
            const stride = steve.dir * (steve.state === 'home' ? (near ? 30 : 16) : 9) * dt
            steve.x += steve.state === 'home' && Math.abs(portal.x - steve.x) < Math.abs(stride) ? portal.x - steve.x : stride
            steve.walked += Math.abs(stride)
          }
        }
        // the portal gives off a purple speck now and then
        if (rand() < dt * 5) motes.push({ x: portal.x + (rand() - 0.5) * 12, y: ground - 6 - rand() * 18, at: s.t, life: 1 + rand(), vx: (rand() - 0.5) * 4, vy: -3 - rand() * 5 })
        for (const m of motes) {
          m.x += m.vx * dt
          m.y += m.vy * dt
        }
        motes = motes.filter((m) => s.t - m.at < m.life)
      }
      // the postcard: bats fly over or under it, never behind it
      const cards = postcardsOf(s)
      for (const bat of bats) {
        for (const box of cards) {
          if (!inBox(box, bat.x, bat.y, 22, bat.swing + 8)) continue
          const away = bat.y < (box.t + box.b) / 2 ? -1 : 1
          bat.y += away * 40 * dt
        }
        bat.y = Math.max(16, Math.min(s.rows - 70, bat.y))
      }
      for (const bat of bats) {
        bat.x += bat.v * dt
        if (bat.x < -20) bat.x = s.cols + 20
        if (bat.x > s.cols + 20) bat.x = -20
      }
      if (rand() < dt * 14) embers.push({ x: rand() * s.cols, y: s.rows - 20, v: 8 + rand() * 14, life: 2 + rand() * 3, drift: (rand() - 0.5) * 6 })
      for (const e of embers) {
        e.y -= e.v * dt
        e.x += e.drift * dt
        e.life -= dt
      }
      embers = embers.filter((e) => e.life > 0 && e.y > 16 && !cards.some((box) => inBox(box, e.x, e.y, 1)))
    },
    draw(s) {
      const floor = s.rows - 12 // the top of the rock everyone stands on
      const mid = Math.round(s.cols / 2)
      s.blit(crust)
      // the big fire at the back, the nether portal, then the rock floor in front of both
      flames(s, floor, 30, 3.2)
      if (portal) {
        // the portal stands behind the floor: its bottom row of blocks is
        // sunk below the rock's edge, and its sheet of purple swirls
        const px = portal.x - PORTAL_W / 2
        const py = floor - PORTAL_H + BLOCK
        for (let y = BLOCK; y < PORTAL_H - BLOCK; y++) {
          for (let x = BLOCK; x < PORTAL_W - BLOCK; x++) {
            const u = x - PORTAL_W / 2
            const v = y - PORTAL_H / 2
            const wave = Math.sin(Math.hypot(u, v * 0.7) * 0.9 - s.t * 3 + Math.atan2(v, u) * 2) + Math.sin(x * 0.8 + y * 0.5 + s.t * 1.7) * 0.6
            s.rect(SWIRL[Math.max(0, Math.min(3, Math.floor((wave + 1.6) * 1.25)))], px + x, py + y, 1, 1)
          }
        }
        s.sprite(OBSIDIAN, OBSIDIAN_COLOURS, px - 1, py - 1)
      }
      s.rect(ROCK, 0, floor, s.cols, 12)
      s.rect(ROCK_LIT, 0, floor, s.cols, 1)
      for (const e of embers) s.rect(e.life > 1.2 ? '#f9d77a' : '#ef8a2a', e.x, e.y, 1, 1)

      // the bats, flapping
      for (const bat of bats) s.sprite(BAT[Math.floor(s.t / 0.16 + bat.phase) % 2], BAT_COLOURS, bat.x - 7, bat.y + Math.sin(s.t * 1.7 + bat.phase) * bat.swing)

      // the demons, some with a pitchfork
      const demon = (a) => {
        const map = DEMON[Math.floor(a.walked / 2.5) % 2]
        // (the one vaulting is off the ground from its first frame to its last)
        const up = a === vaulter ? Math.max(1, Math.round(Math.sin((a.hop / a.vault.time) * Math.PI) * a.vault.high)) : 0
        const x = Math.round(a.x) - 6
        const y = floor - map.length + 1 - up
        if (a.fork) s.sprite(FORK, { k: '#c8c0a0' }, x + (a.dir > 0 ? 12 : -4), y)
        s.sprite(map, a.palette, x, y, a.dir < 0)
      }
      // the portal's purple specks, and Steve when he is about, in front of the floor's edge
      if (portal) {
        for (const m of motes) s.rect(s.t - m.at < m.life * 0.5 ? SWIRL[3] : SWIRL[2], m.x, m.y, 1, 1)
        if (steve.state !== 'away') {
          const moving = steve.rest <= 0
          const map = moving ? STEVE.walk[Math.floor(steve.walked / 2.2) % 4] : STEVE.stand
          s.sprite(map, STEVE_COLOURS, Math.round(steve.x) - 5, floor - map.length + 1, steve.dir < 0)
        }
      }
      for (const a of imps) if (a !== vaulter) demon(a)

      // The dog, in its house: a roof (on fire), a back wall with a picture on it, the fire coming up at both ends of it, and in the middle a
      // table, a mug of coffee, and the dog, perfectly content.
      const left = mid - 46
      const top = floor - 44
      // the roof: a wide gable of tiles, with a chimney, and flames along its ridge
      const peak = 22
      for (let k = 0; k <= peak; k++) {
        const half = 52 - Math.round((k * 50) / peak)
        const y = top - 1 - k
        s.rect(INK, mid - half - 1, y, half * 2 + 2, 1)
        if (half > 1) s.rect(k % 4 === 0 ? ROOF_DK : ROOF, mid - half, y, half * 2, 1)
      }
      s.rect(INK, mid + 22, top - 24, 9, 16)
      s.rect(WALL, mid + 23, top - 23, 7, 14)
      s.rect(INK, mid + 21, top - 25, 11, 2)
      // The roof is well alight: flames stand on the tiles all the way along,
      // taller in three places where it has really caught, and one comes out
      // of the chimney.
      for (let x = mid - 48; x < mid + 48; x += 2) {
        const base = top - 1 - Math.round(((52 - Math.abs(x - mid)) * peak) / 50)
        const hot = Math.max(...[-30, -4, 36].map((at) => Math.exp(-(((x - mid - at) / 9) ** 2))))
        const tall = (5 + 17 * hot) * (0.55 + 0.25 * Math.sin(x * 0.45 + s.t * 5.2) + 0.2 * Math.sin(x * 0.17 - s.t * 3.4 + 1))
        FIRE.forEach((colour, i) => {
          const part = Math.max(0, Math.round(tall * (1 - i * 0.34)))
          if (part) s.rect(colour, x, base - part, 2, part)
        })
      }
      flames(s, top - 25, 10, 5, mid + 23, mid + 30)
      s.rect(INK, left - 1, top - 1, 94, 45)
      s.rect(WALL, left, top, 92, 44)
      for (let x = left + 7; x < left + 92; x += 8) s.rect(WALL_DK, x, top, 1, 44) // boards
      s.rect(WALL_DK, left, floor - 5, 92, 5) // skirting
      // a picture, hanging crooked
      s.rect(INK, left + 66, top + 8, 15, 12)
      s.rect('#f3efdd', left + 67, top + 9, 13, 10)
      s.rect('#2f6fb5', left + 68, top + 10, 11, 5)
      s.rect('#3d8f5a', left + 68, top + 15, 11, 3)
      flames(s, floor, 26, 4.4, left, left + 20)
      flames(s, floor, 30, 4.1, left + 70, left + 92)
      flames(s, floor, 9, 5.5, left + 20, left + 70)
      s.rect(INK, mid + 2, floor - 13, 26, 2) // the table
      s.rect('#b07a45', mid + 3, floor - 13, 24, 1)
      s.rect(INK, mid + 14, floor - 11, 2, 11)
      s.rect(INK, mid - 14, floor - 7, 13, 1) // the chair
      s.rect(INK, mid - 14, floor - 20, 1, 20)
      s.rect(INK, mid - 2, floor - 6, 1, 6)
      s.sprite(DOG, DOG_COLOURS, mid - 17, floor - 7 - DOG.length + 3)
      s.sprite(MUG, MUG_COLOURS, mid + 10, floor - 13 - MUG.length)
      const puff = Math.floor(s.t / 0.4) % 3
      s.rect('rgb(255 255 255 / 0.7)', mid + 12 + (puff % 2), floor - 19 - puff, 1, 2)
      // what the dog has to say about all this, in a bubble over its own head
      const bw = 53
      const bx = mid - 34
      const by = floor - 26 // the bubble's bottom edge
      s.rect(INK, bx + 1, by - 11, bw - 2, 11)
      s.rect(INK, bx, by - 10, bw, 9)
      s.rect('#ffffff', bx + 1, by - 10, bw - 2, 9)
      // its tail points down at the dog's head
      s.rect(INK, mid - 13, by, 3, 1)
      s.rect(INK, mid - 12, by + 1, 1, 1)
      s.rect('#ffffff', mid - 12, by - 1, 1, 2)
      let tx = bx + 4
      for (const ch of 'this is fine') {
        if (ch === ' ') {
          tx += 3
          continue
        }
        LETTERS[ch].split(' ').forEach((row, j) => [...row].forEach((c, i) => c === 'X' && s.rect(INK, tx + i, by - 8 + j, 1, 1)))
        tx += 4
      }

      // whoever is in the air goes in front of the house it may be leaping over
      if (vaulter) demon(vaulter)

      // small flames along the very front
      flames(s, s.rows, 9, 5.2)
    },
  }
}

export const REALM_SCENES = { space: space(), hell: hell() }
