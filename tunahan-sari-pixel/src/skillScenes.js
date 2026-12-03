import { INK, outline } from './tennisSprites.js'

// The four little scenes on the skills cards (drawn by SkillScene.vue on the
// machine in sceneKit.js). Like the gallery scene on the artvista card: a
// transparent canvas, figures standing on the bottom edge of the postcard.
//   tv       ai & llm: people with televisions for heads talk to each other;
//            what they say streams out token by token
//   network  ml & search: a small neural network works out what a picture is
//   coder    tech stack: Tunahan and a colleague typing at two desks, and a cat
//   talk     languages: men and women chat; each bubble holds the flag of the
//            language being spoken (english, dutch or turkish)

const PAPER = '#ffffff'

// A repeatable run of random numbers for a given seed (so that run number n
// of a scene always looks the same). The first few values of a small seed
// come out small, so they are thrown away.
function sequence(seed) {
  let a = seed % 2147483647 || 1
  const next = () => ((a = (a * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 6; i++) next()
  return next
}

// ---------- figures ----------
// Built from parts on a small grid, then outlined in ink (see tennisSprites).
// Facing right; a figure walking left is mirrored when drawn.
//   H hair · S skin · k ink (eye, tv frame: never outlined) · A top · a its
//   shade (the arm) · L trousers · B shoes · c tv screen · g tv panel · d dial
const FIG_W = 14

function figure(height, parts) {
  const g = Array.from({ length: height }, () => Array(FIG_W).fill('.'))
  for (const [x, y, rows] of parts) rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && (g[y + j][x + i] = ch)))
  outline(g)
  return g.map((row) => row.join(''))
}

const HEAD = [4, 1, ['.HHHH.', 'HHHHHH', 'HHSSSS', 'HSSSkS', 'HSSSSS', '.SSSS.']]
// hair for the women: long down the back, a ponytail, or a bob
const LONG = [3, 2, ['.H', 'HH', 'HH', 'HH', 'HH', 'HH', 'HH', '.H']]
const TAIL = [2, 2, ['.HH', 'HHH', 'HH.', '.H.', '.H.', '.H.']]
const BOB = [3, 2, ['HH', 'HH', 'HH', 'HH', 'HH']]
const TV = [
  2,
  0,
  ['...k....k...', '....k..k....', '.kkkkkkkkkk.', '.kcccccccgk.', '.kcccccccdk.', '.kcccccccgk.', '.kcccccccdk.', '.kcccccccgk.', '.kkkkkkkkkk.', '.....kk.....'].map((row) => row.slice(1)),
]
const BODY = ['.AAAA.', 'AAAAAA', 'AAAAAA', 'AAAAAA', 'AAAAAA', 'AAAAAA']
const ARM_DOWN = ['aa', 'aa', 'aa', 'aa', 'SS']
const ARM_TALK = ['aa..S', '.aaS.']
const TROUSERS = {
  stand: [4, ['.LLLL.', '.LLLL.', '.LL.LL', '.LL.LL', '.LL.LL', '.LL.LL', '.BB.BBB']],
  stride: [3, ['..LLLL..', '.LLLLLL.', '.LL..LL.', 'LL....LL', 'LL....LL', 'LL....LL', 'BB....BBB']],
  pass: [4, ['.LLLL.', '.LLLL.', '..LLL.', '..LLL.', '..LLL.', '..LLL.', '..BBBB']],
}
const SKIRT = {
  stand: [3, ['AAAAAAAA', 'AAAAAAAA', 'AAAAAAAA', '..SS.SS.', '..SS.SS.', '..SS.SS.', '..BB.BBB']],
  stride: [3, ['AAAAAAAA', 'AAAAAAAA', 'AAAAAAAA', '.SS...SS', '.SS...SS', '.SS...SS', '.BB...BBB']],
  pass: [3, ['AAAAAAAA', 'AAAAAAAA', 'AAAAAAAA', '...SSS..', '...SSS..', '...SSS..', '...BBBB.']],
}

// every drawing of one figure: { stand, stride, pass, talk }, each a pixel map
function poses({ head, extra = [], legs = TROUSERS, drop = 0 }) {
  const top = 7 + drop // where the body starts (a tv is taller than a head)
  const make = (leg, arm) =>
    figure(top + 14, [...extra, [leg[0], top + 6, leg[1]], [4, top, BODY], arm === 'talk' ? [6, top + 1, ARM_TALK] : [6, top + 1, ARM_DOWN], head])
  return { stand: make(legs.stand, 'down'), stride: make(legs.stride, 'down'), pass: make(legs.pass, 'down'), talk: make(legs.stand, 'talk') }
}

const MAN = poses({ head: HEAD })
const WOMAN_LONG = poses({ head: HEAD, extra: [LONG], legs: SKIRT })
const WOMAN_TAIL = poses({ head: HEAD, extra: [TAIL] })
const WOMAN_BOB = poses({ head: HEAD, extra: [BOB], legs: SKIRT })
const TV_HEAD = poses({ head: TV, drop: 3 })

const look = (colours) => ({ k: INK, o: INK, B: '#111827', ...colours })
const PEOPLE = [
  { poses: MAN, palette: look({ H: '#2d1f1a', S: '#e7ad84', A: '#1f9aa8', a: '#157583', L: '#22314d' }) },
  { poses: WOMAN_LONG, palette: look({ H: '#a8642a', S: '#f2c79a', A: '#d8384a', a: '#9c2233' }) },
  { poses: MAN, palette: look({ H: '#111827', S: '#c98d5e', A: '#f4c64a', a: '#c99522', L: '#3a4a6b' }) },
  { poses: WOMAN_TAIL, palette: look({ H: '#16121f', S: '#c98d5e', A: '#6a4a9a', a: '#432a68', L: '#22314d' }) },
  { poses: WOMAN_BOB, palette: look({ H: '#d9a441', S: '#f2c79a', A: '#3d8f5a', a: '#2c6b43' }) },
]
const TVS = [
  look({ c: '#7fdcfa', g: '#8a93a6', d: '#f4c64a', S: '#8a93a6', A: '#22314d', a: '#131c33', L: '#3a4a6b' }),
  look({ c: '#8ff0a4', g: '#8a93a6', d: '#d8384a', S: '#8a93a6', A: '#d8384a', a: '#9c2233', L: '#22314d' }),
  look({ c: '#f9d77a', g: '#8a93a6', d: '#1f9aa8', S: '#8a93a6', A: '#1f9aa8', a: '#157583', L: '#22314d' }),
  look({ c: '#f5a9c0', g: '#8a93a6', d: '#f4c64a', S: '#8a93a6', A: '#6a4a9a', a: '#432a68', L: '#3a4a6b' }),
].map((palette) => ({ poses: TV_HEAD, palette }))

// ---------- flags, for the speech bubbles of the languages scene ----------
// 9 x 6: english, dutch, turkish. b blue · r red · w white
const FLAGS = {
  en: ['rwbbrbbwr', 'bbwwrwwbb', 'rrrrrrrrr', 'rrrrrrrrr', 'bbwwrwwbb', 'rwbbrbbwr'],
  nl: ['rrrrrrrrr', 'rrrrrrrrr', 'wwwwwwwww', 'wwwwwwwww', 'bbbbbbbbb', 'bbbbbbbbb'],
  tr: ['rrrrrrrrr', 'rrwwrrrrr', 'rwrrrwrrr', 'rwrrrwrrr', 'rrwwrrrrr', 'rrrrrrrrr'],
}
const LANGUAGES = Object.keys(FLAGS)
const FLAG_COLOURS = { b: '#2f6fb5', r: '#d8384a', w: '#ffffff' }
// the colours tokens stream out in on a tv head's bubble
const TOKENS = ['#2f9fd0', '#e0a81e', '#d8587a', '#3aa864']

// A speech bubble whose tail points down at `cx`; its bottom edge is at
// `bottom`. Returns where its inside starts.
function bubble(s, cx, bottom, w, h) {
  const x = Math.max(1, Math.min(s.cols - w - 1, Math.round(cx - w / 2)))
  const y = bottom - h
  s.rect(INK, x + 1, y, w - 2, h)
  s.rect(INK, x, y + 1, w, h - 2)
  s.rect(PAPER, x + 1, y + 1, w - 2, h - 2)
  const tail = Math.max(x + 3, Math.min(x + w - 4, Math.round(cx)))
  s.rect(INK, tail - 1, bottom, 3, 1)
  s.rect(INK, tail, bottom + 1, 1, 1)
  s.rect(PAPER, tail, bottom - 1, 1, 2)
  return { x: x + 2, y: y + 2 }
}

// ---------- a street, for the languages scene ----------
// An Amsterdam street: a terrace of tall canal houses (each its own colour
// and gable, white-framed windows, a door up a step), and in front of them
// trees, lamp posts, a bench and two parked bikes along a cobbled pavement.
// The houses are a good deal taller than the people, as they should be.
// g G leaves, light and dark · t trunk · k ink · y lamp light · w wood
// r b the bikes' frames
function outlined(rows) {
  const w = Math.max(...rows.map((row) => row.length)) + 2
  const g = [Array(w).fill('.'), ...rows.map((row) => [...`.${row.padEnd(w - 2, '.')}.`]), Array(w).fill('.')]
  outline(g, false)
  return g.map((row) => row.join(''))
}
const TREE = outlined([
  '....ggggggg....',
  '..ggggGgggggg..',
  '.ggGgggggggGgg.',
  'gggggggGggggggg',
  'ggGgggggggggGgg',
  'gggggGggggGgggg',
  'ggggggggggggggg',
  '.ggGggggGggggg.',
  '..gggggggggGg..',
  '....ggggggg....',
  ...Array(14).fill('......tt.......'),
])
const LAMP = ['..kkk..', '.kyyyk.', '.kyyyk.', '.kyyyk.', '..kkk..', ...Array(21).fill('...k...'), '..kkk..']
const STREET_BENCH = ['k................k', 'kwwwwwwwwwwwwwwwwk', 'k................k', 'kwwwwwwwwwwwwwwwwk', 'k................k', 'kkkkkkkkkkkkkkkkkk', '.k..............k.', '.k..............k.', '.k..............k.']
// a bicycle; `f` is its frame, coloured per bike
const BIKE = [
  '.....kk.......kkk.',
  '......k.......k...',
  '.....ffffffffff...',
  '....f.f......ff...',
  '..kkk..f....f.fkk.',
  '.k..fk..f..f..k.fk',
  'k...f.k..ff..k..f.k'.slice(0, 18),
  'k.....k......k...k',
  '.k...k........k.k.',
  '..kkk..........k..',
]
const STREET_COLOURS = { g: '#3d8f5a', G: '#2c6b43', t: '#6e4a26', k: INK, o: INK, y: '#f9d77a', w: '#b07a45' }
const BIKES = [{ k: INK, f: '#d8384a' }, { k: INK, f: '#1f9aa8' }]
const PAVEMENT = '#cfc7b0'
const COBBLE = '#b8ae94'
// the houses: wall colour, and a darker shade of it for the plinth
const HOUSES = [
  ['#c9785a', '#a85c42'], // brick red
  ['#e6cf96', '#c9ad6c'], // ochre
  ['#8fa9c4', '#6f8aa6'], // slate blue
  ['#e9dfc8', '#cbbf9f'], // cream
  ['#b98470', '#96644f'], // terracotta
  ['#a9b89a', '#87987a'], // sage
  ['#d9a79b', '#b8857a'], // old rose
]
const TRIM = '#ffffff'
const GLASS = '#3f5680'
const GLASS_LIT = '#f9d77a'
const DOORS = ['#26543a', '#6e2a2a', '#22314d', '#4a3a26']

// The street is in two parts: the houses are painted once into a layer (they
// never change), and the things on the pavement are drawn in front of them.
function street() {
  let houses = null
  return {
    init(s) {
      const base = s.rows - 4 // the top of the kerb: the houses stand on it
      const rand = sequence(2027)
      houses = s.layer((g) => {
        const box = (colour, x, y, w, h) => {
          g.fillStyle = colour
          g.fillRect(x, y, w, h)
        }
        // a window: glass in a white frame, with a cross of glazing bars and a sill
        const pane = (x, y, lit) => {
          box(TRIM, x, y, 5, 7)
          box(lit ? GLASS_LIT : GLASS, x + 1, y + 1, 3, 5)
          box(TRIM, x + 2, y + 1, 1, 5)
          box(TRIM, x + 1, y + 3, 3, 1)
          box(TRIM, x - 1, y + 7, 7, 1)
        }
        for (let x = -5, i = 0; x < s.cols; i++) {
          const w = 17 + Math.floor(rand() * 3) * 2 // 17, 19 or 21 wide
          const floors = 3 + (rand() < 0.4 ? 1 : 0)
          const h = floors * 10 + 3
          const [wall, shade] = HOUSES[(i * 3 + 1) % HOUSES.length]
          const top = base - h
          const mid = x + Math.floor(w / 2)
          // The gable, one of three kinds. Each is drawn as a stack of rows,
          // widest at the bottom: ink first, the wall colour inside it.
          const kind = i % 3
          const rows = [] // half-widths, from the eaves up
          if (kind === 0) for (let k = 0; k < 9; k++) rows.push(Math.floor(w / 2) - Math.floor(k / 3) * 3) // steps
          else if (kind === 1) for (let k = 0; k < Math.floor(w / 2) - 1; k++) rows.push(Math.floor(w / 2) - k) // a point
          else for (const half of [w / 2, w / 2 - 1, 5, 5, 5, 5, 5, 4, 3]) rows.push(Math.floor(half)) // a neck
          rows.forEach((half, k) => {
            box(INK, mid - half, top - 1 - k, half * 2 + 1, 2)
            if (half > 1) box(wall, mid - half + 1, top - k, half * 2 - 1, 1)
          })
          // the front, its white cornice, and a darker plinth along the street
          box(INK, x, top, w, h)
          box(wall, x + 1, top + 1, w - 2, h - 1)
          box(TRIM, x + 1, top + 1, w - 2, 1)
          box(shade, x + 1, base - 3, w - 2, 3)
          // a window in the gable, and the beam they hoist the furniture up with
          box(TRIM, mid - 1, top - 5, 3, 4)
          box(GLASS, mid, top - 4, 1, 2)
          box(INK, mid - 1, top - rows.length - 1, 3, 1)
          // two windows to a floor; the ground floor has the door instead of one of them
          for (let f = 0; f < floors; f++) {
            const y = top + 4 + f * 10
            const ground = f === floors - 1
            const lit = () => rand() < 0.18
            if (!ground) {
              pane(x + 3, y, lit())
              pane(x + w - 8, y, lit())
            } else {
              const doorLeft = i % 2 === 0
              pane(doorLeft ? x + w - 8 : x + 3, y - 1, lit())
              const dx = doorLeft ? x + 3 : x + w - 9
              box(TRIM, dx, y - 2, 6, 11)
              box(DOORS[Math.floor(rand() * DOORS.length)], dx + 1, y, 4, 9)
              box(GLASS, dx + 1, y - 1, 4, 1) // the light over the door
              box(TRIM, dx + 4, y + 4, 1, 1) // its handle
              box(shade, dx - 1, base - 1, 8, 1) // the step up to it
            }
          }
          x += w - 1 // neighbours share a wall
        }
      })
    },
    draw(s) {
      const floor = s.rows
      s.blit(houses)
      // the pavement: cobbles, and a kerb
      s.rect(PAVEMENT, 0, floor - 3, s.cols, 3)
      for (let x = 0; x < s.cols; x += 4) {
        s.rect(COBBLE, x, floor - 3, 1, 1)
        s.rect(COBBLE, x + 2, floor - 2, 1, 1)
      }
      s.rect(INK, 0, floor - 4, s.cols, 1)
      const stand = (map, palette, at, flip) => s.sprite(map, palette, Math.round(s.cols * at - map[0].length / 2), floor - 3 - map.length + (map === TREE ? 1 : 0), flip)
      stand(TREE, STREET_COLOURS, 0.1)
      stand(BIKE, BIKES[0], 0.22)
      stand(LAMP, STREET_COLOURS, 0.33)
      stand(STREET_BENCH, STREET_COLOURS, 0.5)
      stand(TREE, STREET_COLOURS, 0.68)
      stand(BIKE, BIKES[1], 0.8, true)
      stand(LAMP, STREET_COLOURS, 0.92)
    },
  }
}

// ---------- people who walk about and stop to talk ----------
// Used twice: with televisions for heads (ai & llm) and with ordinary heads
// (languages). Each figure wanders along the card; most of the time it heads
// for someone who is free, and when it gets there the two of them talk, a
// few turns each, and then go their own ways.
const GAP = 16 // how far apart two figures stand to talk
const ROOM = 12 // the least room between two figures that are standing still
const APART = 36 // the least room between two conversations, so their bubbles do not collide
const TURN = 1.5 // seconds per thing said

function chat({ cast, tv, backdrop, rows = 40 }) {
  let agents = []
  let talks = []
  const rand = Math.random

  function wander(a, s) {
    const free = agents.filter((b) => b !== a && !b.talk && s.t > b.rest)
    a.mate = free.length && rand() < 0.8 ? free[Math.floor(rand() * free.length)] : null
    a.goal = 10 + rand() * (s.cols - 20)
  }

  // true if `x` is a spot where `a` (and its partner, if any) can stand:
  // nobody else standing right there, and no other conversation too near
  const standing = (b, s) => b.talk || b.goal === null || s.t < b.wait
  const clear = (x, a, partner, s) => !agents.some((b) => b !== a && b !== partner && standing(b, s) && Math.abs(b.x - x) < (b.talk && partner ? APART : ROOM))

  function startTalk(a, b, s) {
    const talk = { a, b, start: s.t, turns: 3 + Math.floor(rand() * 3), said: [] }
    for (let i = 0; i < talk.turns; i++) {
      talk.said.push(tv ? Array.from({ length: 5 + Math.floor(rand() * 4) }, () => ({ w: 2 + Math.floor(rand() * 4), colour: TOKENS[Math.floor(rand() * TOKENS.length)] })) : LANGUAGES[Math.floor(rand() * LANGUAGES.length)])
    }
    a.talk = b.talk = talk
    a.mate = b.mate = null
    a.dir = Math.sign(b.x - a.x) || 1
    b.dir = -a.dir
    talks.push(talk)
  }

  return {
    rows,
    init(s) {
      const count = Math.max(3, Math.min(cast.length, Math.floor(s.cols / 42)))
      agents = cast.slice(0, count).map((c, i) => ({ ...c, x: (s.cols * (i + 0.5)) / count, dir: i % 2 ? -1 : 1, goal: null, mate: null, talk: null, rest: 0, wait: 0, walked: i * 3 }))
      talks = []
      backdrop?.init(s)
    },
    // one conversation in full swing, and someone walking up
    pose(s) {
      if (agents.length < 2) return
      agents[1].x = agents[0].x + GAP
      startTalk(agents[0], agents[1], s)
      s.t = TURN * 0.7
    },
    update(s, dt) {
      for (const talk of talks) {
        if (s.t - talk.start < talk.turns * TURN) continue
        for (const a of [talk.a, talk.b]) {
          a.talk = null
          a.rest = s.t + 3 + rand() * 2
          a.goal = null
        }
      }
      talks = talks.filter((talk) => talk.a.talk === talk)
      for (const a of agents) {
        if (a.talk || s.t < a.wait) continue
        if (a.goal === null) wander(a, s)
        if (a.mate) {
          if (a.mate.talk) a.mate = null
          else a.goal = Math.max(8, Math.min(s.cols - 8, a.mate.x + (a.x < a.mate.x ? -GAP : GAP)))
        }
        const dx = a.goal - a.x
        if (Math.abs(dx) < 0.6) {
          const mate = a.mate
          a.goal = null
          if (mate && Math.abs(Math.abs(mate.x - a.x) - GAP) < 2 && clear(a.x, a, mate, s) && clear(mate.x, a, mate, s)) startTalk(a, mate, s)
          else if (clear(a.x, a, null, s)) a.wait = s.t + 0.4 + rand() * 1.2 // stop here for a moment
          // otherwise someone is in the way: walk on to somewhere else
          continue
        }
        a.dir = Math.sign(dx)
        const step = a.dir * 20 * dt
        a.x += step
        a.walked += Math.abs(step)
      }
    },
    draw(s) {
      backdrop?.draw(s)
      // further left first: it is a flat frieze, so that is order enough
      for (const a of [...agents].sort((p, q) => p.x - q.x)) {
        const talk = a.talk
        const turn = talk ? Math.floor((s.t - talk.start) / TURN) : -1
        const speaking = talk && (turn % 2 === 0 ? talk.a : talk.b) === a
        const walking = !talk && a.goal !== null && s.t >= a.wait
        const pose = speaking && !tv && Math.floor(s.t / 0.25) % 2 ? 'talk' : walking ? (Math.floor(a.walked / 2.4) % 2 ? 'stride' : 'pass') : 'stand'
        const map = a.poses[pose]
        const left = Math.round(a.x) - 7
        const top = s.rows - map.length + 1 // the outline's last row is the card's edge
        s.sprite(map, a.palette, left, top, a.dir < 0)

        if (tv) {
          // the face on the screen: two eyes that blink, and a mouth that
          // moves while its owner is speaking
          const sx = left + (a.dir < 0 ? 4 : 3) // where the 7 x 5 screen starts
          const sy = top + 3
          const blink = Math.floor(s.t * 3 + a.walked) % 11 === 0
          for (const ex of [1, 5]) s.rect(INK, sx + ex, sy + (blink ? 2 : 1), 1, blink ? 1 : 2)
          if (speaking && Math.floor(s.t / 0.14) % 2) s.rect(INK, sx + 2, sy + 3, 3, 2)
          else s.rect(INK, sx + 2, sy + 4, 3, 1)
        }

        if (!speaking) continue
        const u = (s.t - talk.start) / TURN - turn // how far through this turn
        const said = talk.said[turn]
        if (tv) {
          // tokens, one after another, on two lines
          const inside = bubble(s, a.x, top - 2, 24, 10)
          const shown = Math.ceil(Math.min(1, u * 1.5) * said.length)
          let x = 0
          let line = 0
          said.slice(0, shown).forEach((token) => {
            if (x + token.w > 20) {
              x = 0
              line++
            }
            if (line < 2) s.rect(token.colour, inside.x + x, inside.y + line * 3, token.w, 2)
            x += token.w + 1
          })
        } else {
          // the language being spoken: its flag, and nothing else
          const inside = bubble(s, a.x, top - 2, 13, 10)
          s.sprite(FLAGS[said], FLAG_COLOURS, inside.x, inside.y)
        }
      }
    },
  }
}

// ---------- a neural network ----------
// A picture goes in on the left, the layers light up one after another as
// the signal runs through them, and on the right the network says which of
// three things it saw.
const PICTURE_COLOURS = { b: '#2f6fb5', k: INK, y: '#cfe430', w: '#ffffff', e: '#7a8f12', G: '#b98a3e', a: '#7fb7e6', d: '#3d8f5a', s: '#f4c64a' }
const PICTURES = [
  ['.......', '.bbb..b', 'bbkbbbb', 'bbbbbbb', 'bbbbbbb', '.bbb..b', '.......'], // a fish
  ['..yyy..', '.yywyy.', 'yywyyye', 'ywyyywe', 'yyyywee', '.yyeee.', '..eee..'], // a tennis ball
  ['GGGGGGG', 'GaaaaaG', 'GaasaaG', 'GaaaaaG', 'GdddddG', 'GdddddG', 'GGGGGGG'], // a painting
]
// kept small on purpose: a bigger network is a tangle of lines at this size
const SIZES = [3, 4, 4, 3]
const SPACING = { 3: 12, 4: 9 }
const CYCLE = 4.6
const NODE = ['.kkk.', 'kccck', 'kccck', 'kccck', '.kkk.']
const NODE_COLOURS = [
  { k: INK, c: '#ffffff' },
  { k: INK, c: '#f9d77a' },
  { k: INK, c: '#ef8a2a' },
  { k: INK, c: '#5ccc70' },
]
const EDGE = 'rgb(7 26 48 / 0.14)'
// Not every node is wired to every node of the next layer: only to the ones
// about level with it. Fully connected, it was a tangle. True if node i of
// layer l - 1 is wired to node j of layer l.
const WIRED = (l, i, j) => Math.abs(i / (SIZES[l - 1] - 1) - j / (SIZES[l] - 1)) < 0.4

function network() {
  let layers = [] // [[{ x, y }, ...], ...]
  let wires = null // the connections, drawn once
  let boxX = 0

  // which nodes fire on run number n, and how strongly (0, 1 or 2)
  function run(n) {
    const rand = sequence((n + 1) * 7919)
    // the picture reaches every input; further in, some nodes stay dark
    const fire = SIZES.map((size, l) => Array.from({ length: size }, () => (l === SIZES.length - 1 ? 0 : l > 0 && rand() < 0.3 ? 0 : rand() < 0.5 ? 1 : 2)))
    // every node takes its signal from one of the nodes wired to it, a firing one if there is any
    const links = SIZES.map((size, l) => {
      if (l === 0) return []
      return Array.from({ length: size }, (_, j) => {
        const wired = fire[l - 1].map((_, i) => i).filter((i) => WIRED(l, i, j))
        const on = wired.filter((i) => fire[l - 1][i])
        const from = on.length ? on : wired
        return [from[Math.floor(rand() * from.length)]]
      })
    })
    return { fire, links, answer: n % PICTURES.length }
  }

  return {
    rows: 44,
    init(s) {
      const mid = Math.round(s.rows / 2)
      boxX = 5
      const left = boxX + 28
      const right = s.cols - 26
      layers = SIZES.map((size, l) => Array.from({ length: size }, (_, j) => ({ x: Math.round(left + ((right - left) * l) / (SIZES.length - 1)), y: Math.round(mid + (j - (size - 1) / 2) * SPACING[size]) })))
      wires = s.layer((g) => {
        for (let l = 1; l < layers.length; l++) layers[l - 1].forEach((from, i) => layers[l].forEach((to, j) => WIRED(l, i, j) && s.line(EDGE, from.x, from.y, to.x, to.y, g)))
        // the picture is fed to every input
        for (const to of layers[0]) s.line(EDGE, boxX + 16, mid, to.x, to.y, g)
      })
    },
    pose(s) {
      s.t = 3
    },
    update() {},
    draw(s) {
      const n = Math.floor(s.t / CYCLE)
      const t = s.t - n * CYCLE
      const { fire, links, answer } = run(n)
      const mid = Math.round(s.rows / 2)
      // a layer lights up when the signal reaches it, and everything goes dark before the next picture
      const reached = (l) => t >= 0.6 + l * 0.6 && t < CYCLE - 0.4
      s.blit(wires)

      // the picture, twice its size, in a frame; it is drawn in row by row
      s.rect(INK, boxX, mid - 8, 16, 16)
      s.rect(PAPER, boxX + 1, mid - 7, 14, 14)
      const picture = PICTURES[answer]
      const shown = Math.min(7, Math.floor(t / 0.06))
      picture.slice(0, shown).forEach((row, j) => [...row].forEach((ch, i) => PICTURE_COLOURS[ch] && s.rect(PICTURE_COLOURS[ch], boxX + 1 + i * 2, mid - 7 + j * 2, 2, 2)))

      // the signal on its way from one layer to the next
      for (let l = 1; l < layers.length; l++) {
        const u = (t - (0.6 + (l - 1) * 0.6) - 0.1) / 0.5
        if (u < 0 || !reached(l - 1)) continue
        layers[l].forEach((to, j) => {
          const strong = l === layers.length - 1 ? j === answer : fire[l][j] > 0
          if (!strong) return
          for (const i of links[l][j]) {
            const from = layers[l - 1][i]
            if (!fire[l - 1][i]) continue
            s.line(INK, from.x, from.y, to.x, to.y)
            if (u < 1) s.rect('#d8384a', from.x + (to.x - from.x) * u - 1, from.y + (to.y - from.y) * u - 1, 2, 2)
          }
        })
      }

      // the nodes
      layers.forEach((layer, l) =>
        layer.forEach((node, j) => {
          const last = l === layers.length - 1
          const level = !reached(l) ? 0 : last ? (j === answer ? 3 : 0) : fire[l][j]
          s.sprite(NODE, NODE_COLOURS[level], node.x - 2, node.y - 2)
        }),
      )

      // what it could be, beside the outputs; the answer gets a frame and a tick
      const out = layers[layers.length - 1]
      out.forEach((node, j) => {
        const sure = reached(layers.length - 1) && j === answer
        const x = node.x + 7
        s.ctx.globalAlpha = sure || !reached(layers.length - 1) ? 1 : 0.35
        if (sure) s.rect(INK, x - 1, node.y - 5, 9, 9)
        s.rect(PAPER, x, node.y - 4, 7, 7)
        s.sprite(PICTURES[j], PICTURE_COLOURS, x, node.y - 4)
        s.ctx.globalAlpha = 1
        if (sure) {
          // a tick
          for (const [dx, dy] of [[0, 1], [1, 2], [2, 1], [3, 0], [4, -1]]) s.rect('#26874a', x + 10 + dx, node.y + dy, 1, 2)
        }
      })
    },
  }
}

// ---------- two people writing code ----------
// A small office, in the same little figures as the other scenes: Tunahan
// (the curls) and a colleague at two desks, face to face, each typing. Code
// appears on their screens line by line; when a file is done its bar goes
// green and a tick pops up over its author. A cat sleeps on one screen.
const CURLY_HEAD = [3, 0, ['.H.HH.H.', '.HhHHHh.', 'HHHhHHHH', 'HhHSSSS.', 'HHSSSkS.', '.HSSSSS.', '..SSSS..']]
const TAIL_HEAD = [2, 1, ['..HHHH.', '.HHHHHH', 'HHHSSSS', 'HHSSSkS', 'H.SSSSS', 'H..SSSS', 'H......']]
// sitting, facing right, hands on the keys: high or low
function seated(head, low) {
  return figure(20, [
    [9, 15, ['LLL', 'LLL', 'LLL', 'BBBB']],
    [4, 13, ['LLLLLLLL', 'LLLLLLLL']],
    [4, 7, BODY],
    [8, low ? 10 : 9, ['aaaS']],
    head,
  ])
}
const CODERS = [
  { frames: [seated(CURLY_HEAD, false), seated(CURLY_HEAD, true)], palette: look({ H: '#2d1f1a', h: '#5b4033', S: '#e7ad84', A: '#d8384a', a: '#9c2233', L: '#22314d' }) },
  { frames: [seated(TAIL_HEAD, false), seated(TAIL_HEAD, true)], palette: look({ H: '#a8642a', S: '#f2c79a', A: '#1f9aa8', a: '#157583', L: '#3a4a6b' }) },
]
// an office chair, drawn under the figure (same origin): k frame · c cushion
const CHAIR = ['..............', '..............', '..............', '..............', '..............', '..............', '..............', '..kk..........', '..kk..........', '..kk..........', '..kk..........', '..kk..........', '..kk..........', '..kk..........', '..kk..........', '..kccccccck...', '.....kk.......', '.....kk.......', '...kkkkkk.....']
const CHAIR_COLOURS = { k: INK, c: '#6a4a9a' }
// a cat asleep (its tail in two positions), a mug, a rubber duck, a plant
const CAT = [
  ['.k.k.......', '.kkk.......', 'kkkkkkkkk..', 'kkkkkkkkkk.', '.kkkkkkkkkk'],
  ['.k.k.......', '.kkk......k', 'kkkkkkkkk.k', 'kkkkkkkkkk.', '.kkkkkkkkk.'],
]
const MUG = ['kkkkk.', 'kwwwkk', 'kwwwkk', '.kkk..']
const DUCK = ['..yyy..', '..ykyoo', 'y.yyy..', 'yyyyyy.', '.yyyy..']
const PLANT = ['..g...g..', '.ggg.gg..', '..gg.g.g.', '.g.ggggg.', '..ggggg..', '...ggg...', '..ppppp..', '..ppppp..', '...ppp...']
const PROP_COLOURS = { k: INK, w: '#ffffff', y: '#f4c64a', o: '#ef8a2a', g: '#3d8f5a', p: '#b07a45' }
const WOOD = '#b07a45'
const WOOD_DK = '#6e4a26'
// the colours of code: keyword, name, string, number, comment
const CODE = ['#f29bb4', '#e4eef8', '#f4c64a', '#7fdcfa', '#6f7f99']
const SCREEN = '#0b1d3a'
const GREEN = '#3ecf6b'
const LINES = 3
const LINE_TIME = 0.9
const WRITE = LINES * LINE_TIME
const FILE_TIME = WRITE + 1.6 // then the bar goes green for a moment, and the next file opens

function coderScene() {
  // a file is three short lines; each line is an indent and a few coloured runs
  function file(seed) {
    const rand = sequence(seed)
    return Array.from({ length: LINES }, (_, i) => {
      const indent = i === 0 ? 0 : 2
      const runs = [[0, 2 + Math.floor(rand() * 2)], [1, 3 + Math.floor(rand() * 4)]]
      if (rand() < 0.6) runs.push([rand() < 0.5 ? 2 : 3, 2 + Math.floor(rand() * 3)])
      return { indent, runs }
    })
  }

  return {
    rows: 40,
    init() {},
    pose(s) {
      s.t = WRITE + 0.5
    },
    update() {},
    draw(s) {
      const floor = s.rows
      const cx = Math.round(s.cols / 2)
      const desk = floor - 9
      s.sprite(PLANT, PROP_COLOURS, cx - 78, floor - PLANT.length)
      s.sprite(PLANT, PROP_COLOURS, cx + 69, floor - PLANT.length, true)

      // the two desks are mirror images: `at(x, w)` puts something w wide at x
      // on the left desk, or at the matching place on the right one
      CODERS.forEach((who, side) => {
        const at = (x, w) => (side === 0 ? cx + x : cx - x - w)
        const clock = s.t + side * 1.7
        const n = Math.floor(clock / FILE_TIME)
        const t = clock - n * FILE_TIME
        const typing = t < WRITE

        // desk, keyboard, and something on it
        s.rect(INK, at(-48, 46), desk, 46, 3)
        s.rect(WOOD, at(-47, 44), desk + 1, 44, 1)
        s.rect(INK, at(-6, 3), desk + 3, 3, 6)
        s.rect(WOOD_DK, at(-5, 1), desk + 3, 1, 6)
        s.rect(INK, at(-47, 11), desk - 2, 11, 2)
        s.rect('#8a93a6', at(-46, 9), desk - 2, 9, 1)
        if (side === 0) s.sprite(DUCK, PROP_COLOURS, at(-35, 7), desk - DUCK.length)
        else {
          s.sprite(MUG, PROP_COLOURS, at(-35, 6), desk - MUG.length, true)
          const puff = Math.floor(s.t / 0.4) % 3
          s.rect('rgb(7 26 48 / 0.3)', at(-33, 1) + (puff % 2), desk - 7 - puff, 1, 2)
        }

        // the screen: three lines of code as far as they have been typed, and a bar that goes green
        const mx = at(-26, 22)
        const my = desk - 18
        s.rect(INK, mx + 9, desk - 3, 4, 3)
        s.rect(INK, mx + 6, desk - 1, 10, 1)
        s.rect(INK, mx, my, 22, 15)
        s.rect(SCREEN, mx + 1, my + 1, 20, 13)
        file((n + 3) * 48271 + side * 977).forEach((line, i) => {
          const u = (t - i * LINE_TIME) / LINE_TIME
          if (u <= 0) return
          const total = line.runs.reduce((w, r) => w + r[1] + 1, 0)
          const typed = Math.min(total, Math.floor(u * total))
          let budget = typed
          let x = mx + 3 + line.indent
          const y = my + 2 + i * 3
          for (const [kind, w] of line.runs) {
            const part = Math.min(w, budget)
            if (part <= 0) break
            s.rect(CODE[kind], x, y, part, 2)
            x += w + 1
            budget -= w + 1
          }
          if (u < 1 && Math.floor(s.t / 0.2) % 2) s.rect(PAPER, mx + 3 + line.indent + typed, y, 1, 2)
        })
        s.rect(typing ? '#3a4a6b' : GREEN, mx + 1, my + 11, 20, 3)
        // the cat sleeps on the left screen, its tail twitching now and then
        if (side === 0) s.sprite(CAT[Math.floor(s.t / 0.5) % 5 === 0 ? 1 : 0], PROP_COLOURS, mx + 6, my - 5)

        // the chair, and whoever sits on it; hands go up and down while typing
        const px = at(-58, 14)
        const frame = who.frames[typing && Math.floor(clock / 0.12) % 2 ? 1 : 0]
        s.sprite(CHAIR, CHAIR_COLOURS, px, floor - CHAIR.length, side === 1)
        s.sprite(frame, who.palette, px, floor - frame.length + 1, side === 1)
        // done: a tick pops up over its author
        if (!typing && t < FILE_TIME - 0.3) {
          const inside = bubble(s, px + 7, floor - 23, 11, 9)
          for (const [dx, dy] of [[0, 2], [1, 3], [2, 2], [3, 1], [4, 0]]) s.rect('#26874a', inside.x + 1 + dx, inside.y + dy, 1, 2)
        }
      })
    },
  }
}

export const SKILL_SCENES = {
  tv: { ...chat({ cast: TVS, tv: true }), label: 'figures with televisions for heads walk about and stop to talk to each other; their speech bubbles fill up token by token' },
  network: { ...network(), label: 'a small neural network: a picture goes in on the left, the layers light up in turn, and on the right it picks what the picture shows' },
  coder: { ...coderScene(), label: 'a small office: tunahan and a colleague at two desks, face to face, typing; code appears on their screens, and a tick pops up when a file is done. a cat sleeps on one of the screens' },
  talk: { ...chat({ cast: PEOPLE, tv: false, backdrop: street(), rows: 62 }), label: 'a street of canal houses, with trees, lamp posts, a bench and a parked bike; men and women walk along it and stop to chat; each speech bubble holds the flag of the language being spoken: english, dutch or turkish' },
}
