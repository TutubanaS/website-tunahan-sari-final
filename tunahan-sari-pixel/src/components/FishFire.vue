<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

// In hell the logo fish is inside a ball of fire: a flickering round blaze
// whose flames rise straight up from it. A small canvas behind the fish, drawn in 4px blocks: three flat
// colours, one inside the other, no blur. Mounted when the fish has arrived
// in hell, and it starts small: the fire catches and grows.
const CELL = 4
const FIRE = ['#b3202a', '#ef8a2a', '#f9d77a']
const canvas = ref(null)
let raf = 0
let lit = 0 // when it caught fire
const CATCH = 700 // ms from the first flame to the full blaze

function draw(now) {
  const el = canvas.value
  if (!el) return
  const w = el.clientWidth
  const h = el.clientHeight
  if (el.width !== w || el.height !== h) {
    el.width = w
    el.height = h
  }
  const g = el.getContext('2d')
  g.clearRect(0, 0, w, h)
  const t = now / 1000
  // it catches: the blaze grows from nothing, overshoots a little, and settles
  const u = Math.min(1, (now - lit) / CATCH)
  const grow = u < 1 ? 1.15 * u * u * (3 - 2 * u) - 0.15 * u ** 6 : 1
  const cols = Math.ceil(w / CELL)
  const rows = Math.ceil(h / CELL)
  const cx = cols * 0.5
  const cy = rows * 0.7 // the fish sits low in the canvas: the flames need the room above it
  const rx = cols * 0.4
  const ry = rows * 0.22
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dx = (x - cx) / rx
      let dy = (y - cy) / ry
      // above the fish the ball is drawn up into flames, which narrow as they rise
      if (dy < 0) dy *= 0.38
      const rise = dy < 0 ? 1 - dy * 1.1 : 1
      const d = Math.hypot(dx * rise, dy) / Math.max(0.05, grow)
      // the edge licks in and out, in tongues that run up the ball
      const angle = Math.atan2(dy, dx)
      const lick = 0.12 * Math.sin(angle * 7 + t * 9) + 0.12 * Math.sin(x * 0.8 + y * 0.5 + t * 14) + 0.1 * Math.sin(x * 1.7 - y * 0.35 + t * 19)
      const level = d < 0.5 + lick * 0.5 ? 2 : d < 0.74 + lick * 0.8 ? 1 : d < 0.98 + lick ? 0 : -1
      if (level < 0) continue
      g.fillStyle = FIRE[level]
      g.fillRect(x * CELL, y * CELL, CELL, CELL)
    }
  }
}

function frame(now) {
  raf = requestAnimationFrame(frame)
  draw(now)
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lit = -CATCH
    draw(0)
  } else {
    lit = performance.now()
    raf = requestAnimationFrame(frame)
  }
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <canvas ref="canvas" class="fish-fire" aria-hidden="true"></canvas>
</template>

<style scoped>
/* behind the fish, and a good deal bigger than it */
.fish-fire {
  position: absolute;
  z-index: -1;
  left: -35%;
  top: -250%;
  width: 170%;
  height: 400%;
}
</style>
