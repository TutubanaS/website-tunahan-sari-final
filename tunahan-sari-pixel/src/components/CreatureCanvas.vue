<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { createCreatures } from '../creatures.js'

// The canvas for a layer's pointer-reactive creatures (see creatures.js).
// It fills the layer and sits behind the text.
const props = defineProps({
  // which creatures to draw: 'school', 'subs', 'deep', 'floor' or 'ships'
  // (described at the top of creatures.js)
  kind: { type: String, required: true },
  // only the layer on screen animates
  active: { type: Boolean, default: false },
})

const canvas = ref(null)
let stage = null

onMounted(() => {
  stage = createCreatures(canvas.value, props.kind)
  stage.setRunning(props.active)
})

watch(
  () => props.active,
  (on) => stage?.setRunning(on),
)

onBeforeUnmount(() => stage?.destroy())
</script>

<template>
  <canvas ref="canvas" class="creatures" aria-hidden="true"></canvas>
</template>

<style scoped>
.creatures {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: var(--ink); /* read by creatures.js as the drawing colour */
  pointer-events: none;
}
</style>
