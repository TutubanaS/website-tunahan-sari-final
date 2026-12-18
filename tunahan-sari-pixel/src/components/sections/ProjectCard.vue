<script setup>
import CardText from '../CardText.vue'

// One project, on a postcard of its own (the list is in projects.js; the
// projects layer puts the cards side by side, see App.vue). Its name and its
// scene stay where they are; on a card too short for everything, the text
// between them scrolls (CardText).
defineProps({
  project: { type: Object, required: true },
})
</script>

<template>
  <div class="entry project">
    <h3 class="project-title">{{ project.title }}</h3>
    <p class="entry-meta">{{ project.meta }}</p>
    <CardText>
      <p v-for="text in project.paragraphs" :key="text">{{ text }}</p>
      <div v-if="project.links.length" class="link-row">
        <a v-for="link in project.links" :key="link.href" :href="link.href" target="_blank" rel="noopener noreferrer">{{ link.label }}</a>
      </div>
    </CardText>
    <component :is="project.scene" v-if="project.scene" class="project-scene" />
  </div>
</template>

<style scoped>
/* a column that fills the card, so the scene can stand on its bottom edge */
.project {
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
}

/* a card too short for everything: the column fits the card, and its text
   scrolls inside it (see CardText) */
.project:has(> .card-text.is-pinned) {
  flex-shrink: 1;
  min-height: 0;
}

/* the project's name is the title of its postcard */
.project-title {
  margin: 0 0 10px;
  font-family: var(--font-pixel);
  font-size: 34px;
  font-weight: 400;
  line-height: 1;
}

/* The scene runs the full width of the postcard, edge to edge, and down to
   its bottom edge, so its figures stand on the card itself. In a card that
   is taller than its text, it stays at the bottom.
   (--card-pad-x / --card-pad-bottom are the postcard's padding, App.vue.)
   Two classes, so this width beats the scene component's own `width: 100%`. */
.project .project-scene {
  flex: none;
  width: calc(100% + var(--card-pad-x) * 2);
  margin: auto calc(var(--card-pad-x) * -1) calc(var(--card-pad-bottom) * -1);
}

@media (max-width: 600px), (max-height: 500px) {
  .project-title {
    font-size: 30px;
  }
}
</style>
