<script setup>
import { spritePath, spriteSize } from '../sprites.js'

// Draws a pixel map as crisp SVG. One sprite pixel = 1em, so the size is set
// by the font-size of the surrounding scene. X pixels are ink, o pixels are
// half-tone ink, _ pixels are the light colour and s pixels its soft shadow.
const props = defineProps({
  map: { type: Array, required: true },
})

const { cols, rows } = spriteSize(props.map)
const solid = spritePath(props.map, 'X')
const half = spritePath(props.map, 'o')
const light = spritePath(props.map, '_')
const soft = spritePath(props.map, 's')
</script>

<template>
  <svg
    class="sprite"
    :viewBox="`0 0 ${cols} ${rows}`"
    :style="{ width: `${cols}em`, height: `${rows}em` }"
    shape-rendering="crispEdges"
    aria-hidden="true"
  >
    <path v-if="light" :d="light" class="light" />
    <path v-if="soft" :d="soft" class="soft" />
    <path v-if="half" :d="half" class="half" />
    <path v-if="solid" :d="solid" />
  </svg>
</template>

<style scoped>
.sprite {
  display: block;
  fill: var(--ink);
}

.half {
  opacity: 0.4;
}

.light {
  fill: var(--light);
}

.soft {
  fill: var(--light-shade);
}
</style>
