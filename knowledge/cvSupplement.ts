import type { Category, Language, RecordEntry } from './schema'

type Bilingual = Record<Language, string>
type Supplement = { concept_id: string; category: Category; title: Bilingual; content: Bilingual; source_locator: Bilingual; claim_type: RecordEntry['claim_type'] }
// Manually reviewed on the visible page of both approved redacted public PDFs.
// A changed PDF requires a new editorial review before regenerating these claims.
export const cvHashes = {
  fr: 'ef7a4312d49760a76c973ceb86801d19ceba242109b1ecebe58a5c02750b1a63',
  en: 'ef8c17d6ab1034c341f00611f34d1743e4eedf9943352f42475ec387b68d3c22',
} as const
const cvSkill = (id: string, label: string, group: Bilingual): Supplement => ({
  concept_id:`skill:${id}`,category:'technical_skills',title:{fr:label,en:label},claim_type:'declared_skill',
  content:{fr:`${label} est déclaré dans le CV public, rubrique ${group.fr}.`,en:`${label} is declared in the public CV, under ${group.en}.`},
  source_locator:{fr:`Page 1, Compétences – ${group.fr}`,en:`Page 1, Skills – ${group.en}`},
})
const programming = {fr:'Langages de programmation',en:'Programming Languages'}
const ai = {fr:'IA & Data',en:'AI & Data'}
const data = {fr:'Data Engineering & MLOps',en:'Data Engineering & MLOps'}
export const cvSupplement: readonly Supplement[] = [
  cvSkill('c','C',programming),cvSkill('cpp','C++',programming),cvSkill('java','Java',programming),cvSkill('typescript','TypeScript',programming),
  cvSkill('optuna','Optuna',ai),cvSkill('opencv','OpenCV',ai),cvSkill('langchain','LangChain',ai),cvSkill('ollama','Ollama',ai),cvSkill('numpy','NumPy',data),cvSkill('pandas','pandas',data),
  { concept_id:'education:engineering-degree-mathematics',category:'education',claim_type:'cv_statement',
    title:{fr:'Télécom Paris — Enseignements en mathématiques appliquées',en:'Télécom Paris — Applied mathematics coursework'},
    content:{fr:'Le CV public énumère les enseignements en mathématiques appliquées : probabilités avancées, statistiques, processus stochastiques, files d’attente, optimisation convexe et non lisse, méthodes proximales, théorie des jeux.',en:'The public CV lists applied mathematics coursework: advanced probability, statistics, stochastic processes, queuing theory, convex and nonsmooth optimisation, proximal methods, game theory.'},
    source_locator:{fr:'Page 1, Formation – Télécom Paris – Mathématiques appliquées',en:'Page 1, Education – Télécom Paris – Applied Mathematics'} },
  { concept_id:'education:engineering-degree-ai-computing',category:'education',claim_type:'cv_statement',
    title:{fr:'Télécom Paris — Enseignements en IA et informatique',en:'Télécom Paris — AI and computer science coursework'},
    content:{fr:'Le CV public énumère les enseignements en IA et informatique : Machine Learning, Kernel Methods, Deep Learning, Reinforcement Learning, Computer Vision, NLP, LLM, algorithmique, théorie algorithmique de l’information, Graph Mining.',en:'The public CV lists AI and computer science coursework: Machine Learning, Kernel Methods, Deep Learning, Reinforcement Learning, Computer Vision, NLP, LLMs, algorithms, algorithmic information theory, Graph Mining.'},
    source_locator:{fr:'Page 1, Formation – Télécom Paris – IA & Informatique',en:'Page 1, Education – Télécom Paris – AI & Computer Science'} },
  { concept_id:'project:prim',category:'public_projects',claim_type:'cv_statement',
    title:{fr:'Télécom Paris — Projet de recherche et d’innovation de Master (PRIM)',en:'Télécom Paris — Master’s Research and Innovation Project (PRIM)'},
    content:{fr:'Le CV public présente un projet académique 2026–2027 associant modélisation mathématique, optimisation et apprentissage automatique, en recherche appliquée en intelligence artificielle.',en:'The public CV describes a 2026–2027 academic project combining mathematical modelling, optimisation and machine learning in applied artificial intelligence research.'},
    source_locator:{fr:'Page 1, Projets – Télécom Paris / PRIM',en:'Page 1, Projects – Télécom Paris / PRIM'} },
  { concept_id:'profile:languages',category:'professional_profile',claim_type:'cv_statement',
    title:{fr:'Langues déclarées dans le CV public',en:'Languages declared in the public CV'},
    content:{fr:'Français (natif), anglais (B2 – TOEIC 930/990), espagnol (B1), vietnamien (A2).',en:'French (native), English (B2 – TOEIC 930/990), Spanish (B1), Vietnamese (A2).'},
    source_locator:{fr:'Page 1, Compétences – Langues',en:'Page 1, Skills – Languages'} },
  { concept_id:'interest:community-engagement',category:'interests',claim_type:'cv_statement',
    title:{fr:'Engagements déclarés dans le CV public',en:'Community engagement declared in the public CV'},
    content:{fr:'Bénévolat chez Oxfam Solidarité (Bruxelles, 2024 et 2026) et cours particuliers de mathématiques.',en:'Volunteering at Oxfam Solidarité (Brussels, 2024 and 2026) and private mathematics tutoring.'},
    source_locator:{fr:'Page 1, Centres d’intérêt – Engagements',en:'Page 1, Interests – Community Engagement'} },
  { concept_id:'interest:hobbies',category:'interests',claim_type:'cv_statement',
    title:{fr:'Loisirs déclarés dans le CV public',en:'Hobbies declared in the public CV'},
    content:{fr:'Guitare, piano autodidacte, natation, ski, plongée, randonnée, voyages (Europe et Asie).',en:'Guitar, self-taught piano, swimming, skiing, diving, hiking, travel (Europe and Asia).'},
    source_locator:{fr:'Page 1, Centres d’intérêt – Loisirs',en:'Page 1, Interests – Hobbies'} },
]
