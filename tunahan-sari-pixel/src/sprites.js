// Pixel art for the scenery.
//   X = ink pixel
//   o = shade pixel (half-tone ink by default; a band can give it a colour)
//   s = soft shade pixel (cloud shadow)
//   _ = light pixel (white by default; a band can give it a colour)
//   anything else = empty
// Rows may have different lengths; the widest row sets the sprite width.
// Creatures that swim face left, like the logo fish.

// small deterministic random source, so generated art is the same on every load
function seeded(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

// Rows of short horizontal dashes. `density(row)` is the share of each row
// that is covered (0..1); `chars` are the pixel characters to draw with, one
// picked per row.
function makeDashes(cols, rows, seed, density, chars = '_') {
  const rand = seeded(seed)
  const out = []
  for (let r = 0; r < rows; r++) {
    const want = density(r) * cols
    const ch = chars[r % chars.length]
    const row = Array(cols).fill('.')
    let covered = 0
    for (let guard = 0; covered < want && guard < 400; guard++) {
      const len = 3 + Math.floor(rand() * 8)
      const start = Math.floor(rand() * cols)
      for (let k = 0; k < len && covered < want; k++) {
        const x = (start + k) % cols
        if (row[x] === '.') {
          row[x] = ch
          covered++
        }
      }
    }
    out.push(row.join(''))
  }
  return out
}

// Where one depth meets the next: the colour above breaks up into dashes that
// thin out going down. No smooth fade, only pixels.
export const DITHER_ROWS = 14
export const DITHER_TILE = makeDashes(96, DITHER_ROWS, 7, (r) => Math.pow(1 - r / DITHER_ROWS, 1.5))

// ---------- the surface of the sea ----------
// Wavelets: a light crest (_) curving over a dark trough (o), some with a
// cap of white foam (X). Several shapes per size, so the water doesn't look
// like a repeating pattern; each is also used mirrored. They are drawn one
// by one on a canvas (creatures.js), so the pointer can blow them about.
//   s = far water, m = middle, l = near
const mirrored = (stamps) => stamps.flatMap((stamp) => [stamp, stamp.map((row) => [...row].reverse().join(''))])

export const WAVELETS = {
  s: mirrored([
    ['.__..', '_..__', '.oo..'],
    ['___.', '.oo.'],
    ['.___.', '_...._'],
    ['__', 'oo'],
  ]),
  m: mirrored([
    ['..____...', '.__...___', '_..ooo...', '...oooo..'],
    ['.._______..', '__.......__', '...ooooo...'],
    ['...XX....', '.______..', '__....___', '..oooo...'],
    ['_____..', '..ooooo'],
    ['.____.', '__..__', '.oo...'],
  ]),
  l: mirrored([
    ['...______....', '.___.....____', '__..oooo.....', '....oooooo...'],
    ['....XXX......', '..________...', '.__......____', '__..ooooo....', '....oooooo...'],
    ['..________......____..', '___......_______...___', '...oooooo.....oooo....'],
    ['.XX...........', '_______.......', '......________', '..ooooooo.....'],
    ['..______..', '.__....__.', '__..oo..__', '...oooo...'],
  ]),
}

// the lower edge of the bright band under the horizon, breaking up into dashes
export const SEA_HAZE_TILE = makeDashes(48, 4, 77, (r) => [0.7, 0.45, 0.25, 0.1][r])

// Broad, flat lens-shaped patches of slightly lighter (_) and slightly darker
// (o) water, so the sea is not one even colour.
function makePatches(cols, rows, seed, count) {
  const rand = seeded(seed)
  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'))
  for (let i = 0; i < count; i++) {
    const ch = i % 2 ? 'o' : '_'
    const half = 7 + Math.floor(rand() * 13) // half the width of the patch
    const tall = 2 + Math.floor(rand() * 3) // rows above and below its middle
    const cx = Math.floor(rand() * cols)
    const cy = tall + Math.floor(rand() * (rows - tall * 2))
    for (let dy = -tall; dy <= tall; dy++) {
      // a lens: widest in the middle, with ragged ends
      const w = Math.round(half * Math.sqrt(1 - (dy / (tall + 1)) ** 2)) + Math.floor(rand() * 3)
      const shift = Math.floor(rand() * 5) - 2
      for (let dx = -w; dx <= w; dx++) grid[cy + dy][(cx + dx + shift + cols * 2) % cols] = ch
    }
  }
  return grid.map((row) => row.join(''))
}
export const SEA_PATCH_TILE = makePatches(96, 56, 311, 16)
// under water the patches are spread over a much bigger tile, so the eye
// doesn't pick up the repeat
export const DEEP_PATCH_TILE = makePatches(192, 130, 6151, 26)

// ---------- under water ----------
// Rolling dunes: everything under a gently wavy line.
function makeHills(cols, rows, seed) {
  const rand = seeded(seed)
  const p1 = rand() * 6.28
  const p2 = rand() * 6.28
  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'))
  for (let x = 0; x < cols; x++) {
    const a = (x / cols) * Math.PI * 2
    const top = Math.round(rows * (0.5 - 0.3 * Math.sin(a + p1) - 0.16 * Math.sin(a * 3 + p2)))
    for (let y = Math.max(0, top); y < rows; y++) grid[y][x] = '_'
  }
  return grid.map((row) => row.join(''))
}
export const HILL_TILES = [makeHills(144, 16, 19), makeHills(96, 9, 403)]

// Jagged rock: sharp peaks with valleys between them, filled to the bottom.
function makeSpires(cols, rows, seed) {
  const rand = seeded(seed)
  // peaks and valleys alternate along the tile; the last point repeats the
  // first so the tile joins up with itself
  const points = []
  for (let x = 0; x < cols; ) {
    points.push({ x, h: 0.12 + rand() * 0.2 }) // valley
    x += 4 + Math.floor(rand() * 5)
    if (x >= cols) break
    points.push({ x, h: 0.45 + rand() * 0.55 }) // peak
    x += 4 + Math.floor(rand() * 6)
  }
  points.push({ x: cols, h: points[0].h })
  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'))
  for (let x = 0; x < cols; x++) {
    const i = points.findIndex((p) => p.x > x) - 1
    const a = points[i]
    const b = points[i + 1]
    const h = a.h + ((b.h - a.h) * (x - a.x)) / (b.x - a.x)
    for (let y = Math.max(0, Math.round(rows * (1 - h))); y < rows; y++) grid[y][x] = '_'
  }
  return grid.map((row) => row.join(''))
}
export const SPIRE_TILES = [makeSpires(120, 26, 811), makeSpires(96, 16, 2749)]

// grains and pebbles in the ground under the sand line
export const GRAIN_TILE = makeDashes(96, 14, 1409, (r) => (r % 2 ? 0.05 : 0.16), '_o')

// single sparkling pixels; two tiles that take turns
function makeGlints(cols, rows, seed, count) {
  const rand = seeded(seed)
  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'))
  for (let i = 0; i < count; i++) grid[Math.floor(rand() * rows)][Math.floor(rand() * cols)] = '_'
  return grid.map((row) => row.join(''))
}
export const GLINT_TILES = [makeGlints(96, 40, 5, 9), makeGlints(96, 40, 1301, 9)]

// specks hanging in the water
export const SNOW_TILE = makeGlints(96, 90, 2203, 15)

// ---------- the sun ----------
// A round sun (_) with a brighter core (s).
function makeSun(radius) {
  const size = radius * 2 + 1
  const rows = []
  for (let y = 0; y < size; y++) {
    let row = ''
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - radius, y - radius)
      row += d <= radius * 0.6 ? 's' : d <= radius + 0.2 ? '_' : '.'
    }
    rows.push(row)
  }
  return rows
}
export const SUN = makeSun(13)

// A crescent moon the size of the sun, with some detail:
//   _ the lit crescent, s its darker patches: craters, and the soft edge
//     where the light ends
//   o the dark side, only just visible against the sky
function makeMoon(radius) {
  const size = radius * 2 + 1
  // the shadow is a second disc, off to the upper right
  const sx = radius + radius * 0.45
  const sy = radius - radius * 0.3
  const sr = radius * 0.92
  // craters on the lit side: [x, y, radius]
  const craters = [
    [5, 12, 1.6],
    [8, 19, 1.9],
    [4, 17, 1.1],
    [12, 23, 1.4],
    [9, 7, 1.2],
    [15, 25, 1],
  ]
  const rows = []
  for (let y = 0; y < size; y++) {
    let row = ''
    for (let x = 0; x < size; x++) {
      if (Math.hypot(x - radius, y - radius) > radius + 0.2) {
        row += '.'
        continue
      }
      const toShadow = Math.hypot(x - sx, y - sy) - sr // > 0 = lit
      if (toShadow <= 0) row += 'o'
      else if (toShadow < 1.3 || craters.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) <= r)) row += 's'
      else row += '_'
    }
    rows.push(row)
  }
  return rows
}
export const MOON = makeMoon(13)

// the faint glow around the moon: a bigger disc, drawn behind it
export const MOON_HALO = makeSun(18).map((row) => row.replaceAll('s', '_'))

// stars: single pixels scattered over the sky; two tiles that take turns twinkling
export const STAR_TILES = [0, 1].map((i) => {
  const rand = seeded(4409 + i * 97)
  const grid = Array.from({ length: 70 }, () => Array(96).fill('.'))
  for (let n = 0; n < 11; n++) grid[Math.floor(rand() * 70)][Math.floor(rand() * 96)] = '_'
  return grid.map((row) => row.join(''))
})

// The sun's reflection on the sea: horizontal bars of light centred under the
// sun, orderly but not plain.
//   - near the horizon the bars are thick, long and close together; towards
//     the viewer they get thinner, shorter and further apart
//   - they go from bright (_) near the sun to the sun's own orange (s) far
//     from it, and every bright bar has orange tips
//   - small sparks sit off the ends of some bars
// Two frames: in the second, alternate bars slide a pixel sideways and the
// sparks move, so switching between them makes the reflection shimmer.
function makeSunPath(seed, frame) {
  const cols = 64
  const rows = 120
  const mid = cols / 2
  const rand = seeded(seed) // the bars: the same in both frames
  const spark = seeded(seed + 7 + frame * 131) // the sparks: different per frame
  const out = Array.from({ length: rows }, () => Array(cols).fill('.'))
  const put = (x, y, ch) => {
    if (x >= 0 && x < cols && y >= 0 && y < rows && out[y][x] === '.') out[y][x] = ch
  }
  let y = 0
  let n = 0
  while (y < rows) {
    const t = y / rows
    const thick = t < 0.2 ? 2 : 1
    const half = Math.max(2, Math.round(25 * (1 - t * 0.68) + (rand() - 0.5) * 5))
    const slide = (n % 2 ? 1 : -1) * frame + Math.round((rand() - 0.5) * 3)
    // bright near the sun, mixed in the middle distance, orange far away
    const bright = t < 0.22 || (t < 0.62 && n % 2 === 0)
    const tips = Math.max(1, Math.round(half * 0.22))
    const gapAt = t > 0.2 && rand() < 0.3 ? Math.round((rand() - 0.5) * half) : null
    for (let dy = 0; dy < thick; dy++) {
      for (let dx = -half; dx < half; dx++) {
        if (gapAt !== null && Math.abs(dx - gapAt) < 2) continue
        const tip = dx < -half + tips || dx >= half - tips
        put(mid + dx + slide, y + dy, bright && !tip ? '_' : 's')
      }
    }
    // sparks off one or both ends
    for (const side of [-1, 1]) {
      if (spark() < 0.45) {
        const from = mid + slide + side * (half + 2 + Math.floor(spark() * 4))
        const len = 1 + Math.floor(spark() * 3)
        for (let k = 0; k < len; k++) put(from + side * k, y, spark() < 0.5 ? '_' : 's')
      }
    }
    y += thick + 1 + Math.floor(t * 4 + rand() * (1 + t * 3)) // the gaps grow with distance
    n++
  }
  return out.map((row) => row.join(''))
}
export const SUN_PATH = [makeSunPath(97, 0), makeSunPath(97, 1)]

// ---------- clouds ----------
// A cumulus cloud is a pile of round puffs, listed from back to front as
// [centre x, centre y, radius], sitting on a flat base at the bottom row.
// Every puff is light (_) with a soft shadow (s) on its lower right, so the
// puffs read as separate lumps; the base is in shadow too.
function makeCloud(cols, rows, puffs, baseFrom, baseTo) {
  const out = []
  for (let y = 0; y < rows; y++) {
    let row = ''
    for (let x = 0; x < cols; x++) {
      // the puff in front at this pixel, if any
      let front = null
      for (const puff of puffs) {
        if (Math.hypot(x + 0.5 - puff[0], y + 0.5 - puff[1]) <= puff[2]) front = puff
      }
      const inBase = y >= rows - 4 && x >= baseFrom && x <= baseTo
      if (!front && !inBase) {
        row += '.'
        continue
      }
      if (y >= rows - 2) {
        row += 's' // the underside
        continue
      }
      if (!front) {
        row += '_'
        continue
      }
      const dx = (x + 0.5 - front[0]) / front[2]
      const dy = (y + 0.5 - front[1]) / front[2]
      row += dx * 0.45 + dy > 0.4 ? 's' : '_'
    }
    out.push(row)
  }
  return out
}

// the big bank that rests on the horizon at the edge of the screen (the
// right-hand one is this one mirrored): tallest at the edge
export const CLOUD = makeCloud(
  96,
  52,
  [
    [8, 22, 20],
    [30, 26, 17],
    [50, 30, 14],
    [18, 34, 15],
    [40, 36, 13],
    [60, 38, 11],
    [74, 42, 9],
    [6, 42, 12],
    [28, 44, 11],
    [48, 45, 9],
    [64, 46, 8],
    [82, 47, 6],
    [90, 49, 4],
  ],
  0,
  93,
)

// small clouds that drift across the sky
export const CLOUDLETS = [
  makeCloud(
    46,
    18,
    [
      [10, 11, 7],
      [21, 9, 9],
      [32, 11, 7],
      [40, 14, 4],
      [5, 14, 4],
    ],
    2,
    43,
  ),
  makeCloud(
    34,
    14,
    [
      [8, 9, 5],
      [16, 7, 7],
      [25, 9, 5],
      [30, 11, 3],
    ],
    4,
    32,
  ),
]


export const SAND_TILE = [
  '....XX..........',
  'XXXX..XXXX....XX',
  '.o........XXXX..',
  '.....o.......o..',
]

// ---------- boats on the home sea, in colour ----------
// Drawn with a palette, by day and by night (when they show lights).
// A sailboat:  M mast, s sails, H hull, h a stripe along it, L the lantern on
//              top of the mast (lit at night)
// A steamer:   F funnels, C cabin, w cabin windows (lit at night), H hull,
//              R a stripe along it
export const SAILBOAT = [
  '.......L.......',
  '.......M.......',
  '......sMs......',
  '.....ssMss.....',
  '....sssMsss....',
  '...ssssMssss...',
  '.......M.......',
  'HHHHHHHHHHHHHHH',
  '.HhhhhhhhhhhhH.',
  '..HHHHHHHHHHH..',
]

export const STEAMER = [
  '.........FF...........',
  '.........FF...FF......',
  '.......CCCCCCCCCC.....',
  '.......CwCwCwCwCC.....',
  'HH..HHHHHHHHHHHHHHHHHH',
  '.HRRRRRRRRRRRRRRRRRRH.',
  '..HHHHHHHHHHHHHHHHHH..',
]

// where each boat's lights are, in sprite pixels (for the glow at night)
export const BOAT_LIGHTS = {
  sail: [{ x: 7, y: 0 }],
  steam: [
    { x: 8, y: 3 },
    { x: 10, y: 3 },
    { x: 12, y: 3 },
    { x: 14, y: 3 },
  ],
}

const LAMP = '#ffe27a' // the colour of a light at night
// colours by day and by night. At night hulls are dark shapes, sails and
// cabins are moonlit, and the lantern and the windows glow.
export const BOAT_PALETTES = {
  // two sailboats: a red one and a teal one
  sail: [
    { day: { M: '#4a3728', s: '#ffffff', H: '#e2553d', h: '#ffffff', L: '#4a3728' }, night: { M: '#0a1c36', s: '#8ea2c8', H: '#5a2a2c', h: '#8ea2c8', L: LAMP } },
    { day: { M: '#4a3728', s: '#ffffff', H: '#1f9aa8', h: '#ffffff', L: '#4a3728' }, night: { M: '#0a1c36', s: '#8ea2c8', H: '#123f52', h: '#8ea2c8', L: LAMP } },
  ],
  steam: [
    { day: { F: '#e2553d', C: '#ffffff', w: '#3b6ea5', H: '#17324f', R: '#e2553d' }, night: { F: '#5a2a2c', C: '#aab8d4', w: LAMP, H: '#0a1c36', R: '#5a2a2c' } },
  ],
}
export const BOAT_LAMP = LAMP

// Fish for the school, all facing left, each with a tail-open and a
// tail-closed frame (alternating them makes it swim). _ is the eye.
export const SMALL_FISH = [
  '..XXX...',
  '.XXXXX.X',
  'X_XXXXXX',
  '.XXXXX.X',
  '..XXX...',
]

export const SMALL_FISH_FLICK = [
  '..XXX...',
  '.XXXXX..',
  'X_XXXXXX',
  '.XXXXX..',
  '..XXX...',
]

// a tall, flat reef fish with long fins
export const TALL_FISH = [
  '....XX.....',
  '...XXXX....',
  '..XXXXXX..X',
  '.XXXXXXXXXX',
  'XX_XXXXXXX.',
  'XXXXXXXXXXX',
  '.XXXXXXXXXX',
  '..XXXXXX..X',
  '...XXXX....',
  '....XX.....',
]

export const TALL_FISH_FLICK = [
  '....XX.....',
  '...XXXX....',
  '..XXXXXX...',
  '.XXXXXXXXX.',
  'XX_XXXXXXXX',
  'XXXXXXXXXX.',
  '.XXXXXXXXX.',
  '..XXXXXX...',
  '...XXXX....',
  '....XX.....',
]

// a long, quick hunter
export const LONG_FISH = [
  '....XX........X',
  '..XXXXXXXXX..XX',
  'XX_XXXXXXXXXXX.',
  '.XXXXXXXXXXXXXX',
  '...XXXXXXX....X',
]

export const LONG_FISH_FLICK = [
  '....XX.........',
  '..XXXXXXXXX..X.',
  'XX_XXXXXXXXXXXX',
  '.XXXXXXXXXXXX..',
  '...XXXXXXX.....',
]

// A submarine, facing left, drawn with a palette (see SUB_PALETTES):
//   H hull, h the shaded underside, A the stripe on the conning tower
//   W portholes, w the glint on their glass, L the lamp on the nose
//   P propeller
// Two frames: the propeller blades upright, and edge-on. Alternating them
// makes it spin.
const SUB_TOP = [
  '..............HH',
  '...............H',
  '...............H',
  '.............HHHHHH',
  '............HHAAAAHH',
  '......HHHHHHHHHHHHHHHHHHHHHH',
]
const SUB_BOTTOM = ['......hhhhhhhhhhhhhhhhhhhhhh']
export const SUBMARINE_FRAMES = [
  [
    ...SUB_TOP,
    '...HHHHHHHHHHHHHHHHHHHHHHHHHHH..P',
    '.LHHHWWHHHHWWHHHHWWHHHHHHHHHHHH.PP',
    '.LHHHWwHHHHWwHHHHWwHHHHHHHHHHHHHPP',
    '..HHHHHHHHHHHHHHHHHHHHHHHHHHHHH.PP',
    '...hhhhhhhhhhhhhhhhhhhhhhhhhhh..P',
    ...SUB_BOTTOM,
  ],
  [
    ...SUB_TOP,
    '...HHHHHHHHHHHHHHHHHHHHHHHHHHH',
    '.LHHHWWHHHHWWHHHHWWHHHHHHHHHHHH..P',
    '.LHHHWwHHHHWwHHHHWwHHHHHHHHHHHHHPP',
    '..HHHHHHHHHHHHHHHHHHHHHHHHHHHHH..P',
    '...hhhhhhhhhhhhhhhhhhhhhhhhhhh',
    ...SUB_BOTTOM,
  ],
]
// where things are on the sprite, in sprite pixels from its top left
export const SUB_LAMP = { x: 1, y: 8 } // the lamp on the nose
export const SUB_SCREW = { x: 33, y: 8 } // the propeller hub

const subPalette = (hull, shade, stripe) => ({ H: hull, h: shade, A: stripe, W: '#0b2d5c', w: '#9fe3ff', L: '#fff6c2', P: '#c9d3e8' })
// one colour scheme per boat
export const SUB_PALETTES = [subPalette('#ffd23f', '#dfa627', '#ff6b4a'), subPalette('#ff9f43', '#dd7a26', '#ffe08a'), subPalette('#eaf6ff', '#b6c8de', '#ff6b4a')]

export const BUBBLE = ['XXX', 'X.X', 'XXX']

// faces left; the lure hangs in front of its mouth. _ = eye and teeth
export const ANGLER = [
  '..XX..............',
  '.X..XX............',
  '.X....X...........',
  'XX....XXXXXX......',
  'XX...XXXXXXXXX...X',
  '....XXXXXXXXXXX.XX',
  '...XX_XXXXXXXXXXXX',
  '...XXXXXXXXXXXXXXX',
  '...X_X_XXXXXXXXXXX',
  '....XXXXXXXXXXX.XX',
  '.....XXXXXXXXX...X',
  '......XXXXXX......',
]

// _ = a highlight on the bell
export const JELLY = [
  '..XXXXX..',
  '.XX__XXX.',
  'XX_XXXXXX',
  'XXXXXXXXX',
  'X.X.X.X.X',
  'X.X.X.X.X',
  '..X.X.X..',
  '..X...X..',
  '....X....',
]

// the same jellyfish with its bell squeezed: alternating the two makes it swim
export const JELLY_PULSE = [
  '.........',
  '..XXXXX..',
  '.XX__XXX.',
  '.XXXXXXX.',
  '.X.X.X.X.',
  '..X.X.X..',
  '..X.X.X..',
  '...X.X...',
  '.........',
]

// ---------- the sea floor's inhabitants, in colour ----------
// These two are drawn with a palette: every letter is a colour (see
// CRAB_PALETTE and DIVER_PALETTE), anything else is empty.

// A crab, seen from the front. It is put together from parts so the claws
// and the legs can move on their own:
//   C shell and claws, c pale spots on the shell, L legs, e eyes on stalks
const CRAB_CLAWS = {
  open: ['CC.........CC', 'C.C..e.e..C.C', '.CC..C.C..CC.'],
  shut: ['.C.........C.', 'CCC..e.e..CCC', '.CC..C.C..CC.'],
}
const CRAB_BODY = ['..CCCCCCCCC..', '.CCCcCCCcCCC.', '..CCCCCCCCC..']
const CRAB_LEGS = [
  ['.L.L.....L.L.', 'L.L.......L.L'],
  ['L.L.......L.L', '.L.L.....L.L.'],
]
// CRAB_FRAMES[claws][legs]: claws 0 = open, 1 = shut; legs 0 / 1 = the two steps
export const CRAB_FRAMES = [CRAB_CLAWS.open, CRAB_CLAWS.shut].map((claws) => CRAB_LEGS.map((legs) => [...claws, ...CRAB_BODY, ...legs]))
export const CRAB_PALETTE = { C: '#ff6b4a', c: '#ffb199', L: '#d94a2f', e: '#ffffff' }

// A diver walking to the right:
//   H brass helmet, V its dark window, v a glint on the glass
//   S suit, s shaded suit, T oxygen tank on the back, t the tank's band
//   B boots and glove
const DIVER_TOP = [
  '....HHHHH.....',
  '...HHHHHHH....',
  '..HHHVVVVVH...',
  '..HHHVvvVVH...',
  '..HHHVVVVVH...',
  '...HHHHHHH....',
  '....HHHHH.....',
  '.TT.SSSSSS....',
  'TTTSSSSSSSSS..',
  'TTTSSSSSSssBB.',
  'TtTSSSSSS.....',
  'TtTSSSSSS.....',
  '.TT.sSSSs.....',
]
const DIVER_LEGS = {
  stride: ['....SSSSS.....', '...SSS.SSS....', '..SSS...SSS...', '..SS.....SS...', '.BBB.....BBB..', '.BBBB....BBBB.'],
  together: ['....SSSSS.....', '....SSSSS.....', '....SS.SS.....', '....SS.SS.....', '....BB.BB.....', '...BBB.BBB....'],
  pass: ['....SSSSS.....', '....SSSSSS....', '...SSS.SSS....', '...SS...SS....', '..BBB...BBB...', '..BBBB..BBBB..'],
  // knees pulled up, for the air
  tucked: ['....SSSSS.....', '...SSSSSSS....', '..SSS...SSS...', '..BBB...BBB...', '..............', '..............'],
}
const diver = (legs) => [...DIVER_TOP, ...DIVER_LEGS[legs]]
// the walk cycle, the standing pose and the jumping pose
export const DIVER_WALK = [diver('stride'), diver('together'), diver('pass'), diver('together')]
export const DIVER_STAND = diver('together')
export const DIVER_JUMP = diver('tucked')
export const DIVER_PALETTE = {
  H: '#ffcc4d',
  V: '#0b2d5c',
  v: '#9fe3ff',
  S: '#eef2f8',
  s: '#b8c4d8',
  T: '#ff6b4a',
  t: '#c9432a',
  B: '#8e9cbd',
}

export const SEAWEED = [
  '..X..',
  '.X...',
  '..X..',
  '...X.',
  '..X..',
  '.X...',
  '..X..',
  '...X.',
  '..X..',
  '..X..',
]

// a bottle lying on the sand, with a rolled-up message inside
export const BOTTLE = [
  '...XXXXXXX',
  'XXXX.XX..X',
  'XXXX.XX..X',
  '...XXXXXXX',
]

export function spriteSize(map) {
  return { cols: Math.max(...map.map((row) => row.length)), rows: map.length }
}

// One SVG path covering every run of the given pixel characters, in a
// 1-unit-per-pixel grid.
export function spritePath(map, chars = 'X') {
  let d = ''
  map.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (!chars.includes(row[x])) {
        x++
        continue
      }
      let w = 1
      while (x + w < row.length && chars.includes(row[x + w])) w++
      d += `M${x} ${y}h${w}v1h-${w}z`
      x += w
    }
  })
  return d
}

// CSS url() of the given pixels as a tile, for use as a mask-image on a
// repeating band (waves, sand). The band's background-color gives the colour,
// so it follows the page's ink and paper as they change with depth.
export function spriteMask(map, chars = 'X') {
  const { cols, rows } = spriteSize(map)
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" shape-rendering="crispEdges">` +
    `<path d="${spritePath(map, chars)}"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
