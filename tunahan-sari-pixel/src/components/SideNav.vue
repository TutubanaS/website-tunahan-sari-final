<script setup>
import { SECTIONS, SURFACE } from '../sections.js'

// The name (top left) and the menu: a vertical list down the right edge on
// wide screens, in depth order from the surface down; a row along the bottom
// on phones.
defineProps({
  // key of the layer we are on, or null at the surface
  active: { type: String, default: null },
  // the sky over the home screen: 'day', 'sunset' or 'night'
  sky: { type: String, required: true },
})
const emit = defineEmits(['select', 'cycle-sky'])

// (space and hell are secret layers: they are not listed here)
const STOPS = [SURFACE, ...SECTIONS.filter((s) => !s.secret)]
</script>

<template>
  <nav class="nav" aria-label="sections">
    <div class="id">
      <h1 class="name">
        <button type="button" class="name-button" @click="emit('select', null)">tunahan sarı</button>
      </h1>
      <!-- on the home screen: which sky is showing; a click moves on to the next -->
      <button v-if="active === null" type="button" class="sky-button" :aria-label="`sky: ${sky}. change the time of day`" @click="emit('cycle-sky')">
        {{ sky }}
      </button>
    </div>
    <ul class="stops">
      <li v-for="s in STOPS" :key="s.label" :class="{ 'stop--surface': s.key === null }">
        <button
          type="button"
          :class="['stop', { 'is-active': active === s.key }]"
          :aria-current="active === s.key ? 'true' : undefined"
          @click="emit('select', s.key)"
        >
          {{ s.label }}
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.nav {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}

.id,
.stops {
  position: absolute;
  pointer-events: auto;
}

.id {
  top: 22px;
  left: 28px;
}

.name {
  margin: 0;
  font-weight: 400;
  line-height: 1;
}

.name-button {
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--font-pixel);
  font-size: 30px;
  line-height: 1;
}

.sky-button {
  display: block;
  margin-top: 6px;
  padding: 2px 0;
  border: 0;
  background: none;
  font-family: var(--font-mono);
  font-size: 14px;
  color: var(--ink-muted);
  text-underline-offset: 4px;
}

.sky-button:hover,
.sky-button:focus-visible {
  color: var(--ink);
  text-decoration: underline;
}

.stops {
  top: 16px;
  right: 22px;
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 6px;
}

.stop {
  display: block;
  width: 100%;
  padding: 6px;
  border: 0;
  background: none;
  font-family: var(--font-mono);
  font-size: 15px;
  text-align: right;
  text-underline-offset: 4px;
}

.stop:hover,
.stop:focus-visible,
.stop.is-active {
  text-decoration: underline;
}

@media (max-width: 600px) {
  .id {
    top: 16px;
    left: 16px;
  }

  .name-button {
    font-size: 26px;
  }

  /* no room for a side list: one row along the bottom.
     The name takes you back to the surface. */
  .stops {
    top: auto;
    left: 10px;
    right: 10px;
    bottom: 14px;
    display: flex;
    justify-content: space-between;
    gap: 0;
  }

  .stop--surface {
    display: none;
  }

  .stop {
    width: auto;
  }
}
</style>
