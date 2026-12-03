import { INK, outline } from './tennisSprites.js'

// The portraits on the experience cards: Tunahan, head and shoulders, four
// times over, once for each job. The face is the same every time (drawn
// after his own profile photo: dark, very curly hair, heavy eyebrows, a wide
// smile); the hair's length and the clothes say which job it is.
//
// They are too big to type out pixel by pixel, so they are built: simple
// shapes for the head and shoulders, small typed stamps for the features,
// and the hair as a mass of separate curls, each one a little ball with a
// light side and a dark side. Nothing here touches the DOM.
//
// A portrait is { w, h, rows, palette }: every character of a row is a key
// into the palette.

const W = 44 // the picture inside the frame
const H = 48
const CX = 21.5 // the middle of the face: between columns 21 and 22

// a small seeded generator, so the curls fall the same way every time
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const put = (g, x, y, ch) => {
  if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch
}
// fill every pixel for which `inside(x, y)` holds
function fill(g, inside, ch) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x, y)) g[y][x] = typeof ch === 'function' ? ch(x, y, g[y][x]) : ch
}
const inEllipse = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
// a run of pixels on one row, and the same run mirrored on the other side of the face
function pair(g, y, x0, x1, ch) {
  for (let x = x0; x <= x1; x++) {
    put(g, x, y, ch)
    put(g, W - 1 - x, y, ch)
  }
}

// ---------- the face ----------
//   S skin · s its shade · n a darker shade (nostrils) · b stubble
//   D darkest hair (also the eyebrows) · k ink (lashes, pupils: never outlined)
//   W white (eyes, teeth) · m mouth
const FACE = inEllipse(CX, 24, 9.7, 11.8)

function drawHead(g, { stubble, ears, moustache }) {
  // neck, with the shadow of the chin on it
  fill(g, (x, y) => x >= 18 && x <= 25 && y >= 33 && y <= 39, 'S')
  fill(g, (x, y) => x >= 18 && x <= 25 && y >= 36 && y <= 37, 's')
  if (ears) {
    for (let y = 22; y <= 26; y++) pair(g, y, 11, 12, y === 26 ? 's' : 'S')
    pair(g, 24, 12, 12, 's')
  }
  fill(g, FACE, 'S')
  // the far side of the face is in shade
  fill(g, (x, y) => FACE(x, y) && !inEllipse(CX - 1.6, 23.6, 9.4, 11.6)(x, y), 's')
  if (stubble) fill(g, (x, y) => FACE(x, y) && y >= 29 && !inEllipse(CX, 22.5, 8.1, 10.6)(x, y), 'b')

  // eyebrows: heavy and dark
  pair(g, 19, 15, 18, 'D')
  pair(g, 20, 14, 19, 'D')
  // eyes: a lash line, the white with the pupil in it, a soft lower lid
  pair(g, 22, 15, 18, 'k')
  pair(g, 23, 15, 15, 'W')
  pair(g, 23, 16, 17, 'k')
  pair(g, 23, 18, 18, 'W')
  pair(g, 24, 15, 18, 's')
  // nose
  for (let y = 24; y <= 27; y++) put(g, 22, y, 's')
  for (let x = 20; x <= 23; x++) put(g, x, 28, x === 20 || x === 23 ? 'n' : 's')
  // a moustache, between the nose and the smile
  if (moustache) pair(g, 29, 16, 21, 'D')
  // a wide smile with teeth
  pair(g, 30, 17, 21, 'm')
  pair(g, 31, 18, 21, 'W')
  pair(g, 32, 19, 21, 'm')
  pair(g, 33, 20, 21, 's')
}

// ---------- the hair ----------
// Curls: little balls, lit from the top left. `where(x, y)` says where the
// hair grows; a curl is planted on every spot of a loose grid that falls
// inside it, so the outline comes out bumpy on its own. Curls lower down
// are drawn later and so lie over the ones above.
//   D darkest · H middle · h light
function curl(g, cx, cy, r) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx
      const dy = y - cy
      const d = Math.hypot(dx, dy)
      if (d > r) continue
      const lit = -(dx + dy) / (r * 1.414) // 1 at the top left, -1 at the bottom right
      let ch = 'H'
      if (d > r - 1 && lit < 0.15) ch = 'D' // the dark side of its edge
      else if (d < r - 0.9 && d > r - 2.2 && lit > 0.3) ch = 'h' // the lit arc
      else if (d < 0.8) ch = 'D' // the eye of the curl
      put(g, x, y, ch)
    }
  }
}

function drawHair(g, where, { seed, size, step }) {
  const rand = seeded(seed)
  fill(g, where, 'D')
  const spots = []
  for (let row = 0, y = 1; y < H; y += step * 0.82, row++) {
    for (let x = (row % 2) * step * 0.5 - 2; x < W + 2; x += step) {
      const cx = x + (rand() - 0.5) * 1.3
      const cy = y + (rand() - 0.5) * 1.3
      if (where(cx, cy)) spots.push([cx, cy, size + (rand() - 0.5) * 0.9])
    }
  }
  spots.sort((a, b) => a[1] - b[1])
  for (const [cx, cy, r] of spots) curl(g, cx, cy, r)
}

// how far from the middle the hair at the sides starts: just outside the face
const EDGE = 10.4

// where the hair grows: a dome over the head, the forehead left open under
// a wavy hairline, and a fall of curls down each side
function mop({ rx, ry, top, sides, sideLow, hairline }) {
  const dome = inEllipse(CX, top + ry, rx, ry)
  return (x, y) => {
    const off = Math.abs(x - CX)
    const line = hairline + Math.sin(x * 1.3) * 0.9
    if (off < EDGE) return dome(x, y) && y < line
    if (y <= top + ry) return dome(x, y)
    return off < EDGE + sides && y < sideLow - (off - EDGE) * 1.1
  }
}

// skin under the edge of the hair (or a cap) is in its shadow
function hairShadow(g, over) {
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === 'S' && over.includes(g[y - 1][x])) g[y][x] = 's'
}

// ---------- the clothes ----------
// shoulders: how far they reach on each row, from the neck down
const SHOULDER = { 38: 10, 39: 14, 40: 17, 41: 19, 42: 20.5 }
const onTorso = (x, y) => y >= 38 && Math.abs(x - CX) <= (SHOULDER[y] ?? 22)

// a white shirt (W, with w for its folds and v for the edges of the collar),
// the top button open
function shirt(g) {
  fill(g, onTorso, 'W')
  // The open neck, and the collar's two wings: each a white shape with a
  // grey edge, pointing down to where the first button is.
  for (const [y, x0, x1] of [[38, 20, 21], [39, 21, 21], [40, 21, 21]]) pair(g, y, x0, x1, 's')
  for (const [y, x0, x1] of [[37, 15, 17], [38, 15, 18], [39, 16, 19], [40, 17, 19], [41, 18, 20]]) pair(g, y, x0, x1, 'W')
  for (const [y, x] of [[37, 18], [38, 14], [38, 19], [39, 15], [39, 20], [40, 16], [40, 20], [41, 17], [41, 21], [42, 18], [42, 19], [42, 20]]) pair(g, y, x, x, 'v')
  // the row of buttons
  for (let y = 42; y < H; y++) put(g, 22, y, 'w')
  for (const y of [44, 47]) put(g, 21, y, 'v')
}

// a plain t-shirt (C), with a darker band round the neck (c)
function tee(g) {
  fill(g, onTorso, 'C')
  fill(g, (x, y) => onTorso(x, y) && inEllipse(CX, 37, 7, 3.4)(x, y) && !inEllipse(CX, 36.4, 5.2, 2.4)(x, y), 'c')
  // a fold or two
  for (let y = 43; y < H; y++) pair(g, y, 5, 5, 'c')
}

// a hoodie (Y, y its shade): the hood lying round the neck, and two strings
function hoodie(g) {
  fill(g, onTorso, 'Y')
  for (const [y, x0, x1] of [[35, 13, 16], [36, 12, 17], [37, 11, 17], [38, 11, 17]]) pair(g, y, x0, x1, 'Y')
  for (const [y, x0, x1] of [[37, 16, 17], [38, 15, 17], [39, 14, 18], [40, 17, 19]]) pair(g, y, x0, x1, 'y')
  for (let y = 40; y <= 45; y++) pair(g, y, 19, 19, y === 45 ? 'w' : 'W')
  for (let x = 14; x <= 29; x++) put(g, x, 47, 'y')
}

// a jumper (M, with m2 for its ribbed neck) over a white collar, and the straps of a backpack (P)
function jumper(g) {
  fill(g, onTorso, 'M')
  fill(g, (x, y) => onTorso(x, y) && inEllipse(CX, 37.5, 7.5, 3.2)(x, y), 'r')
  for (const [y, x0, x1] of [[36, 14, 17], [37, 13, 18], [38, 13, 19], [39, 14, 19], [40, 16, 19]]) pair(g, y, x0, x1, y >= 39 ? 'w' : 'W')
  for (let y = 40; y < H; y++) {
    pair(g, y, 7, 9, 'P')
    pair(g, y, 10, 10, 'p')
  }
}

// a cap, peak to the front (K, with k2 for the shade under its peak)
function cap(g) {
  fill(g, (x, y) => inEllipse(CX, 15, 11.2, 8.6)(x, y) && y <= 16, 'K')
  fill(g, (x, y) => inEllipse(CX, 15, 11.2, 8.6)(x, y) && y <= 16 && !inEllipse(CX - 2, 14, 10.6, 7.8)(x, y), 'q')
  for (let x = 20; x <= 23; x++) put(g, x, 6, 'q') // the button on top
  // the peak
  for (const [y, x0, x1] of [[17, 9, 21], [18, 8, 21], [19, 10, 21]]) pair(g, y, x0, x1, y === 19 ? 'q' : 'K')
}

// ---------- the four ----------
const STYLES = {
  // accenture: a white shirt, the curls cut short and kept in order
  corporate: {
    stubble: false,
    ears: true,
    clothes: shirt,
    hair: { where: mop({ rx: 12.4, ry: 7, top: 8, sides: 1.6, sideLow: 21, hairline: 14 }), seed: 7, size: 2.3, step: 3.5 },
    palette: { x: '#9fb2cf', v: '#a39d8f', w: '#dcd7ca' },
  },
  // enter: a t-shirt, a few days of stubble, the full head of curls
  casual: {
    stubble: true,
    ears: false,
    clothes: tee,
    hair: { where: mop({ rx: 14.6, ry: 9.5, top: 4, sides: 3.6, sideLow: 26, hairline: 14.4 }), seed: 3, size: 2.9, step: 4.2 },
    palette: { x: '#f0d08a', C: '#1f9aa8', c: '#157583' },
  },
  // universaldot: a cap and a hoodie, curls out from under the cap
  young: {
    stubble: false,
    ears: false,
    clothes: hoodie,
    cap: true,
    hair: { where: (x, y) => Math.abs(x - CX) >= EDGE && y >= 18.5 && inEllipse(CX, 22, 14.2, 6.6)(x, y), seed: 11, size: 2.5, step: 3.8 },
    palette: { x: '#8fd0c0', K: '#d8384a', q: '#9c2233', Y: '#f4c64a', y: '#c99522' },
  },
  // tu eindhoven: the jumper and collar of his student days, a backpack, the curls at their biggest
  student: {
    stubble: false,
    ears: false,
    clothes: jumper,
    hair: { where: mop({ rx: 15.8, ry: 10.8, top: 2, sides: 4.6, sideLow: 28, hairline: 14.8 }), seed: 5, size: 3.1, step: 4.4 },
    palette: { x: '#d9b8e0', M: '#8c2a3c', r: '#641a29', P: '#3a4a6b', p: '#27344f' },
  },
}

const SHARED = {
  S: '#e7ad84', s: '#c98860', n: '#9c5f3f', b: '#bd9477', m: '#93382f', W: '#ffffff', w: '#cfd6e2',
  D: '#150f0e', H: '#2d1f1a', h: '#5b4033', k: INK, o: INK, G: '#b98a3e', g: '#8a6426',
}

function build(name) {
  const style = STYLES[name]
  const g = Array.from({ length: H }, () => Array(W).fill('.'))
  style.clothes(g)
  drawHead(g, style)
  if (style.cap) cap(g)
  drawHair(g, style.hair.where, style.hair)
  hairShadow(g, style.cap ? ['D', 'H', 'h', 'K', 'q'] : ['D', 'H', 'h'])
  // No gaps inside the head: a stray hole between hair, ear and face would
  // show the background (or, once outlined, a dot of ink) on his skin.
  for (let y = 0; y < 34; y++) {
    const first = g[y].findIndex((ch) => ch !== '.')
    const last = g[y].length - 1 - [...g[y]].reverse().findIndex((ch) => ch !== '.')
    for (let x = first; x >= 0 && x <= last; x++) if (g[y][x] === '.') g[y][x] = y < 22 ? 'D' : 's'
  }
  outline(g)
  // a flat background (x) and a gilt frame (G, with g as its inner edge)
  const inner = g.map((row) => row.map((ch) => (ch === '.' ? 'x' : ch)).join(''))
  const w = W + 4
  const rows = ['G'.repeat(w), `G${'g'.repeat(w - 2)}G`, ...inner.map((row) => `Gg${row}gG`), `G${'g'.repeat(w - 2)}G`, 'G'.repeat(w)]
  return { w, h: rows.length, rows, palette: { ...SHARED, ...style.palette } }
}

export const PORTRAITS = Object.fromEntries(Object.keys(STYLES).map((name) => [name, build(name)]))
