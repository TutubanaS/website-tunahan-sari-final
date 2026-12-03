<script setup>
import { FISH } from '../fish.js'
import { spritePath } from '../sprites.js'

defineProps({
  // true while the fish is travelling between layers
  swimming: { type: Boolean, default: false },
})

const d = spritePath(FISH)
</script>

<template>
  <svg
    :class="['fish', { 'is-swimming': swimming }]"
    viewBox="0 0 16 8"
    role="img"
    aria-label="pixel fish logo"
  >
    <path :d="d" />
  </svg>
</template>

<style scoped>
.fish {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: var(--ink);
  shape-rendering: crispEdges;
  animation: bob 1.6s steps(1, end) infinite;
}

/* Two-frame body flick while swimming. The fish is tilted during a dive, and
   a hairline stroke hides the seams that would otherwise show between pixels. */
.fish.is-swimming {
  shape-rendering: geometricPrecision;
  stroke: var(--ink);
  stroke-width: 0.06;
  animation: swim 0.22s steps(1, end) infinite;
}

@keyframes bob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-2px);
  }
}

@keyframes swim {
  0%,
  100% {
    transform: skewY(7deg);
  }
  50% {
    transform: skewY(-7deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fish,
  .fish.is-swimming {
    animation: none;
  }
}
</style>
