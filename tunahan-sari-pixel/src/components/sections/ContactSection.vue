<script setup>
import PixelSprite from '../PixelSprite.vue'

// The three ways to reach Tunahan, each with its logo as pixel art (13 wide,
// drawn in the card's ink; the gaps show the paper).
const LINKS = [
  {
    label: 'email',
    href: 'mailto:tunahansari11@gmail.com',
    // an envelope
    icon: [
      'XXXXXXXXXXXXX',
      'XX.........XX',
      'X.X.......X.X',
      'X..X.....X..X',
      'X...X...X...X',
      'X....X.X....X',
      'X.....X.....X',
      'X...........X',
      'X...........X',
      'XXXXXXXXXXXXX',
    ],
  },
  {
    label: 'linkedin',
    href: 'https://www.linkedin.com/in/tunahan-sari',
    // the "in" tile
    icon: [
      '.XXXXXXXXXXX.',
      'XXXXXXXXXXXXX',
      'XX..XXXXXXXXX',
      'XX..XXXXXXXXX',
      'XXXXXXXXXXXXX',
      'XX..X..X..XXX',
      'XX..X......XX',
      'XX..X..XX..XX',
      'XX..X..XX..XX',
      'XX..X..XX..XX',
      'XX..X..XX..XX',
      'XXXXXXXXXXXXX',
      '.XXXXXXXXXXX.',
    ],
  },
  {
    label: 'github',
    href: 'https://github.com/TutubanaS',
    // the cat in its circle
    icon: [
      '....XXXXX....',
      '..XXXXXXXXX..',
      '.XXXXXXXXXXX.',
      '.XX.XXXXX.XX.',
      'XXX..XXX..XXX',
      'XXX.......XXX',
      'XX.........XX',
      'XX.........XX',
      'XXX.......XXX',
      'XXXX.....XXXX',
      '.XX.X...XXXX.',
      '..XXX...XXX..',
      '....X...X....',
    ],
  },
]
</script>

<template>
  <div class="entry">
    <h3 class="entry-title">contacts?</h3>
    <ul class="contacts">
      <li v-for="link in LINKS" :key="link.label">
        <a class="contact" :href="link.href" :target="link.href.startsWith('http') ? '_blank' : null" rel="noopener noreferrer">
          <span class="contact-icon"><PixelSprite :map="link.icon" /></span>
          <span class="contact-label">{{ link.label }}</span>
        </a>
      </li>
    </ul>
    <p>need my cv? text me on linkedin for the fastest reply.</p>
  </div>
</template>

<style scoped>
.contacts {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
  margin: 4px 0 16px;
  padding: 0;
}

/* a link is its logo in a square, with its name underneath */
.contact {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-decoration: none;
}

.contact:hover,
.contact:active {
  background: none;
  color: var(--ink);
}

.contact-icon {
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  border: 2px solid var(--ink);
  font-size: 3px; /* one logo pixel */
}

.contact-label {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* the square turns to ink and the logo to paper (under a finger only while
   it is down: on a touch screen "hover" would stay on the last one tapped) */
.contact:active .contact-icon,
.contact:focus-visible .contact-icon {
  background: var(--ink);
}

.contact:active :deep(.sprite),
.contact:focus-visible :deep(.sprite) {
  fill: var(--paper);
}

@media (hover: hover) {
  .contact:hover .contact-icon {
    background: var(--ink);
  }

  .contact:hover :deep(.sprite) {
    fill: var(--paper);
  }
}
</style>
