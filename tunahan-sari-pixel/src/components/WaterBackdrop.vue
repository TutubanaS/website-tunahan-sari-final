<script setup>
import PixelBand from './PixelBand.vue'
import { DEEP_PATCH_TILE, DITHER_TILE, SNOW_TILE } from '../sprites.js'

// The water behind an underwater layer, so it is not one flat block:
//   - the layer gets darker in two more steps on the way down (the colours
//     come from App.vue, which paints the blocks; this draws the dashes
//     where they meet)
//   - broad patches of slightly lighter and darker water, drifting
//   - specks hanging in the water, carried by the current
// Everything is faint on purpose: text is read on top of it.
defineProps({
  // the two darker steps of this layer's water, top to bottom
  steps: { type: Array, required: true },
})
</script>

<template>
  <div class="backdrop" aria-hidden="true">
    <PixelBand :map="DITHER_TILE" class="step step--1" :style="{ '--band-light': steps[0] }" />
    <PixelBand :map="DITHER_TILE" class="step step--2" :style="{ '--band-light': steps[1] }" />
    <PixelBand :map="DEEP_PATCH_TILE" class="patches is-tiled is-travelling is-wide" />
    <PixelBand :map="SNOW_TILE" class="snow is-tiled is-travelling is-wide" />
  </div>
</template>

<style scoped>
.backdrop {
  position: absolute;
  inset: 0;
  font-size: var(--px);
  pointer-events: none;
}

/* Where the layer steps to a darker blue (at 40% and 70% of its height, the
   same numbers as WATER in App.vue). The tile is flipped so its dashes thin
   out upwards, and it ends exactly on the step. */
.step {
  transform: scaleY(-1);
}

.step--1 {
  top: calc(40% - 14em);
}

.step--2 {
  top: calc(70% - 14em);
}

.patches {
  --band-period: 520s;
  --band-light: rgb(255 255 255 / 0.045);
  --band-shade: rgb(2 20 70);
  --band-shade-opacity: 0.075;
}

.snow {
  --band-period: 210s;
  --band-light: color-mix(in srgb, var(--ink) 16%, transparent);
}
</style>
