<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createScene } from '../sceneKit.js'
import { REALM_SCENES } from '../realmScenes.js'

// The canvas behind the space layer and the hell layer: it fills its layer
// (the scenes are in realmScenes.js, the loop in sceneKit.js).
const props = defineProps({
  // 'space' or 'hell'
  kind: { type: String, required: true },
})

const canvas = ref(null)
let stop = null

onMounted(() => (stop = createScene(canvas.value, REALM_SCENES[props.kind])))
onBeforeUnmount(() => stop?.())
</script>

<template>
  <canvas ref="canvas" class="realm" aria-hidden="true"></canvas>
</template>

<style scoped>
.realm {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
