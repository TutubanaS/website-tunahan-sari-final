<script setup>
// The postcard of a secret layer (space, hell). Tunahan's own words, for now.
defineProps({
  // 'space' or 'hell'
  realm: { type: String, required: true },
})
</script>

<template>
  <p class="realm-note">i wanted to add a {{ realm }}, ill figure out what to explain here someday</p>
</template>

<style scoped>
.realm-note {
  margin: 0;
}
</style>
