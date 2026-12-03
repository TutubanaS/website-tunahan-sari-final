// The skills, one postcard per group in the skills layer (left to right).
// Taken from Tunahan's cv (tunahan_sari_cv.pdf: the technical skills, and for
// the ai & llm card also how the accenture work is described there),
// regrouped and worded by Claude. Each card is a title, a few lines, and a
// little animated scene:
//   label  optional small heading over the line
//   text   the line itself, or
//   items  a list, shown as bullet points
//   scene  a key of SKILL_SCENES in skillScenes.js
export const SKILLS = [
  {
    title: 'ai & llm',
    scene: 'tv',
    lines: [
      { label: 'genai in production', items: ['multi-stage agentic pipelines', 'document extraction', 'rag & chatbot agents', 'tool calling & structured outputs', 'azure openai & ai foundry'] },
      { label: 'evaluation & llm ops', items: ['ground-truth evals per stage', 'tracing & prompt management', 'model choice per step: accuracy, token cost, latency'] },
    ],
  },
  {
    title: 'ml & search',
    scene: 'network',
    lines: [
      { label: 'machine learning', text: 'pytorch, hugging face, scikit-learn' },
      { label: 'computer vision', text: 'yolo' },
      { label: 'search', text: 'pgvector, faiss, hnsw' },
    ],
  },
  {
    title: 'tech stack',
    scene: 'coder',
    lines: [
      { label: 'languages', text: 'python, typescript/javascript, sql' },
      { label: 'backend', text: 'fastapi, postgresql, rest apis, async pipelines' },
      { label: 'cloud & devops', text: 'azure, aws, terraform, docker, ci/cd, application insights' },
      { label: 'favorite coding tool', text: 'claude code' },
    ],
  },
  {
    title: 'languages',
    scene: 'talk',
    // Tunahan's own words, one language to a line
    lines: [{ items: ['english - full proficiency', 'turkish - native', 'dutch - competing with 3yr-olds'] }],
  },
]
