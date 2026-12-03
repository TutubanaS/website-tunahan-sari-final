// Pixel art for the TennisJack scene (components/TennisScene.vue): the two
// players in every pose, the playing cards, the balls and the digits.
//
// It follows the look of the game itself (tennisjack: frontend/src/pixel):
// its palette, its card glyphs and pips, and its way of building a player
// from small parts and then running an ink outline round the outside. The
// players here are new drawings, though: the game sees its court from the
// umpire's chair, and this scene sees it from the side.
//
// Nothing here touches the DOM. A sprite is { w, h, rows } where every
// character of a row is a key into a palette ('.' is transparent).

// ---------- colours (the game's palette; ink is the postcard's own) ----------
export const INK = '#071a30'
export const PAL = {
  chalk: '#ffffff',
  chalkDk: '#c8c0a0',
  court: '#34508c',
  courtLt: '#4a6cb0',
  courtDk: '#263a6a',
  ball: '#cfe430',
  ballLt: '#f4fb98',
  ballDk: '#7a8f12',
  gold: '#f5c542',
  goldDk: '#b07d16',
  red: '#d8384a',
  redDk: '#8a1c30',
  green: '#5ccc70',
  greenDk: '#26874a',
  plum: '#2a1a40',
  violet: '#6a4a9a',
}

// ---------- players ----------
// Drawn facing right; the player on the right of the net is mirrored.
//   H hair · B headband · S skin · s skin shade · h toss hand · A shirt
//   a shirt shade · W white · w white shade · k ink detail (racket frame,
//   eye; never outlined) · t/T racket strings · o outline (generated)
export const PLAYER_W = 28
export const PLAYER_H = 31
// where the feet stand, from the sprite's left edge; the ground is the
// bottom of row PLAYER_GROUND
export const PLAYER_FEET_X = 14
export const PLAYER_GROUND = 29

const block = (x, y, ...rows) => ({ x, y, rows })
// an overlay written as placements: [y, [x, chars], [x, chars], ...]
const place = (...rows) => ({ rows })

// racket head: an ink oval with strings and a glint across them
function racket(x, y, w = 5, h = 6) {
  const rows = [[y, [x + 1, 'k'.repeat(w - 2)]]]
  for (let r = 1; r < h - 1; r++) {
    let s = ''
    for (let i = 0; i < w - 2; i++) s += (i + r) % 3 === 0 ? 'T' : 't'
    rows.push([y + r, [x, 'k' + s + 'k']])
  }
  rows.push([y + h - 1, [x + 1, 'k'.repeat(w - 2)]])
  return rows
}

const HEAD = block(9, 5,
  '...HHHH..',
  '..HHHHHH.',
  '.BBBBBBB.',
  'BHHHSSSS.',
  '.HHSSSkS.',
  '..HSSSSSS',
  '...SSSSs.',
)

const TORSO = block(10, 12,
  '.AAAAA.',
  'AAAAAAa',
  'AAAAAAa',
  'AAAAAAa',
  '.AAAAAa',
  '.AAAaaa',
)

const SHORTS = block(11, 18,
  'WWWWWW',
  'WWWWWw',
  'WWWwww',
)

// Legs. The upper body is moved by `dy` in each frame, so every set starts
// right under the shorts and ends on the ground (row 28). The far leg is in
// the darker skin tone, which is what tells the two apart.
const LEGS_STAND = block(10, 21, // dy 0
  '.ss.SS..',
  '.ss.SS..',
  '.ss.SS..',
  '.ss.SS..',
  '.ss.SS..',
  '.ss.SS..',
  '.ww.WWW.',
  '.ww.www.',
)
const LEGS_BENT = block(9, 22, // dy 1: knees give, feet apart
  '..sss.SSS..',
  '.sss...SSS.',
  '.ss.....SS.',
  '.ss.....SS.',
  '.ss.....SS.',
  '.www....WWW',
  '.www....www',
)
const LEGS_WIDE = block(7, 22, // dy 1: a long stride
  '....sss.SSS....',
  '...sss...SSS...',
  '..sss.....SSS..',
  '.sss.......SSS.',
  '.ss.........SS.',
  '.www........WWW',
  '.www........www',
)
const LEGS_TOGETHER = block(11, 20, // dy -1: the feet pass each other, body up
  '.sSS.',
  '.sSS.',
  '.sSS.',
  '.sSS.',
  '.sSS.',
  '.sSS.',
  '.sSS.',
  '.wWWW',
  '.wwww',
)
const LEGS_JUMP = block(10, 21, // dy 0, toes pointed: off the ground
  '.ss.SS...',
  '.ss.SS...',
  '..ss.SS..',
  '..ss.SS..',
  '..ss..SS.',
  '..ss..SS.',
  '...ww.WW.',
  '...w...Ww',
)

// Arms and racket, one set per pose. The racket arm is the near one; where
// the other arm shows, it is in the darker tone too.

// ready: racket held up in front
const ARMS_READY = place(
  ...racket(21, 5),
  [11, [22, 'k']],
  [12, [21, 'k']],
  [13, [15, 'A'], [20, 'S']],
  [14, [15, 'SSSSS']],
)

// backswing: racket taken back and low, the other arm out in front
const ARMS_BACK = place(
  ...racket(1, 13),
  [15, [6, 'kk'], [8, 'S']],
  [14, [9, 'SS']],
  [13, [10, 'A'], [16, 'a']],
  [14, [17, 'ss']],
)

// contact: arm straight out, racket square to the ball
const ARMS_HIT = place(
  ...racket(21, 7),
  [13, [15, 'A'], [21, 'k']],
  [14, [15, 'SSSSSS']],
)

// follow-through: the racket finishes high
const ARMS_FOLLOW = place(
  ...racket(19, 0),
  [6, [21, 'k']],
  [7, [21, 'S']],
  [8, [20, 'S']],
  [9, [20, 'S']],
  [10, [19, 'S']],
  [11, [19, 'S']],
  [12, [18, 'S']],
  [13, [15, 'AA'], [17, 'S']],
)

// serve, the toss: one hand up after the ball (h), the racket cocked behind the head
const ARMS_TOSS = place(
  ...racket(3, 2),
  [8, [7, 'k']],
  [9, [8, 'k']],
  [10, [9, 'S']],
  [11, [9, 'S']],
  [12, [10, 'S']],
  [13, [10, 'A'], [16, 'a']],
  [12, [17, 's']],
  [11, [18, 's']],
  [10, [19, 's']],
  [9, [19, 's']],
  [8, [19, 's']],
  [7, [19, 'h']],
)

// serve or smash, the hit: full reach, racket straight up
const ARMS_SMASH = place(
  ...racket(18, 0),
  [6, [20, 'k']],
  [7, [20, 'k']],
  [8, [20, 'S']],
  [9, [19, 'S']],
  [10, [19, 'S']],
  [11, [18, 'S']],
  [12, [17, 'S']],
  [13, [16, 'A'], [10, 'a']],
  [14, [9, 's']],
  [15, [9, 's']],
  [16, [9, 's']],
)

// the point is won: both arms up, racket in the air
const ARMS_CHEER = place(
  ...racket(4, 0),
  [6, [7, 'k']],
  [7, [8, 'k']],
  [8, [8, 'S']],
  [9, [8, 'S']],
  [10, [9, 'S']],
  [11, [9, 'S']],
  [12, [10, 'S']],
  [13, [10, 'A'], [16, 'a']],
  [12, [17, 's']],
  [11, [18, 's']],
  [10, [19, 's']],
  [9, [19, 's']],
  [8, [19, 's']],
  [7, [19, 's']],
)

// the point is lost: the racket hangs
const ARMS_SAD = place(
  [13, [15, 'A']],
  [14, [16, 'S']],
  [15, [17, 'S']],
  [16, [18, 'S']],
  [17, [19, 'S']],
  [18, [20, 'k']],
  [19, [21, 'k']],
  ...racket(20, 20),
)

function paint(g, part, dx, dy) {
  const put = (x, y, ch) => {
    if (ch === '.' || x < 0 || y < 0 || x >= PLAYER_W || y >= PLAYER_H) return
    g[y][x] = ch
  }
  if ('x' in part) {
    part.rows.forEach((row, j) => [...row].forEach((ch, i) => put(part.x + i + dx, part.y + j + dy, ch)))
  } else {
    for (const [y, ...runs] of part.rows) for (const [x, chars] of runs) [...chars].forEach((ch, i) => put(x + i + dx, y + dy, ch))
  }
}

// Ink round the outside of the figure only (4 neighbours). The racket's own
// frame is ink already, so it gets none: it would only make the racket fat.
const NO_OUTLINE = new Set(['k', 't', 'T'])
export function outline(g, closePockets = true) {
  const h = g.length
  const w = g[0].length
  const outside = g.map((row) => row.map(() => false))
  const stack = []
  for (let x = 0; x < w; x++) stack.push([x, 0], [x, h - 1])
  for (let y = 0; y < h; y++) stack.push([0, y], [w - 1, y])
  while (stack.length) {
    const [x, y] = stack.pop()
    if (x < 0 || y < 0 || x >= w || y >= h || outside[y][x] || g[y][x] !== '.') continue
    outside[y][x] = true
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  const solid = (x, y) => {
    const c = g[y]?.[x]
    return !!c && c !== '.' && c !== 'o' && !NO_OUTLINE.has(c)
  }
  const ring = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (outside[y][x] && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) ring.push([x, y])
  for (const [x, y] of ring) g[y][x] = 'o'
  // a pocket the outside cannot reach (between an arm and the head, say)
  // would show the card through the body: close it with ink
  if (closePockets) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] === '.' && !outside[y][x]) g[y][x] = 'o'
}

// One frame: legs, then the upper body moved by dy, then the arms. `head`
// moves the head on its own (it drops when the point is lost).
function frame(legs, dy, arms, head = [0, 0]) {
  const g = Array.from({ length: PLAYER_H }, () => Array(PLAYER_W).fill('.'))
  paint(g, legs, 0, 0)
  paint(g, SHORTS, 0, dy)
  paint(g, TORSO, 0, dy)
  paint(g, HEAD, head[0], dy + head[1])
  paint(g, arms, 0, dy)
  outline(g)
  return { w: PLAYER_W, h: PLAYER_H, rows: g.map((row) => row.join('')) }
}

export const PLAYER = {
  idle: [frame(LEGS_BENT, 1, ARMS_READY), frame(LEGS_STAND, 0, ARMS_READY)],
  run: [frame(LEGS_WIDE, 1, ARMS_READY), frame(LEGS_TOGETHER, -1, ARMS_READY)],
  back: frame(LEGS_BENT, 1, ARMS_BACK),
  hit: frame(LEGS_WIDE, 1, ARMS_HIT),
  follow: frame(LEGS_STAND, 0, ARMS_FOLLOW),
  toss: frame(LEGS_BENT, 1, ARMS_TOSS),
  smash: frame(LEGS_JUMP, 0, ARMS_SMASH),
  cheer: [frame(LEGS_BENT, 1, ARMS_CHEER), frame(LEGS_JUMP, 0, ARMS_CHEER)],
  sad: frame(LEGS_STAND, 0, ARMS_SAD, [1, 1]),
}

// the middle of the strings in a frame, as { dx, h }: how far in front of the
// feet, and how high above the ground
function strings(sprite, lift = 0) {
  let sx = 0
  let sy = 0
  let n = 0
  sprite.rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === 't' || c === 'T') {
        sx += x + 0.5
        sy += y + 0.5
        n++
      }
    }),
  )
  return { dx: sx / n - PLAYER_FEET_X, h: PLAYER_GROUND - sy / n + lift }
}
// how far the server (and a cheering winner) leaves the ground
export const JUMP_LIFT = 3
// where the ball is met by a forehand and by a serve or smash, and where the
// toss hand is in the toss
export const REACH = {
  hit: strings(PLAYER.hit),
  smash: strings(PLAYER.smash, JUMP_LIFT),
  toss: { dx: 19.5 - PLAYER_FEET_X, h: PLAYER_GROUND - 6 - 1 },
}

// shirt and skin for the two sides: green is "you", red the opponent (as in the game)
const kit = (shirt, shade, hair, skin, skinDk) => ({
  H: hair, B: shirt, S: skin, s: skinDk, h: skin, A: shirt, a: shade,
  W: PAL.chalk, w: PAL.chalkDk, k: INK, o: INK, t: PAL.chalkDk, T: PAL.chalk,
})
export const KITS = [kit(PAL.green, PAL.greenDk, '#4a2c1e', '#f0b48a', '#c27a52'), kit(PAL.red, PAL.redDk, '#16121f', '#c98d5e', '#8f5a36')]

// ---------- the umpire ----------
// On a high chair behind the net, facing us. U cap · S skin · k ink (eyes,
// and the chair's frame: never outlined) · W blazer · c seat · o outline.
// The blazer and the wooden seat are different colours on purpose: in one
// colour he melted into the chair.
// `look` is where the eyes are (-1 left, 0 ahead, 1 right); `arm` raises an
// arm to that side (the point goes to that player).
const CHAIR = [
  '..ccccccccccccc..',
  '..kkkkkkkkkkkkk..',
  '...k.........k...',
  '...k.........k...',
  '...k.........k...',
  '...kkkkkkkkkkk...',
  '..k...........k..',
  '..k...........k..',
  '..k...........k..',
  '..k...........k..',
  '..kkkkkkkkkkkkk..',
  '.k.............k.',
  '.k.............k.',
  '.k.............k.',
  '.k.............k.',
  '.kkkkkkkkkkkkkkk.',
  'k...............k',
  'k...............k',
  'k...............k',
]
function umpire(look, arm) {
  const eyes = ['kSSSkSS', 'SkSSSkS', 'SSkSSSk'][look + 1]
  const g = [
    '......UUUUU......',
    '.....UUUUUUU.....',
    '.....SSSSSSS.....',
    `.....${eyes}.....`,
    '......SSSSS......',
    '....WWWWWWWWW....',
    '...WWWWWWWWWWW...',
    '...WWWWWWWWWWW...',
    ...CHAIR,
  ].map((row) => [...row])
  // the raised arm: sleeve, forearm, hand
  for (const [x, y, ch] of [[3, 4, 'W'], [2, 3, 'W'], [2, 2, 'S'], [2, 1, 'S']]) if (arm) g[y][arm < 0 ? x : 16 - x] = ch
  outline(g, false) // the chair is an open frame: its gaps are not pockets
  return { w: g[0].length, h: g.length, rows: g.map((row) => row.join('')) }
}
export const UMPIRE = { left: umpire(-1, 0), ahead: umpire(0, 0), right: umpire(1, 0), callLeft: umpire(-1, -1), callRight: umpire(1, 1) }
export const UMPIRE_PALETTE = { U: PAL.chalk, S: '#f0b48a', W: '#2f6fb5', c: '#b07a45', k: INK, o: INK }

// ---------- playing cards ----------
// 13 x 17, plus a 1-pixel ink drop underneath. o ink · f face · d face shade.
export const CARD_W = 13
export const CARD_H = 18

// rank glyphs, 5 x 7 with two-pixel stems, from the game's cards ("10" is 8 wide)
const GLYPHS = {
  A: '.###. ##.## ##.## ##### ##.## ##.## ##.##',
  2: '.###. ##.## ...## ..##. .##.. ##... #####',
  3: '####. ...## ...## .###. ...## ...## ####.',
  4: '##.## ##.## ##.## ##### ...## ...## ...##',
  5: '##### ##... ####. ...## ...## ##.## .###.',
  6: '.###. ##... ##... ####. ##.## ##.## .###.',
  7: '##### ...## ...## ..##. ..##. .##.. .##..',
  8: '.###. ##.## ##.## .###. ##.## ##.## .###.',
  9: '.###. ##.## ##.## .#### ...## ...## .###.',
  10: '##..###. ##.##.## ##.##.## ##.##.## ##.##.## ##.##.## ##..###.',
  J: '..### ...## ...## ...## ...## ##.## .###.',
  Q: '.###. ##.## ##.## ##.## ##.## ##.#. .##.#',
  K: '##.## ##.## ####. ###.. ####. ##.## ##.##',
}
// the four suits, 5 x 5
const PIPS = {
  hearts: '##.## ##### ##### .###. ..#..',
  diamonds: '..#.. .###. ##### .###. ..#..',
  spades: '..#.. .###. ##### ##### ..#..',
  clubs: '.###. .###. ##### ##### ..#..',
}
export const RANKS = Object.keys(GLYPHS)
export const SUITS = Object.keys(PIPS)
export const isRed = (suit) => suit === 'hearts' || suit === 'diamonds'

function cardShell(face, shade) {
  const g = []
  for (let y = 0; y < CARD_H; y++) {
    let row = ''
    for (let x = 0; x < CARD_W; x++) {
      const corner = (x === 0 || x === CARD_W - 1) && (y === 0 || y === CARD_H - 2)
      const drop = y === CARD_H - 1
      if (drop) row += x === 0 || x === CARD_W - 1 ? '.' : 'o'
      else if (corner) row += '.'
      else if (x === 0 || x === CARD_W - 1 || y === 0 || y === CARD_H - 2) row += 'o'
      else if (x === CARD_W - 2 || y === CARD_H - 3) row += shade
      else row += face
    }
    g.push([...row])
  }
  return g
}
function stamp(g, src, x, y, ch) {
  src.split(' ').forEach((row, j) => [...row].forEach((c, i) => c === '#' && (g[y + j][x + i] = ch)))
}

// the face of a card: its rank over its suit, in the suit's colour ('p')
export function cardFace(rank, suit) {
  const g = cardShell('f', 'd')
  stamp(g, GLYPHS[rank], rank === '10' ? 2 : 4, 2, 'p')
  stamp(g, PIPS[suit], 4, 10, 'p')
  return { w: CARD_W, h: CARD_H, rows: g.map((row) => row.join('')), red: isRed(suit) }
}
export const cardPalette = (red) => ({ o: INK, f: PAL.chalk, d: PAL.chalkDk, p: red ? PAL.red : INK })

// the back: a red field, one chalk rule, a ball in the middle
export const CARD_BACK = (() => {
  const g = cardShell('r', 'R')
  for (let y = 2; y < CARD_H - 3; y++) for (let x = 2; x < CARD_W - 2; x++) if (x === 2 || x === CARD_W - 3 || y === 2 || y === CARD_H - 4) g[y][x] = 'c'
  stamp(g, '.#. ### .#.', 5, 7, 'b')
  return { w: CARD_W, h: CARD_H, rows: g.map((row) => row.join('')) }
})()
export const CARD_BACK_PALETTE = { o: INK, r: PAL.red, R: PAL.redDk, c: PAL.chalk, b: PAL.ball }

// ---------- balls ----------
// a disc with an ink rim: o rim · b body · h highlight · s shade.
// `flat` keeps the shade to one pixel inside the rim, so a number fits on it.
function disc(size, flat = false) {
  const mid = (size - 1) / 2
  const r = size / 2
  const inside = (x, y) => (x - mid) ** 2 + (y - mid) ** 2 < (r - 0.2) ** 2
  const rim = (x, y) => inside(x, y) && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1))
  const body = (x, y) => inside(x, y) && !rim(x, y)
  const rows = []
  for (let y = 0; y < size; y++) {
    let row = ''
    for (let x = 0; x < size; x++) {
      if (!inside(x, y)) row += '.'
      else if (rim(x, y)) row += 'o'
      else if (flat ? !body(x + 1, y) || !body(x, y + 1) : (x - mid + size * 0.16) ** 2 + (y - mid + size * 0.16) ** 2 > (r * 0.86) ** 2) row += 's'
      else if (!flat && (x - mid + size * 0.2) ** 2 + (y - mid + size * 0.2) ** 2 < (r * 0.28) ** 2) row += 'h'
      else row += 'b'
    }
    rows.push(row)
  }
  return { w: size, h: size, rows }
}
// the ball in play
export const BALL = disc(5)
// The big ball that shows a hand's total (the game shows it in a tennis
// ball too). Its colour says how the hand stands, in steps like the game's.
export const TALLY = disc(13, true)
export const BALL_PALETTE = { o: INK, b: PAL.ball, h: PAL.ballLt, s: PAL.ballDk }
export const TALLY_PALETTES = {
  low: { o: INK, b: PAL.ball, s: PAL.ballDk, ink: INK },
  twentyOne: { o: INK, b: PAL.gold, s: PAL.goldDk, ink: INK },
  bust: { o: INK, b: PAL.red, s: PAL.redDk, ink: PAL.chalk },
}

// ---------- digits ----------
// 3 x 5, for the totals
export const SMALL_DIGITS = {
  0: 'XXX X.X X.X X.X XXX',
  1: '.X. XX. .X. .X. XXX',
  2: 'XXX ..X XXX X.. XXX',
  3: 'XXX ..X .XX ..X XXX',
  4: 'X.X X.X XXX ..X ..X',
  5: 'XXX X.. XXX ..X XXX',
  6: 'XXX X.. XXX X.X XXX',
  7: 'XXX ..X .X. .X. .X.',
  8: 'XXX X.X XXX X.X XXX',
  9: 'XXX X.X XXX ..X XXX',
}
// a cup, for the side of the scoreboard that has just won a game
export const CUP = '.#####. #.###.# #.###.# .#####. ..###.. ...#... .#####.'
// 5 x 7, for the scoreboard: the card glyphs, plus a 0 and a 1 of their own
export const BIG_DIGITS = {
  ...Object.fromEntries(['2', '3', '4', '5', '6', '7', '8', '9'].map((d) => [d, GLYPHS[d]])),
  0: '.###. ##.## ##.## ##.## ##.## ##.## .###.',
  1: '..##. .###. ..##. ..##. ..##. ..##. .####',
}
