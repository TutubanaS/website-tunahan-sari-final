import ProjectCard from './components/sections/ProjectCard.vue'
import JobCard from './components/sections/JobCard.vue'
import ExperienceNote from './components/sections/ExperienceNote.vue'
import SkillCard from './components/sections/SkillCard.vue'
import ContactSection from './components/sections/ContactSection.vue'
import RealmNote from './components/sections/RealmNote.vue'
import { PROJECTS } from './projects.js'
import { JOBS } from './jobs.js'
import { SKILLS } from './skills.js'

// Single source of truth for the layers: menu, order and content.
// The page is a sea seen from the side: the home screen is sky with the sea
// starting under the text, and each section is one layer deeper, in this order.
//   scene  that layer's scenery in LayerScene.vue
//   water  colour of the water at that depth: bright blue at the top, darker
//          with every layer, navy on the sea floor
//   ink    colour of text and pixel art on that water (dark on the two
//          bright layers at the top, white from the experience layer down)
//   cards  the layer's postcards, side by side: { key, component, props }.
//          Projects has one per project (projects.js), experience one per
//          job (jobs.js) and skills one per group (skills.js); those rows
//          scroll sideways. Contact has one.
//   note   optional: a small postcard under the row, which stays where it is
//          while the row slides
// The sky and accent colours are in style.css.
const DARK = '#071a30'
const WHITE = '#ffffff'

export const SURFACE = { key: null, label: 'surface', water: '#1fb6ec', ink: DARK }

// Space: the one layer above the home screen (the camera goes up to it
// instead of down). A secret layer: it is not in the menu, you get there by
// going up from the home screen (arrow key, wheel or swipe).
export const SPACE = { key: 'space', label: 'space', sky: '#0b0b24', ink: WHITE, cards: [{ key: 'space', component: RealmNote, props: { realm: 'space' } }] }

export const SECTIONS = [
  { key: 'projects', label: 'initiatives', scene: 'fish', water: '#2aa5e6', ink: DARK, cards: PROJECTS.map((project) => ({ key: project.title, component: ProjectCard, props: { project } })) },
  { key: 'experience', label: 'experience', scene: 'submarine', water: '#1c6fc0', ink: WHITE, cards: JOBS.map((job) => ({ key: job.company, component: JobCard, props: { job } })), note: ExperienceNote },
  { key: 'skills', label: 'skills', scene: 'deep', water: '#0c4a94', ink: WHITE, cards: SKILLS.map((group) => ({ key: group.title, component: SkillCard, props: { group } })) },
  { key: 'contact', label: 'contact', scene: 'seabed', water: '#06183a', ink: WHITE, cards: [{ key: 'contact', component: ContactSection }] },
  // hell: under the sea floor. A secret layer too (`secret`: not in the menu):
  // you get there by going on down from contact.
  { key: 'hell', label: 'hell', secret: true, scene: 'hell', water: '#4a0f0f', ink: WHITE, cards: [{ key: 'hell', component: RealmNote, props: { realm: 'hell' } }] },
]

// ---------- the sky over the home screen ----------
// The home screen comes in three versions. The visitor gets the one that
// fits their local time, and can step through them (the label under the
// name, or a click on the sun or moon). The sky's own colours are CSS
// (`.sky--day`, `.sky--night` in style.css; sunset is the default there).
export const SKIES = ['day', 'sunset', 'night']

export function skyForHour(hour) {
  if (hour >= 8 && hour < 17) return 'day'
  if ((hour >= 17 && hour < 21) || (hour >= 5 && hour < 8)) return 'sunset' // dusk, and dawn
  return 'night'
}

// At night the whole sea is darker, all the way down, and every layer is
// read in white. Keyed like the layers ('surface' for the home screen).
const NIGHT_WATER = {
  surface: '#0f3a6e',
  projects: '#12508f',
  experience: '#0d3d78',
  skills: '#082a5c',
  contact: '#04112b',
  hell: '#2e0808',
}

// a layer with the colours it has under the given sky
export function underSky(layer, sky) {
  if (sky !== 'night') return layer
  return { ...layer, water: NIGHT_WATER[layer.key ?? 'surface'], ink: WHITE }
}
