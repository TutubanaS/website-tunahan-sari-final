// The small machine every skill scene runs on (see skillScenes.js): a
// transparent canvas as wide as its postcard, drawn in "scene pixels" (3
// screen pixels each, 2 on a narrow card), with a clock that only runs while
// the scene can be seen. Plain JS, outside Vue reactivity, like the sea
// creatures.
//
// A scene is { rows, init(s), update(s, dt), draw(s), pose(s) }:
//   rows    its height in scene pixels (or `fill: true`: the canvas is sized
//           in css and the scene takes all of it, at 4 screen pixels each)
//   init    called on every layout (the width can change): place things
//   update  advance by dt seconds
//   draw    paint a frame
//   pose    with reduced motion there is no animation: set up one still
//           moment (called after init, before the one draw)
// and `s` is what it draws with: s.cols, s.rows, s.px, s.t (seconds the scene
// has been running), s.rect, s.sprite, s.layer, s.blit, s.line, s.ctx, and
// s.pointer ({ x, y, active }: where the pointer is, in scene pixels; a finger
// counts only while it is on the screen).

export function createScene(canvas, scene) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const baked = new Map() // pixel map -> palette -> { n, f } canvases
  const s = { ctx: null, px: 3, cols: 0, rows: scene.rows, t: 0, still }
  let raf = 0
  let last = 0
  let ready = false

  // a filled rectangle, in scene pixels
  s.rect = (colour, x, y, w, h) => {
    s.ctx.fillStyle = colour
    s.ctx.fillRect(Math.round(x) * s.px, Math.round(y) * s.px, Math.round(w) * s.px, Math.round(h) * s.px)
  }

  // A pixel map (an array of strings; '.' is transparent) drawn in a palette,
  // optionally mirrored. Each combination is painted once into a canvas of
  // its own and blitted from then on.
  s.sprite = (map, palette, x, y, flip = false) => {
    let byPalette = baked.get(map)
    if (!byPalette) baked.set(map, (byPalette = new Map()))
    let pair = byPalette.get(palette)
    if (!pair) byPalette.set(palette, (pair = {}))
    const key = flip ? 'f' : 'n'
    if (!pair[key]) {
      const c = document.createElement('canvas')
      c.width = Math.max(...map.map((row) => row.length))
      c.height = map.length
      const g = c.getContext('2d')
      map.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          const colour = palette[row[rx]]
          if (!colour) continue
          g.fillStyle = colour
          g.fillRect(flip ? c.width - 1 - rx : rx, ry, 1, 1)
        }
      })
      pair[key] = c
    }
    s.blit(pair[key], x, y)
  }

  // an off-screen picture the size of the scene (one canvas pixel per scene
  // pixel), for things that never change: paint(g) draws into it once
  s.layer = (paint) => {
    const c = document.createElement('canvas')
    c.width = s.cols
    c.height = s.rows
    paint(c.getContext('2d'))
    return c
  }
  s.blit = (img, x = 0, y = 0) => s.ctx.drawImage(img, Math.round(x) * s.px, Math.round(y) * s.px, img.width * s.px, img.height * s.px)

  // a one-pixel line between two points, stepped like pixel art; `g` is a
  // layer's context, or leave it out to draw on the scene itself
  s.line = (colour, x0, y0, x1, y1, g) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps)
      const y = Math.round(y0 + ((y1 - y0) * i) / steps)
      if (g) {
        g.fillStyle = colour
        g.fillRect(x, y, 1, 1)
      } else s.rect(colour, x, y, 1, 1)
    }
  }

  function layout() {
    const width = canvas.clientWidth
    if (!width) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let rows = scene.rows
    if (scene.fill) {
      // the scene takes whatever room the canvas has (its size is set in css)
      s.px = width <= 900 ? 3 : 4
      rows = Math.ceil(canvas.clientHeight / s.px)
      canvas.height = Math.round(canvas.clientHeight * dpr)
    } else {
      s.px = width < 420 ? 2 : 3
      canvas.height = Math.round(rows * s.px * dpr)
      canvas.style.height = `${rows * s.px}px`
    }
    canvas.width = Math.round(width * dpr)
    s.ctx = canvas.getContext('2d')
    s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    s.ctx.imageSmoothingEnabled = false
    const cols = Math.ceil(width / s.px)
    if (cols !== s.cols || rows !== s.rows || !ready) {
      ready = true
      s.cols = cols
      s.rows = rows
      scene.init(s)
      if (still) scene.pose?.(s)
    }
    paint()
  }

  function paint() {
    if (!s.ctx || !s.cols) return
    s.ctx.clearRect(0, 0, canvas.clientWidth, Math.max(canvas.clientHeight, s.rows * s.px))
    scene.draw(s)
  }

  // only while it can be seen: its layer on screen, its card not scrolled away
  function showing() {
    if (document.hidden || canvas.closest('.layer')?.hasAttribute('inert')) return false
    const box = canvas.getBoundingClientRect()
    return box.right > 0 && box.left < window.innerWidth
  }

  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.max(0, Math.min(now - last, 50)) / 1000
    last = now
    if (!s.ctx || !s.cols || !showing()) return // paused: the clock stands still
    s.t += dt
    scene.update(s, dt)
    paint()
  }

  // where the pointer is, in scene pixels (active only while it is over the canvas)
  s.pointer = { x: 0, y: 0, active: false }
  const onMove = (e) => {
    const box = canvas.getBoundingClientRect()
    s.pointer.x = (e.clientX - box.left) / s.px
    s.pointer.y = (e.clientY - box.top) / s.px
    s.pointer.active = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
  }
  const onLeave = () => (s.pointer.active = false)
  // a finger is gone when it lifts (a mouse stays where it is); without
  // this, a scene would go on reacting to the last place tapped
  const onRelease = (e) => {
    if (e.pointerType !== 'mouse') s.pointer.active = false
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onMove, { passive: true })
  window.addEventListener('pointerup', onRelease, { passive: true })
  window.addEventListener('pointercancel', onRelease, { passive: true })
  window.addEventListener('blur', onLeave)
  document.documentElement.addEventListener('mouseleave', onLeave)

  const observer = new ResizeObserver(layout)
  observer.observe(canvas)
  layout()
  if (!still) {
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  return () => {
    cancelAnimationFrame(raf)
    observer.disconnect()
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerdown', onMove)
    window.removeEventListener('pointerup', onRelease)
    window.removeEventListener('pointercancel', onRelease)
    window.removeEventListener('blur', onLeave)
    document.documentElement.removeEventListener('mouseleave', onLeave)
  }
}
