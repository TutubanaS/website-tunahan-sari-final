<script setup>
import { spriteMask, spriteSize } from '../sprites.js'

// A pixel tile repeated across the full width (streaks on the water, the
// dashes between depths, the sand). Each tone is a masked layer coloured by a
// CSS variable, so one tile can be drawn in any colours:
//   light  _ pixels, in --band-light (default: the light colour)
//   shade  o pixels, in --band-shade (default: half-tone ink)
//   solid  X pixels, in --band-solid (default: ink)
const props = defineProps({
  map: { type: Array, required: true },
})

const { cols, rows } = spriteSize(props.map)
const layer = (chars) => {
  const url = spriteMask(props.map, chars)
  return { maskImage: url, WebkitMaskImage: url }
}
const size = { '--cols': cols, '--rows': rows }
const light = layer('_')
const shade = layer('o')
const solid = layer('X')
</script>

<template>
  <div class="band" :style="size">
    <div class="tone tone--light" :style="light"></div>
    <div class="tone tone--shade" :style="shade"></div>
    <div class="tone tone--solid" :style="solid"></div>
  </div>
</template>

<style scoped>
.band {
  position: absolute;
  left: 0;
  right: 0;
  height: calc(var(--rows) * 1em);
}

.tone {
  position: absolute;
  inset: 0;
  background: var(--band-solid, var(--ink));
  mask-repeat: repeat-x;
  -webkit-mask-repeat: repeat-x;
  mask-size: calc(var(--cols) * 1em) calc(var(--rows) * 1em);
  -webkit-mask-size: calc(var(--cols) * 1em) calc(var(--rows) * 1em);
}

.tone--light {
  background: var(--band-light, var(--light));
}

.tone--shade {
  background: var(--band-shade, var(--ink));
  opacity: var(--band-shade-opacity, 0.4);
}

/* opt-in: start where the band is placed and run to the bottom of the layer,
   repeating the tile downwards, however tall the screen is */
.band.is-filling {
  height: auto;
  bottom: 0;
}

.band.is-filling .tone {
  mask-repeat: repeat;
  -webkit-mask-repeat: repeat;
}

/* opt-in: cover the whole layer, repeating the tile downwards as well */
.band.is-tiled {
  top: 0;
  height: 100%;
}

.band.is-tiled .tone {
  mask-repeat: repeat;
  -webkit-mask-repeat: repeat;
}

/* opt-in: the tile drifts one tile width per --band-period, in steps so it
   always moves by whole pixels: 2 pixels a step for a 48-wide tile, or add
   is-wide for a 96-wide tile (1 pixel a step) */
.band.is-travelling .tone {
  animation: travel var(--band-period) steps(24, end) infinite;
}

.band.is-travelling.is-wide .tone {
  animation-timing-function: steps(96, end);
}

.band.is-travelling.is-reversed .tone {
  animation-direction: reverse;
}

@keyframes travel {
  to {
    mask-position: calc(var(--cols) * 1em) 0;
    -webkit-mask-position: calc(var(--cols) * 1em) 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .band.is-travelling .tone {
    animation: none;
  }
}
</style>
