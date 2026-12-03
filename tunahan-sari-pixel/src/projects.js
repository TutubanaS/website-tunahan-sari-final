import MuseumScene from './components/MuseumScene.vue'
import TennisScene from './components/TennisScene.vue'

// The projects, in the order of their postcards (left to right). Each one
// gets a postcard of its own in the projects layer; to add a project, add an
// entry here.
//   scene  optional: a component drawn under the text to show what the
//          project is. It stands on the bottom edge of the postcard.
export const PROJECTS = [
  {
    title: 'artvista app',
    meta: 'co-founder, tech lead',
    paragraphs: [
      'visiting a museum, exhibition, or gallery? artvista recognizes the artwork in front of you provides you a guide like experience thanks to its ai. currently the app is available on both ios and android.',
      'i’m in charge of the back-end, ai systems, and product designs, together with vlad. within artvista, we train and deploy computer vision models and transformers to recognize art pieces. build rag pipelines, and manage the app’s infrastructure.',
      // this sentence is Claude's wording of what Tunahan asked to add; adjust freely
      'artvista has since grown into a full-time operating bv, and is run under vistatech.',
    ],
    links: [
      { label: 'website', href: 'https://artvista.app' },
      { label: 'android', href: 'https://play.google.com/store/apps/details?id=com.artvista&hl=en' },
      { label: 'ios', href: 'https://apps.apple.com/nl/app/artvista-art-companion/id6503986684?l=en-GB' },
    ],
    scene: MuseumScene,
  },
  {
    // DRAFT COPY: written by Claude from the TennisJack README and CLAUDE.md,
    // not by Tunahan. Replace with your own words (and add a link once the
    // game has a public address).
    title: 'tennisjack',
    meta: 'project',
    paragraphs: [
      'blackjack, scored like tennis. two players, one deck: get closer to 21 than your opponent without going bust and you win the point. points count 15, 30, 40, game, and joker cards let you bend the rules mid-rally.',
      'you can play a friend, get matched with a stranger, or take on jack, the bot. thirteen city courts unlock as your rating climbs.',
      'working on it actively with beta players.',
    ],
    links: [],
    scene: TennisScene,
  },
]
