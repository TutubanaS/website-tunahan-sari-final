// Particle swarm engine. Plain JS on purpose: the per-frame loop must never
// touch Vue reactivity, so all state lives in local variables here.
//
// Behaviour: a school of pixels that circles a target like a vortex.
// - target = the pointer while it is over the page, otherwise a slow orbit
//   around the centre of the screen
// - every particle has its own orbit radius, angular speed and spring
//   stiffness, so a fast pointer move stretches the school into a trail
//   (stiff particles arrive first, soft ones lag behind)
// - the middle of the vortex is left empty so text under the cursor stays readable

const INK = '#111111'
const TAU = Math.PI * 2

export function createParticleField(canvas) {
  const ctx = canvas.getContext('2d')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const pointer = { x: 0, y: 0, active: false }
  let W = 0
  let H = 0
  let raf = 0
  let last = 0
  let particles = []
  let spread = 0 // current vortex radius, eases between idle and active size

  const isSmall = () => W <= 600
  const EYE = 26 // empty radius around the target
  const spreadFor = (active) => (active ? 120 : 135) * (isSmall() ? 0.55 : 1)

  function spawn() {
    const u = Math.random()
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      vx: 0,
      vy: 0,
      // 0..1 position between the eye and the outer edge; biased towards the middle
      band: Math.pow(u, 0.75),
      angle: Math.random() * TAU,
      // most swim one way, a few against the current
      dir: Math.random() < 0.88 ? 1 : -1,
      speed: 0.7 + Math.random() * 0.6,
      // spring stiffness: high = snappy leader, low = lazy straggler
      k: 0.006 + Math.pow(Math.random(), 2) * 0.03,
      wobble: Math.random() * TAU,
      size: Math.random() < 0.08 ? 4 : Math.random() < 0.35 ? 3 : 2,
      alpha: 0.35 + Math.random() * 0.55,
    }
  }

  // Idle orbit: an ellipse around the centre, sized per axis so the school
  // swings around the fish and the home text instead of crossing them.
  const orbit = () => ({ rx: W * 0.3, ry: H * 0.3 })

  function idleTarget(now) {
    const { rx, ry } = orbit()
    const a = now / 3200
    return { x: W / 2 + Math.cos(a) * rx, y: H / 2 + Math.sin(a) * ry }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = INK
    for (const p of particles) {
      ctx.globalAlpha = p.alpha
      // snap to a 2px grid so the motion reads as pixels
      ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.size, p.size)
    }
    ctx.globalAlpha = 1
  }

  function drawStill() {
    const { rx, ry } = orbit()
    for (const p of particles) {
      const angle = Math.random() * TAU
      const k = 0.85 + Math.random() * 0.3
      p.x = W / 2 + Math.cos(angle) * rx * k
      p.y = H / 2 + Math.sin(angle) * ry * k
    }
    draw()
  }

  function frame(now) {
    // f = elapsed time in units of one 60fps frame, so speed is the same on 120Hz screens
    const f = Math.min(now - last, 50) / 16.667
    last = now
    const target = pointer.active ? pointer : idleTarget(now)
    spread += (spreadFor(pointer.active) - spread) * Math.min(1, 0.06 * f)
    const damping = Math.pow(0.86, f)

    for (const p of particles) {
      const r = (EYE + p.band * spread) * (1 + 0.14 * Math.sin(now / 900 + p.wobble))
      // inner rings turn faster than outer ones, like a real vortex
      p.angle += p.dir * p.speed * (1.5 * 60 / (r + 30)) * (f / 60)
      const tx = target.x + Math.cos(p.angle) * r
      const ty = target.y + Math.sin(p.angle) * r * 0.8

      p.vx += ((tx - p.x) * p.k + (Math.random() - 0.5) * 0.35) * f
      p.vy += ((ty - p.y) * p.k + (Math.random() - 0.5) * 0.35) * f
      p.vx *= damping
      p.vy *= damping
      p.x += p.vx * f
      p.y += p.vy * f
    }
    draw()
    raf = requestAnimationFrame(frame)
  }

  function stop() {
    cancelAnimationFrame(raf)
    raf = 0
  }

  function start() {
    stop()
    if (reduce.matches) {
      drawStill()
      return
    }
    if (document.hidden) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    W = window.innerWidth
    H = window.innerHeight
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const count = isSmall() ? 160 : 360
    if (particles.length !== count) particles = Array.from({ length: count }, spawn)
    if (!spread) spread = spreadFor(false)
    if (reduce.matches) drawStill()
  }

  const onMove = (e) => {
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.active = true
  }
  const onRelease = (e) => {
    if (e.pointerType !== 'mouse') pointer.active = false
  }
  const onLeave = () => {
    pointer.active = false
  }
  const onVisibility = () => (document.hidden ? stop() : start())

  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerdown', onMove)
  window.addEventListener('pointerup', onRelease)
  window.addEventListener('pointercancel', onRelease)
  window.addEventListener('blur', onLeave)
  document.documentElement.addEventListener('mouseleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
  reduce.addEventListener('change', start)

  resize()
  start()

  return {
    // The camera moves between sea layers: throw the school the other way so
    // it streams past, then let the springs pull it back together.
    rush(dir) {
      if (reduce.matches) return
      for (const p of particles) p.vy -= dir * (22 + Math.random() * 34)
    },
    destroy() {
      stop()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      window.removeEventListener('pointerup', onRelease)
      window.removeEventListener('pointercancel', onRelease)
      window.removeEventListener('blur', onLeave)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      reduce.removeEventListener('change', start)
    },
  }
}
