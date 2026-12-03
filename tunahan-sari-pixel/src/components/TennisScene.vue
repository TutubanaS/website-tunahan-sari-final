<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  BALL,
  BALL_PALETTE,
  BIG_DIGITS,
  CARD_BACK,
  CARD_BACK_PALETTE,
  CARD_H,
  CARD_W,
  CUP,
  INK,
  JUMP_LIFT,
  KITS,
  PAL,
  PLAYER,
  PLAYER_FEET_X,
  PLAYER_GROUND,
  PLAYER_W,
  RANKS,
  REACH,
  SMALL_DIGITS,
  SUITS,
  TALLY,
  TALLY_PALETTES,
  UMPIRE,
  UMPIRE_PALETTE,
  cardFace,
  cardPalette,
} from '../tennisSprites.js'

// A small animated pixel scene that shows what TennisJack is: blackjack played
// as a tennis match, drawn in the game's own colours.
//
// Two players rally on a hard court seen from the side. Each has a hand of
// cards hanging over their half and a ball beside it with the hand's total.
// Two cards each are dealt, one serves, and then every stroke is a "hit":
// a player below 17 takes a card as they strike the ball. Going over 21 is a
// bust, and that shot dies in the net. Once both are standing, the better
// hand plays a winner past the other (after a lob and a smash, if the ball
// happens to be on the wrong racket). The board counts 15, 30, 40, game.
//
// Like the gallery scene, there is no box round it: a transparent canvas, the
// full width of the postcard, with the court lying on its bottom edge.
// Plain canvas and plain JS state, outside Vue reactivity; it only runs
// while its layer is on screen and its card is in view.

// ---------- the scene, in scene pixels ----------
const ROWS = 62
const BAND = 11 // the court: a strip along the bottom, seen at a low angle
const GROUND = ROWS - 5 // where feet stand: the middle of the court's depth
const NEAR_Y = ROWS - 2 // the near sideline, and the far one
const FAR_Y = ROWS - 10
const SKEW = 10 // how far the far sideline is pushed to the right
const NET_H = 14
const NET_CLEAR = 20 // how high the middle of the ball has to pass over the net
const BALL_R = 2.5
const HAND_X = 4 // the hands: margin and top (the step from card to card is in layout())
const HAND_Y = 3
const BOARD_W = 35
const SHADOW = '#1c2c54'
const FENCE = 'rgb(7 26 48 / 0.16)' // the back fence, as faint as the gallery's panelling
const TENNIS = ['0', '15', '30', '40'] // how points are called
const GAMES_TO_WIN = 2

const canvas = ref(null)
let ctx = null
let px = 3 // size of one scene pixel on screen
let cols = 0 // width of the scene in scene pixels
let pitch = 11 // the step from one card of a hand to the next
let G = null // where things are, see layout()
let backdrop = null // the court, drawn once
let netImg = null
let raf = 0
let last = 0
let observer = null
let still = false

// ---------- sprites, drawn once into small canvases ----------
function bake(sprite, palette, flip = false) {
  const c = document.createElement('canvas')
  c.width = sprite.w
  c.height = sprite.h
  const g = c.getContext('2d')
  sprite.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const colour = palette[row[x]]
      if (!colour) continue
      g.fillStyle = colour
      g.fillRect(flip ? sprite.w - 1 - x : x, y, 1, 1)
    }
  })
  return c
}

let SPR = null // [left player, right player] -> pose -> [canvas, ...]
let BALL_IMG = null
let BACK_IMG = null
let TALLY_IMG = null // state -> canvas
let UMP_IMG = null // pose -> canvas
const faces = new Map()

function bakeAll() {
  SPR = KITS.map((kit, who) => Object.fromEntries(Object.entries(PLAYER).map(([name, frames]) => [name, [frames].flat().map((f) => bake(f, kit, who === 1))])))
  BALL_IMG = bake(BALL, BALL_PALETTE)
  BACK_IMG = bake(CARD_BACK, CARD_BACK_PALETTE)
  TALLY_IMG = Object.fromEntries(Object.entries(TALLY_PALETTES).map(([state, palette]) => [state, bake(TALLY, palette)]))
  UMP_IMG = Object.fromEntries(Object.entries(UMPIRE).map(([pose, sprite]) => [pose, bake(sprite, UMPIRE_PALETTE)]))
}

function faceOf(card) {
  const key = card.rank + card.suit
  if (!faces.has(key)) {
    const sprite = cardFace(card.rank, card.suit)
    faces.set(key, bake(sprite, cardPalette(sprite.red)))
  }
  return faces.get(key)
}

// ---------- drawing helpers (all in scene pixels) ----------
const rect = (colour, x, y, w, h) => {
  ctx.fillStyle = colour
  ctx.fillRect(Math.round(x) * px, Math.round(y) * px, Math.round(w) * px, Math.round(h) * px)
}
const blit = (img, x, y, w = img.width, h = img.height) => ctx.drawImage(img, Math.round(x) * px, Math.round(y) * px, Math.round(w) * px, Math.round(h) * px)

// a number in one of the digit sets; `gap` is the space between digits
function drawDigits(set, text, colour, x, y) {
  let at = x
  for (const ch of String(text)) {
    const rows = set[ch].split(' ')
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] !== '.') rect(colour, at + i, y + j, 1, 1)
    })
    at += rows[0].length + 1
  }
}
const digitsWidth = (set, text) => [...String(text)].reduce((w, ch) => w + set[ch].split(' ')[0].length + 1, -1)

const lerp = (a, b, t) => a + (b - a) * t
const clamp01 = (t) => Math.max(0, Math.min(1, t))
const smooth = (t) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
// settles with a small overshoot
const backOut = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2

// ---------- layout: the court, drawn once per size ----------
// the sideways shift of a court row: the further back, the further right
const shear = (y) => Math.round((SKEW * (NEAR_Y - y)) / (NEAR_Y - FAR_Y))

function layout() {
  const el = canvas.value
  const width = el.clientWidth
  if (!width) return false
  px = width < 420 ? 2 : 3
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  el.width = Math.round(width * dpr)
  el.height = Math.round(ROWS * px * dpr)
  el.style.height = `${ROWS * px}px`
  ctx = el.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.imageSmoothingEnabled = false
  const was = cols
  cols = Math.ceil(width / px)
  if (cols === was && backdrop) return false

  // the baselines on the near sideline, and the net between them
  const b0 = 15
  const b1 = cols - 16 - SKEW
  const net = Math.round((b0 + b1) / 2)
  const mid = SKEW / 2 // the shift at the depth the players are at
  // a hand of four cards and its total must end before the scoreboard starts
  pitch = Math.min(11, Math.floor((net + mid - BOARD_W / 2 - 2 - HAND_X - CARD_W - 2 - TALLY.w) / 3))
  G = {
    netX: net + mid,
    netLeft: net - 1,
    base: [b0 + mid, b1 + mid],
    home: [b0 + mid + 4, b1 + mid - 4], // where each player waits, just inside their baseline
    volley: [net + mid - 36, net + mid + 36], // where they come to for a smash
    boardX: Math.round(net + mid - BOARD_W / 2),
    chairX: net + SKEW + 4, // the umpire's chair, just past the far net post
  }

  backdrop = document.createElement('canvas')
  backdrop.width = cols
  backdrop.height = ROWS
  const b = backdrop.getContext('2d')
  const fill = (colour, x, y, w, h) => {
    b.fillStyle = colour
    b.fillRect(x, y, w, h)
  }
  const top = ROWS - BAND
  fill(INK, 0, top - 1, cols, 1)
  fill(PAL.courtDk, 0, top, cols, BAND) // the run-off, from edge to edge
  for (let y = FAR_Y; y <= NEAR_Y; y++) fill(PAL.court, b0 + shear(y), y, b1 - b0 + 1, 1)
  // chalk: sidelines, baselines, service lines and the line between the service boxes
  fill(PAL.chalk, b0 + SKEW, FAR_Y, b1 - b0 + 1, 1)
  fill(PAL.chalk, b0, NEAR_Y, b1 - b0 + 1, 1)
  const service = Math.round((b1 - b0) * 0.27)
  for (let y = FAR_Y; y <= NEAR_Y; y++) {
    fill(PAL.chalk, b0 + shear(y), y, 2, 1)
    fill(PAL.chalk, b1 + shear(y) - 1, y, 2, 1)
    fill(PAL.chalk, net - service + shear(y), y, 1, 1)
    fill(PAL.chalk, net + service + shear(y), y, 1, 1)
  }
  fill(PAL.chalk, net - service + shear(GROUND - 2), GROUND - 2, service * 2, 1)

  // The net runs across the court, so at this angle it is a narrow slanted
  // sheet: a post at each sideline, white tape along the top, mesh below.
  const depth = NEAR_Y - FAR_Y
  netImg = document.createElement('canvas')
  netImg.width = SKEW + 4
  netImg.height = NET_H + depth + 2
  const n = netImg.getContext('2d')
  for (let i = 0; i <= SKEW; i++) {
    const base = netImg.height - 1 - Math.round((i * depth) / SKEW)
    const tapeY = base - NET_H
    for (let y = tapeY + 3; y < base; y++) {
      n.fillStyle = INK
      n.globalAlpha = (i + y) % 2 ? 0.14 : 0.5
      n.fillRect(i + 1, y, 1, 1)
    }
    n.globalAlpha = 1
    n.fillStyle = INK
    n.fillRect(i + 1, tapeY, 1, 1)
    n.fillRect(i + 1, tapeY + 3, 1, 1)
    n.fillStyle = PAL.chalk
    n.fillRect(i + 1, tapeY + 1, 1, 2)
  }
  n.fillStyle = INK
  n.fillRect(0, netImg.height - NET_H - 2, 2, NET_H + 2) // the near post
  n.fillRect(SKEW + 2, 0, 2, NET_H + 2) // the far post
  return true
}

// ---------- a point, decided up front ----------
// Everything that happens in a point is worked out when it starts: the cards
// and when each is taken, every stroke, every flight of the ball. Drawing it
// is then only a matter of how much time has passed.
let rand = Math.random
const VALUE = { A: 11, J: 10, Q: 10, K: 10 }

function handValue(cards) {
  let v = 0
  let aces = 0
  for (const c of cards) {
    v += VALUE[c.rank] ?? Number(c.rank)
    if (c.rank === 'A') aces++
  }
  for (; v > 21 && aces; aces--) v -= 10
  return v
}

const DEAL_AT = 0.3 // the four cards of the deal, one after another
const DEAL_STEP = 0.22
const BOUNCE = 0.55 // the server bounces the ball while the cards are dealt...
const TOSS = 0.55 // ...then throws it up and serves
const SERVE_AT = BOUNCE * 2.5 + TOSS
const FLIP = 0.34 // a card turning over as it lands in a hand
const SEEN = 0.17 // from then on its value counts in the total
const HOLD = 1.9 // how long the result is shown
const dir = (who) => (who === 0 ? 1 : -1) // which way a player faces and hits

function tryPoint(server) {
  const deck = RANKS.flatMap((rank) => SUITS.map((suit) => ({ rank, suit })))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const hands = [[], []]
  const give = (who, at) => hands[who].push({ ...deck.pop(), at })
  for (let i = 0; i < 4; i++) give(i % 2, DEAL_AT + i * DEAL_STEP)
  const standing = [0, 1].map((who) => handValue(hands[who]) >= 17)

  const strokes = [] // { who, t, overhead }
  const shots = [] // the flights of the ball, one per stroke
  const actions = [[], []] // per player: { t, kind } for the swing of each stroke
  const stations = [0, 1].map((who) => [{ t: 0, x: G.home[who] }]) // per player: where their feet have to be, and when

  let who = server
  let at = SERVE_AT
  let feet = G.home[server]
  let overhead = true // the serve
  let result = null
  for (let k = 0; !result; k++) {
    // a stroke is a hit: below 17, the player takes a card as they strike
    let bust = false
    if (k > 0 && !standing[who]) {
      give(who, at)
      const v = handValue(hands[who])
      bust = v > 21
      standing[who] = v >= 17 || hands[who].length >= 4
    }
    const decided = standing[0] && standing[1]
    const [mine, theirs] = [handValue(hands[who]), handValue(hands[1 - who])]
    if (decided && !bust && mine === theirs) return null // a push: deal again

    const d = dir(who)
    const reach = overhead ? REACH.smash : REACH.hit
    const from = { x: feet + d * reach.dx, h: reach.h }
    strokes.push({ who, t: at, overhead, x: from.x, h: from.h })
    actions[who].push({ t: at, kind: overhead ? 'over' : 'fore' })
    stations[who].push({ t: at, x: feet })
    const other = 1 - who

    if (bust) {
      // over 21: the ball goes into the net
      shots.push({ kind: 'net', t0: at, dur: 0.36, from, to: { x: G.netX - d * 3, h: 9 } })
      result = { winner: other, bust: who, at: at + 0.36 }
    } else if (decided && mine > theirs) {
      // The better hand: a winner, in off the court and out past the other
      // player. A forehand skids through at their feet; a smash (or an ace)
      // lands short and kicks up over their head.
      const dur = overhead ? 0.72 : 0.66
      const bounce = { x: G.base[other] - d * (overhead ? 40 + rand() * 10 : 6 + rand() * 8), h: BALL_R }
      const to = { x: d > 0 ? cols + 8 : -8, h: overhead ? 16 : 13 }
      const shot = arc({ kind: 'winner', t0: at, dur, from, to, bounce, rise: overhead ? 22 : 5 }, 2)
      shots.push(shot)
      // the other player gets there late
      actions[other].push({ t: at + dur * shot.qb + 0.1, kind: 'miss' })
      result = { winner: who, bust: -1, at: at + dur * shot.qb + 0.22 }
    } else if (decided && k > 0) {
      // the worse hand can only put the ball up; the other comes in to smash it
      const dur = 1.25
      feet = G.volley[other]
      const to = { x: feet - d * REACH.smash.dx, h: REACH.smash.h }
      shots.push({ kind: 'lob', t0: at, dur, from, to, peak: 10 })
      overhead = true
      who = other
      at += dur
    } else {
      // an ordinary serve or rally shot: over the net, one bounce, onto the other racket
      const dur = k === 0 ? 0.86 : 0.98 + rand() * 0.1
      feet = G.home[other] - d * (rand() * 12 - 3)
      const to = { x: feet - d * REACH.hit.dx, h: REACH.hit.h }
      const bounce = { x: to.x - d * (20 + rand() * 10), h: BALL_R }
      shots.push(arc({ kind: k === 0 ? 'serve' : 'rally', t0: at, dur, from, to, bounce, rise: 3 }, k === 0 ? 2 : 13))
      overhead = false
      who = other
      at += dur
    }
  }
  return { server, hands, strokes, shots, actions, stations, ...result, end: result.at + HOLD, scored: false, game: false }
}

// A flight with a bounce: how high it must arc to clear the net, and how
// the time is shared between the two halves (the ball slows after it lands).
function arc(shot, minPeak) {
  const { from, bounce, to } = shot
  const u = clamp01((G.netX - from.x) / (bounce.x - from.x))
  const needed = u > 0.02 && u < 0.98 ? (NET_CLEAR - BALL_R - (from.h - BALL_R) * (1 - u)) / (4 * u * (1 - u)) : 0
  shot.peak = Math.max(minPeak, needed)
  const before = Math.abs(bounce.x - from.x)
  const after = Math.abs(to.x - bounce.x) * 1.25
  shot.qb = before / (before + after)
  return shot
}

function newPoint(server) {
  for (let tries = 0; tries < 40; tries++) {
    const p = tryPoint(server)
    if (p) return p
  }
  return tryPoint(server) || newPoint(server)
}

// ---------- the match ----------
let clock = 0 // seconds the scene has been running
let started = 0 // when the point being played began
let point = null
let server = 0
let score = [0, 0] // points won this game, as indexes into TENNIS
let games = [0, 0]
let scoredAt = -10 // when the board last changed, and for whom
let scoredFor = 0

function update() {
  if (!point) {
    point = newPoint(server)
    started = clock
  }
  const t = clock - started
  if (!point.scored && t >= point.at + 0.3) {
    // the point goes on the board; the fourth one is the game
    point.scored = true
    scoredAt = clock
    scoredFor = point.winner
    if (++score[point.winner] > 3) {
      point.game = true
      point.end += 1
      games[point.winner]++
    }
  }
  if (t >= point.end) {
    if (point.game) {
      score = [0, 0]
      if (games[point.winner] >= GAMES_TO_WIN) games = [0, 0]
      server = 1 - server
    }
    point = newPoint(server)
    started = clock
  }
}

// ---------- where everything is at time t of the point ----------
function ballAt(t) {
  const P = point
  const s0 = P.strokes[0]
  const d = dir(P.server)
  const hold = { x: G.home[P.server] + d * 8, h: 12.5 }
  if (t < SERVE_AT - TOSS) {
    // bounced on the court by the server
    const u = (t % BOUNCE) / BOUNCE
    return { x: hold.x, h: BALL_R + (hold.h - BALL_R) * (1 - (2 * u - 1) ** 2) }
  }
  if (t < SERVE_AT) {
    // thrown up: it rises past the racket and is met on the way down
    const u = (t - (SERVE_AT - TOSS)) / TOSS
    return { x: lerp(hold.x, s0.x, smooth(u)), h: lerp(hold.h, s0.h, u) + 36 * u * (1 - u) }
  }
  let shot = P.shots[0]
  for (const s of P.shots) if (s.t0 <= t) shot = s
  const q = (t - shot.t0) / shot.dur
  if (q <= 1) return along(shot, q)
  if (shot.kind !== 'net') return null // a winner has left the court
  // off the net: it drops, hops once and lies there
  const fall = t - shot.t0 - shot.dur
  const back = dir(P.bust) * -1
  const drop = shot.to.h - 70 * fall * fall
  const hop = Math.max(0, 0.9 - Math.abs(fall - 0.6) * 4.5) * 2
  return { x: shot.to.x + back * Math.min(5, fall * 9), h: Math.max(BALL_R + (fall > 0.3 ? hop : 0), drop) }
}

function along(s, q) {
  if (s.kind === 'lob') return { x: lerp(s.from.x, s.to.x, q), h: lerp(s.from.h, s.to.h, q) + 4 * s.peak * q * (1 - q) }
  if (s.kind === 'net') return { x: lerp(s.from.x, s.to.x, q), h: lerp(s.from.h, s.to.h, q) + 8 * q * (1 - q) }
  if (q < s.qb) {
    const u = q / s.qb
    return { x: lerp(s.from.x, s.bounce.x, u), h: lerp(s.from.h, BALL_R, u) + 4 * s.peak * u * (1 - u) }
  }
  const v = (q - s.qb) / (1 - s.qb)
  return { x: lerp(s.bounce.x, s.to.x, v), h: lerp(BALL_R, s.to.h, v) + 4 * s.rise * v * (1 - v) }
}

// A player's feet: from one stroke to where the next one has to be played,
// leaving after the swing and arriving in time for the next.
function feetAt(who, t) {
  const st = point.stations[who]
  let i = 0
  while (i < st.length - 1 && st[i + 1].t <= t) i++
  const a = st[i]
  const b = st[i + 1]
  if (!b) return a.x
  const from = a.t + 0.3
  const to = b.t - 0.24
  const u = to > from ? (t - from) / (to - from) : (t - a.t) / (b.t - a.t)
  return lerp(a.x, b.x, smooth(u))
}

// which drawing of a player to show: { name, frame, lift }
function poseAt(who, t) {
  const P = point
  for (const a of P.actions[who]) {
    const dt = t - a.t
    if (a.kind === 'over') {
      if (dt >= -TOSS && dt < -0.06) return { name: 'toss', frame: 0, lift: 0 }
      if (dt >= -0.06 && dt < 0.1) return { name: 'smash', frame: 0, lift: JUMP_LIFT }
      if (dt >= 0.1 && dt < 0.36) return { name: 'follow', frame: 0, lift: 0 }
    } else if (a.kind === 'fore') {
      if (dt >= -0.34 && dt < -0.06) return { name: 'back', frame: 0, lift: 0 }
      if (dt >= -0.06 && dt < 0.09) return { name: 'hit', frame: 0, lift: 0 }
      if (dt >= 0.09 && dt < 0.34) return { name: 'follow', frame: 0, lift: 0 }
    } else {
      // too late for the ball: a swing at nothing
      if (dt >= -0.22 && dt < 0.04) return { name: 'back', frame: 0, lift: 0 }
      if (dt >= 0.04 && dt < 0.3) return { name: 'hit', frame: 0, lift: 0 }
    }
  }
  if (t >= P.at + 0.12) {
    if (P.winner !== who) return { name: 'sad', frame: 0, lift: 0 }
    const hop = Math.floor((t - P.at) / 0.17) % 2
    return { name: 'cheer', frame: hop, lift: hop ? JUMP_LIFT : 0 }
  }
  const speed = Math.abs(feetAt(who, t + 0.03) - feetAt(who, t - 0.03)) / 0.06
  if (speed > 6) return { name: 'run', frame: Math.floor(t / 0.13) % 2, lift: 0 }
  return { name: 'idle', frame: Math.floor(t / 0.32 + who * 0.5) % 2, lift: 0 }
}

// ---------- drawing ----------
function drawPlayer(who, t) {
  const feet = Math.round(feetAt(who, t))
  const pose = poseAt(who, t)
  const reach = pose.lift ? 5 : 8
  rect(SHADOW, feet - reach, GROUND, reach * 2 + 1, 1)
  blit(SPR[who][pose.name][pose.frame], feet - (who === 0 ? PLAYER_FEET_X : PLAYER_W - 1 - PLAYER_FEET_X), GROUND - PLAYER_GROUND - pose.lift)
}

function drawBall(t) {
  const ball = ballAt(t)
  if (!ball) return
  const fast = point.shots.find((s) => s.kind === 'winner' && t > s.t0)
  if (fast) {
    // a winner leaves a short trail
    for (const [i, size] of [[3, 1], [2, 2], [1, 2]]) {
      const then = along(fast, clamp01((t - i * 0.028 - fast.t0) / fast.dur))
      rect(PAL.ballDk, then.x - size / 2, GROUND - then.h - size / 2, size, size)
    }
  }
  // its shadow on the court: smaller the higher it is
  const wide = ball.h > 14 ? 1 : 3
  rect(SHADOW, ball.x - wide / 2, GROUND, wide, 1)
  blit(BALL_IMG, ball.x - BALL_R, GROUND - ball.h - BALL_R)
}

function drawEffects(t) {
  // a spark where a racket meets the ball
  for (const s of point.strokes) {
    const age = t - s.t
    if (age < 0 || age >= 0.1) continue
    const r = 4 + Math.floor(age / 0.05)
    const y = GROUND - s.h
    for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) rect(INK, s.x + dx - 0.5, y + dy - 0.5, 1, 1)
  }
  // dust where it lands
  for (const s of point.shots) {
    if (!s.bounce) continue
    const age = (t - (s.t0 + s.dur * s.qb)) / 0.24
    if (age < 0 || age >= 1) continue
    for (const side of [-1, 1]) rect(PAL.chalk, s.bounce.x + side * (2 + age * 4), GROUND - 2 - age * 2, 1, 1)
  }
}

// a hand: its cards in a row from the edge of the scene inwards, and the
// total in a ball at the end of the row
function drawHand(who, t) {
  const P = point
  const cards = P.hands[who].filter((c) => t >= c.at)
  if (!cards.length) return
  const slot = (i) => (who === 0 ? HAND_X + i * pitch : cols - HAND_X - CARD_W - i * pitch)
  // at the end of the point the cards fold away
  const leave = clamp01((t - (P.end - 0.3)) / 0.3)

  cards.forEach((card, i) => {
    const u = clamp01((t - card.at) / FLIP)
    // it drops into place from just above, turning from its back to its face
    const turn = Math.min(1, u * 1.3)
    let w = Math.max(1, Math.round(CARD_W * Math.abs(Math.cos(Math.PI * turn))))
    if (leave) w = Math.round(CARD_W * (1 - leave))
    if (w < 1) return
    const y = HAND_Y - Math.round((1 - backOut(u)) * 5)
    blit(turn < 0.5 ? BACK_IMG : faceOf(card), slot(i) + (CARD_W - w) / 2, y, w, CARD_H)
  })
  if (leave > 0.4) return

  // the total counts the cards that have turned face up
  const seen = P.hands[who].filter((c) => t >= c.at + SEEN)
  if (!seen.length) return
  const value = handValue(seen)
  const state = value > 21 ? 'bust' : value === 21 ? 'twentyOne' : 'low'
  const newest = cards[cards.length - 1]
  const edge = (n) => (who === 0 ? slot(n - 1) + CARD_W + 2 : slot(n - 1) - 2 - TALLY.w)
  // it slides along as the row grows
  let x = lerp(edge(Math.max(1, cards.length - 1)), edge(cards.length), smooth((t - newest.at) / FLIP))
  let y = HAND_Y + 2
  const sinceSeen = t - seen[seen.length - 1].at - SEEN
  if (sinceSeen < 0.1) y -= 1 // a little hop when the total changes
  const sinceEnd = t - P.at
  if (sinceEnd > 0 && P.bust === who && sinceEnd < 0.45) x += Math.floor(sinceEnd / 0.05) % 2 ? 1 : -1 // a bust shakes
  if (sinceEnd > 0.1 && P.winner === who && P.bust < 0 && sinceEnd < 0.7) y -= Math.floor(sinceEnd / 0.1) % 2 ? 2 : 0 // the better hand hops
  blit(TALLY_IMG[state], x, y)
  drawDigits(SMALL_DIGITS, value, TALLY_PALETTES[state].ink, Math.round(x) + Math.floor((TALLY.w - digitsWidth(SMALL_DIGITS, value)) / 2), y + 4)
  if (state === 'twentyOne' && Math.floor(t / 0.2) % 2) {
    // 21 glints
    for (const [dx, dy] of [[-2, 1], [TALLY.w + 1, 2], [1, TALLY.h + 1], [TALLY.w, TALLY.h - 1]]) rect(PAL.goldDk, Math.round(x) + dx, y + dy, 1, 1)
  }
}

// the scoreboard, hung over the net: the points of each side (green left,
// red right), and under them a pip for each game won
function drawBoard() {
  const x = G.boardX
  const y = 1
  rect(INK, x + 1, y, BOARD_W - 2, 19)
  rect(INK, x, y + 1, BOARD_W, 16)
  rect(PAL.plum, x + 1, y + 1, BOARD_W - 2, 16)
  const since = clock - scoredAt
  for (const who of [0, 1]) {
    const left = x + (who === 0 ? 3 : 21)
    if (point?.game && scoredFor === who) {
      // game: that side of the board flashes, with a cup where the points were
      const lit = Math.floor(since / 0.16) % 2 === 0
      if (lit) rect(PAL.ball, left - 1, y + 2, 13, 9)
      drawDigits({ c: CUP }, 'c', lit ? INK : PAL.ball, left + 2, y + 3)
    } else {
      const text = TENNIS[Math.min(3, score[who])]
      const justScored = scoredFor === who && since >= 0 && since < 0.7
      const hop = justScored && since < 0.12 ? 1 : 0
      drawDigits(BIG_DIGITS, text, justScored ? PAL.ball : PAL.chalk, who === 0 ? left + 11 - digitsWidth(BIG_DIGITS, text) : left, y + 3 - hop)
    }
    rect(who === 0 ? PAL.green : PAL.red, left, y + 12, 11, 1)
    for (let i = 0; i < games[who]; i++) rect(PAL.ball, who === 0 ? left + i * 3 : left + 9 - i * 3, y + 14, 2, 2)
  }
  rect(PAL.violet, x + 17, y + 4, 1, 2)
  rect(PAL.violet, x + 17, y + 8, 1, 2)
}

// The umpire watches the ball, and when the point is over points to whoever won it.
function drawUmpire(t) {
  const ball = ballAt(t)
  const side = ball ? Math.sign(Math.round((ball.x - G.netX) / 14)) : 0
  let pose = side < 0 ? 'left' : side > 0 ? 'right' : 'ahead'
  if (t >= point.at + 0.25) pose = point.winner === 0 ? 'callLeft' : 'callRight'
  const img = UMP_IMG[pose]
  blit(img, G.chairX, ROWS - BAND + 1 - img.height) // it stands at the back of the run-off, behind the far sideline
}

function draw() {
  const t = clock - started
  ctx.clearRect(0, 0, canvas.value.clientWidth, ROWS * px)
  if (!point) return
  // the fence behind the court: a rail and its posts, one screen pixel thin
  const rail = ROWS - BAND - 19
  ctx.fillStyle = FENCE
  ctx.fillRect(0, rail * px, cols * px, 1)
  for (let x = 9; x < cols; x += 22) ctx.fillRect(x * px, rail * px, 1, 18 * px)
  blit(backdrop, 0, 0)
  drawUmpire(t)
  // the net shivers when a ball ends up in it
  const sinceNet = point.bust >= 0 ? t - point.at : -1
  const shiver = sinceNet >= 0 && sinceNet < 0.3 ? (Math.floor(sinceNet / 0.06) % 2 ? 0 : dir(point.bust)) : 0
  blit(netImg, G.netLeft + shiver, NEAR_Y - netImg.height + 1)
  drawPlayer(0, t)
  drawPlayer(1, t)
  drawBall(t)
  drawEffects(t)
  drawHand(0, t)
  drawHand(1, t)
  drawBoard()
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
  const dt = Math.max(0, Math.min(now - last, 50)) / 1000
  last = now
  if (!ctx || !G || !showing()) return // paused: the clock stands still
  clock += dt
  update()
  draw()
}

// With reduced motion there is no animation: one moment of a rally, with
// both hands on show and the board at 30-15. Always the same one.
function poseStill() {
  if (!G) return
  for (let seed = 1; seed < 400; seed++) {
    let a = seed * 2654435761
    rand = () => {
      a = (a + 0x6d2b79f5) | 0
      let x = Math.imul(a ^ (a >>> 15), 1 | a)
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296
    }
    point = tryPoint(0)
    // a point with a proper rally in it, and both players still in it
    if (point && point.strokes.length >= 4 && point.shots[2].kind === 'rally' && point.hands[0].length === 3) break
  }
  rand = Math.random
  score = [2, 1]
  games = [1, 0]
  scoredAt = -10
  started = 0
  clock = point.shots[2].t0 + point.shots[2].dur * 0.42
  point.scored = true
  draw()
}

onMounted(() => {
  bakeAll()
  still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  layout()
  observer = new ResizeObserver(() => {
    // a new width is a new court: the point in play no longer fits it
    if (layout() && !still) point = null
    if (still) poseStill()
    else if (ctx && point) draw()
  })
  observer.observe(canvas.value)
  if (still) {
    poseStill()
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
    class="tennis"
    role="img"
    aria-label="two tennis players rally on a court. each has a hand of playing cards and its total; every stroke adds a card. a hand over 21 puts the ball in the net, otherwise the better hand wins the point, and the scoreboard over the net counts 15, 30, 40, game"
  ></canvas>
</template>

<style scoped>
.tennis {
  display: block;
  width: 100%;
}
</style>
