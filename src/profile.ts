export type Language = 'fr' | 'en'
type Entry = { title: string; organization: string; date: string; description: string }
type Project = { title: string; category: string; description: string; tools: string[] }
type Skill = { title: string; items: string[] }

export interface Copy {
  nav: { about: string; experience: string; projects: string; skills: string; contact: string }
  skip: string
  eyebrow: string
  headline: string
  introduction: string
  explore: string
  github: string
  profileLabel: string
  profile: { label: string; value: string }[]
  aboutTitle: string
  about: string
  experienceTitle: string
  educationTitle: string
  experience: Entry[]
  education: Entry[]
  projectsIntro: string
  projects: Project[]
  skillsIntro: string
  skills: Skill[]
  contactTitle: string
  contactText: string
  cvLabel: string
  linkedInLabel: string
  footer: string
}

// Only validated public information and links. Add approved redacted PDF files under public/cv/.
export const links: { github: string; linkedIn: string | null; cv: Record<Language, string | null> } = {
  github: 'https://github.com/MipeyV',
  linkedIn: null,
  cv: { fr: null, en: null },
}

export const profile: Record<Language, Copy> = {
  fr: {
    nav: { about: 'À propos', experience: 'Parcours', projects: 'Projets', skills: 'Compétences', contact: 'Contact' },
    skip: 'Aller au contenu',
    eyebrow: 'Mickaël VO · Élève-ingénieur',
    headline: 'Comprendre. Construire. Apprendre.',
    introduction: 'À la croisée de l’ingénierie, de la data science et de l’intelligence artificielle, je m’intéresse aux problèmes complexes et à la transformation de la recherche en solutions utiles.',
    explore: 'Découvrir mon parcours',
    github: 'Mon GitHub',
    profileLabel: 'En bref',
    profile: [
      { label: 'Formation', value: 'Télécom Paris' },
      { label: 'Expérience', value: 'Data Science & ML Engineering' },
      { label: 'Diplôme visé', value: '2027' },
      { label: 'Intérêts', value: 'IA appliquée · recherche · ingénierie' },
    ],
    aboutTitle: 'Un profil curieux, au-delà d’un intitulé de poste.',
    about: 'Mon parcours, du génie civil aux mathématiques appliquées et à l’informatique, nourrit une approche transversale : comprendre un problème, expérimenter avec rigueur et construire des systèmes robustes. Je souhaite continuer à explorer de nouveaux domaines et développer mes compétences au contact de projets exigeants.',
    experienceTitle: 'Expérience professionnelle',
    educationTitle: 'Formation',
    experience: [{
      title: 'Data Scientist / ML Engineer (alternance)',
      organization: 'Direct Assurance · Groupe AXA',
      date: '2025 — 2027',
      description: 'Modélisation statistique, apprentissage automatique et industrialisation de modèles. Travail à l’interface entre expérimentation, ingénierie logicielle et enjeux métier.',
    }],
    education: [
      { title: 'Cycle ingénieur — Intelligence artificielle & Data Science', organization: 'Télécom Paris · Institut Polytechnique de Paris', date: '2023 — 2027', description: 'Apprentissage automatique, mathématiques appliquées, optimisation et informatique.' },
      { title: 'Classe préparatoire ATS', organization: 'Sciences et ingénierie', date: '2022 — 2023', description: 'Approfondissement des mathématiques et des sciences de l’ingénieur.' },
      { title: 'DUT Génie civil', organization: 'Formation technologique', date: '2020 — 2022', description: 'Première culture d’ingénierie, de modélisation et de résolution de problèmes concrets.' },
    ],
    projectsIntro: 'Des réalisations et axes d’exploration qui reflètent mon intérêt pour la recherche appliquée, les systèmes et l’expérimentation.',
    projects: [
      { title: 'Modélisation prédictive', category: 'Machine learning appliqué', description: 'Conception, évaluation et comparaison de modèles supervisés pour des problématiques de prédiction.', tools: ['Python', 'Machine learning', 'Évaluation'] },
      { title: 'Apprentissage par renforcement', category: 'Projet académique', description: 'Exploration des méthodes de décision séquentielle et de l’apprentissage par renforcement profond.', tools: ['Python', 'DQN', 'Expérimentation'] },
      { title: 'Portfolio intelligent', category: 'Projet personnel', description: 'Ce site : une base bilingue qui évoluera vers un outil de rapprochement profil–opportunités et un assistant documenté.', tools: ['React', 'TypeScript', 'GitHub Pages'] },
    ],
    skillsIntro: 'Des compétences que je mobilise et continue à approfondir.',
    skills: [
      { title: 'Data & apprentissage', items: ['Python', 'scikit-learn', 'XGBoost', 'CatBoost', 'Statistiques', 'Optimisation'] },
      { title: 'Ingénierie & MLOps', items: ['Git', 'Tests', 'Spark', 'Databricks', 'MLflow', 'CI/CD'] },
      { title: 'Recherche & méthodes', items: ['Expérimentation', 'Évaluation de modèles', 'Mathématiques appliquées', 'Résolution de problèmes'] },
    ],
    contactTitle: 'Explorons les opportunités.',
    contactText: 'Je m’intéresse aux projets qui combinent rigueur scientifique, ingénierie et impact concret, dans des secteurs variés. Retrouvez mes travaux publics sur GitHub.',
    cvLabel: 'Télécharger le CV (FR)',
    linkedInLabel: 'LinkedIn',
    footer: 'Portfolio professionnel · Mickaël VO',
  },
  en: {
    nav: { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', contact: 'Contact' },
    skip: 'Skip to content',
    eyebrow: 'Mickaël VO · Engineering student',
    headline: 'Understand. Build. Learn.',
    introduction: 'At the intersection of engineering, data science and artificial intelligence, I enjoy tackling complex problems and turning research into useful solutions.',
    explore: 'Explore my background',
    github: 'My GitHub',
    profileLabel: 'At a glance',
    profile: [
      { label: 'Education', value: 'Télécom Paris' },
      { label: 'Experience', value: 'Data Science & ML Engineering' },
      { label: 'Expected graduation', value: '2027' },
      { label: 'Interests', value: 'Applied AI · research · engineering' },
    ],
    aboutTitle: 'A curious engineer beyond any single job title.',
    about: 'My journey from civil engineering to applied mathematics and computing has shaped a cross-disciplinary approach: understand a problem, experiment rigorously and build reliable systems. I want to explore new fields and keep developing my skills through challenging projects.',
    experienceTitle: 'Professional experience',
    educationTitle: 'Education',
    experience: [{
      title: 'Data Scientist / ML Engineer (apprenticeship)',
      organization: 'Direct Assurance · AXA Group',
      date: '2025 — 2027',
      description: 'Statistical modelling, machine learning and model deployment, at the intersection of experimentation, software engineering and business needs.',
    }],
    education: [
      { title: 'Engineering degree — Artificial Intelligence & Data Science', organization: 'Télécom Paris · Institut Polytechnique de Paris', date: '2023 — 2027', description: 'Machine learning, applied mathematics, optimisation and computer science.' },
      { title: 'ATS preparatory programme', organization: 'Science and engineering', date: '2022 — 2023', description: 'Advanced mathematics and engineering science studies.' },
      { title: 'University diploma in Civil Engineering (DUT)', organization: 'Technical higher education', date: '2020 — 2022', description: 'Foundations in engineering, modelling and practical problem-solving.' },
    ],
    projectsIntro: 'Selected work and areas of exploration reflecting my interest in applied research, systems and experimentation.',
    projects: [
      { title: 'Predictive modelling', category: 'Applied machine learning', description: 'Designing, evaluating and comparing supervised learning models for prediction problems.', tools: ['Python', 'Machine learning', 'Evaluation'] },
      { title: 'Reinforcement learning', category: 'Academic project', description: 'Exploring sequential decision-making methods and deep reinforcement learning.', tools: ['Python', 'DQN', 'Experimentation'] },
      { title: 'Intelligent portfolio', category: 'Personal project', description: 'This website: a bilingual foundation that will evolve into an opportunity matching tool and a source-backed assistant.', tools: ['React', 'TypeScript', 'GitHub Pages'] },
    ],
    skillsIntro: 'Skills I use and continue to develop.',
    skills: [
      { title: 'Data & learning', items: ['Python', 'scikit-learn', 'XGBoost', 'CatBoost', 'Statistics', 'Optimisation'] },
      { title: 'Engineering & MLOps', items: ['Git', 'Testing', 'Spark', 'Databricks', 'MLflow', 'CI/CD'] },
      { title: 'Research & methods', items: ['Experimentation', 'Model evaluation', 'Applied mathematics', 'Problem-solving'] },
    ],
    contactTitle: 'Let’s explore opportunities.',
    contactText: 'I am interested in projects that bring together scientific rigour, engineering and real-world impact across industries. Find my public work on GitHub.',
    cvLabel: 'Download CV (EN)',
    linkedInLabel: 'LinkedIn',
    footer: 'Professional portfolio · Mickaël VO',
  },
}

export function initialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem('portfolio-language')
    if (saved === 'fr' || saved === 'en') return saved
  } catch { /* Storage may be disabled. */ }
  return window.navigator.language.toLowerCase().startsWith('en') ? 'en' : 'fr'
}
