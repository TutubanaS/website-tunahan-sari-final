<script setup>
import { computed } from 'vue'
import { PORTRAITS } from '../../portraits.js'
import CardText from '../CardText.vue'

// One job, on a postcard of its own (the list is in jobs.js; the experience
// layer puts the cards side by side, see App.vue): a framed pixel portrait,
// beside it the years, the role, the company and the place, and under them
// a sentence or two about the job (which scroll, on a card too short for
// everything: CardText).
const props = defineProps({
  job: { type: Object, required: true },
})

// A portrait is painted once into a canvas of its own size (one canvas pixel
// per portrait pixel) and shown as an image, enlarged with hard edges.
const painted = new Map()
function imageOf(name) {
  if (!painted.has(name)) {
    const p = PORTRAITS[name]
    const c = document.createElement('canvas')
    c.width = p.w
    c.height = p.h
    const g = c.getContext('2d')
    p.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        g.fillStyle = p.palette[row[x]]
        g.fillRect(x, y, 1, 1)
      }
    })
    painted.set(name, { src: c.toDataURL(), w: p.w, h: p.h })
  }
  return painted.get(name)
}
const portrait = computed(() => imageOf(props.job.portrait))
</script>

<template>
  <div class="job">
    <img class="job-portrait" :src="portrait.src" :width="portrait.w" :height="portrait.h" alt="" />
    <div class="job-text">
      <p class="job-years">{{ job.years }}</p>
      <h3 class="job-role">{{ job.role }}</h3>
      <p class="entry-meta job-company">{{ job.company }}</p>
      <p class="entry-meta job-place">{{ job.place }}</p>
    </div>
  </div>
  <CardText><p class="job-summary">{{ job.summary }}</p></CardText>
</template>

<style scoped>
.job {
  flex: 1 0 auto;
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 18px;
}

/* 48 x 52 portrait pixels at 3px each; the hard shadow hangs it on the card */
.job-portrait {
  flex: none;
  width: 144px;
  height: 156px;
  image-rendering: pixelated;
  box-shadow: 4px 4px 0 rgb(3 16 48 / 0.3);
}

.job-years {
  margin: 0 0 8px;
  font-family: var(--font-pixel);
  font-size: 34px;
  line-height: 1;
}

.job-role {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 400;
}

.job-company {
  margin: 0;
}

.job-place {
  margin: 0;
}

.job-summary {
  margin: 0;
  font-size: 15px;
}

@media (max-width: 600px), (max-height: 500px) {
  .job {
    gap: 16px;
  }

  /* 2px each on a phone */
  .job-portrait {
    width: 96px;
    height: 104px;
  }

  .job-years {
    font-size: 28px;
  }

  /* a size down, so the longest job still fits its card without scrolling */
  .job-role {
    font-size: 15px;
  }

  .job-summary {
    font-size: 14px;
  }
}
</style>
