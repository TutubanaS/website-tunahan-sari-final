<script setup>
import CardText from '../CardText.vue'
import SkillScene from '../SkillScene.vue'

// One group of skills, on a postcard of its own (the list is in skills.js;
// the skills layer puts the cards side by side, see App.vue), with its
// little scene standing on the bottom edge of the card. On a card too short
// for everything, the lines between the title and the scene scroll (CardText).
defineProps({
  group: { type: Object, required: true },
})
</script>

<template>
  <div class="skills">
    <h3 class="skills-title">{{ group.title }}</h3>
    <CardText>
      <div v-for="line in group.lines" :key="line.label ?? line.text ?? line.items[0]" class="skill">
        <h4 v-if="line.label" class="skill-label">{{ line.label }}</h4>
        <ul v-if="line.items" class="skill-items">
          <li v-for="item in line.items" :key="item">{{ item }}</li>
        </ul>
        <p v-else class="skill-text">{{ line.text }}</p>
      </div>
    </CardText>
    <SkillScene v-if="group.scene" :kind="group.scene" class="skills-scene" />
  </div>
</template>

<style scoped>
/* a column that fills the card, so the scene can stand on its bottom edge */
.skills {
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
}

/* a card too short for everything: the column fits the card, and its lines
   scroll inside it (see CardText) */
.skills:has(> .card-text.is-pinned) {
  flex-shrink: 1;
  min-height: 0;
}

/* The scene runs the full width of the postcard and down to its bottom edge
   (--card-pad-x / --card-pad-bottom are the postcard's padding, App.vue).
   Two classes, so this width beats the scene's own `width: 100%`. */
.skills .skills-scene {
  flex: none;
  width: calc(100% + var(--card-pad-x) * 2);
  margin: auto calc(var(--card-pad-x) * -1) calc(var(--card-pad-bottom) * -1);
}

.skills-title {
  margin: 0 0 16px;
  font-family: var(--font-pixel);
  font-size: 34px;
  font-weight: 400;
  line-height: 1;
}

.skill {
  margin-bottom: 14px;
}

.skill:last-of-type {
  margin-bottom: 16px;
}

.skill-label {
  margin: 0 0 2px;
  font-family: var(--font-pixel);
  font-size: 20px;
  font-weight: 400;
  line-height: 1.1;
  color: var(--ink-muted);
}

.skill-text {
  margin: 0;
}

/* bullet points: a small square of ink before each */
.skill-items {
  list-style: none;
  margin: 0;
  padding: 0;
}

.skill-items li {
  position: relative;
  padding-left: 16px;
}

.skill-items li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.62em;
  width: 6px;
  height: 6px;
  background: var(--ink);
}

@media (max-width: 600px), (max-height: 500px) {
  .skills-title {
    margin-bottom: 12px;
    font-size: 30px;
  }

  .skill {
    margin-bottom: 10px;
  }

  .skill:last-of-type {
    margin-bottom: 12px;
  }
}
</style>
