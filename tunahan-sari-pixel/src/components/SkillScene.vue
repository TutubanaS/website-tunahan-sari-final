<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createScene } from '../sceneKit.js'
import { SKILL_SCENES } from '../skillScenes.js'

// The canvas for the little scene on a skills card (the scenes themselves
// are in skillScenes.js, the loop in sceneKit.js).
const props = defineProps({
  // which scene: 'tv', 'network', 'coder' or 'talk'
  kind: { type: String, required: true },
})

const canvas = ref(null)
let stop = null

onMounted(() => (stop = createScene(canvas.value, SKILL_SCENES[props.kind])))
onBeforeUnmount(() => stop?.())
</script>

<template>
  <canvas ref="canvas" class="skill-scene" role="img" :aria-label="SKILL_SCENES[kind].label"></canvas>
</template>

<style scoped>
.skill-scene {
  display: block;
  width: 100%;
}
</style>
