<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createParticleField } from '../particles.js'

const canvas = ref(null)
let field = null

onMounted(() => {
  field = createParticleField(canvas.value)
})

onBeforeUnmount(() => {
  field?.destroy()
})

// dir: 1 = diving (water rushes up past the camera), -1 = rising
defineExpose({
  rush: (dir) => field?.rush(dir),
})
</script>

<template>
  <canvas ref="canvas" class="particles" aria-hidden="true"></canvas>
</template>

<style scoped>
.particles {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
  pointer-events: none;
}
</style>
