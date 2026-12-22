export type Language = 'fr' | 'en'
type Entry = { id: string; title: string; organization: string; date: string; description: string }
type Project = { id: string; title: string; category: string; description: string; tools: string[]; url: string }
type Skill = { title: string; items: string[] }

export interface Copy {
  nav: { about: string; experience: string; projects: string; skills: string; opportunities: string; contact: string }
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
  projectLink: string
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
  linkedIn: 'https://www.linkedin.com/in/micka%C3%ABl-vo/',
  cv: { fr: '/cv/Mickael_Vo_CV_Public_FR.pdf', en: '/cv/Mickael_Vo_CV_Public_EN.pdf' },
}

export const profile: Record<Language, Copy> = {
  fr: {
    nav: { about: 'À propos', experience: 'Parcours', projects: 'Projets', skills: 'Compétences', opportunities: 'Opportunités', contact: 'Contact' },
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
      id: 'applied-ml', title: 'Data Scientist / ML Engineer (alternance)',
      organization: 'Direct Assurance · Groupe AXA',
      date: '2025 — 2027',
      description: 'Modélisation prédictive dans l’assurance, apprentissage supervisé, recherche appliquée et industrialisation de pipelines ML : automatisation, tests, déploiement et monitoring.',
    }, {
      id: 'site-management', title: 'Assistant conducteur de travaux (stage)',
      organization: 'Burobox',
      date: '2022 · 2 mois',
      description: 'Après une première expérience de terrain, découverte de la conduite de travaux et de l’organisation d’un chantier.',
    }, {
      id: 'site-work', title: 'Ouvrier du bâtiment (stage)',
      organization: 'H. Chevalier',
      date: 'Juin 2021 · 3 semaines',
      description: 'Travaux de maçonnerie sur un chantier de réhabilitation d’un immeuble ancien à Paris en hôtel de luxe. Première expérience professionnelle sur le terrain.',
    }],
    education: [
      { id: 'engineering-degree', title: 'Cycle ingénieur — Intelligence artificielle & Data Science', organization: 'Télécom Paris · Institut Polytechnique de Paris', date: '2023 — 2027', description: 'Apprentissage automatique, mathématiques appliquées, optimisation et informatique.' },
      { id: 'ats', title: 'Classe préparatoire ATS', organization: 'Lycée Robert Doisneau', date: '2022 — 2023', description: 'Sciences industrielles et mathématiques approfondies. 6e national au concours ATS.' },
      { id: 'civil-engineering', title: 'DUT Génie civil', organization: 'Université Gustave Eiffel', date: '2020 — 2022', description: 'Construction durable, modélisation et résolution de problèmes concrets.' },
    ],
    projectLink: 'Voir le projet sur GitHub',
    projectsIntro: 'Des réalisations et axes d’exploration qui reflètent mon intérêt pour la recherche appliquée, les systèmes et l’expérimentation.',
    projects: [
      { id: 'financial-mdl', title: 'Financial-MDL', category: 'Recherche appliquée · Finance', description: 'Sélection de variables par Minimum Description Length pour la prévision de volatilité financière. Une expérience Ridge sur jeu de test réduit le nombre de variables de 40 % avec une RMSE supérieure de 0,77 %.', tools: ['Python', 'MDL', 'Séries temporelles'], url: 'https://github.com/MipeyV/financial-mdl' },
      { id: 'fgi-deepfake', title: 'FGI Deepfake Detection', category: 'Projet académique · Deep Learning', description: 'Réimplémentation d’un article BMVC 2024 sur la détection de deepfakes par incohérences audio-visuelles, avec des modèles de référence et une architecture multimodale modulaire.', tools: ['PyTorch', 'Vision', 'Audio'], url: 'https://github.com/MipeyV/fgi-deepfake-detection-pytorch' },
      { id: 'notebook-to-kedro', title: 'Notebook-to-Kedro', category: 'Projet personnel · Open source', description: 'Outil pour transformer un sous-ensemble de notebooks Jupyter en pipelines Kedro modulaires : analyse, planification et génération de code révisable.', tools: ['Python', 'Kedro', 'MLOps'], url: 'https://github.com/MipeyV/notebook-to-kedro' },
    ],
    skillsIntro: 'Des compétences que je mobilise et continue à approfondir.',
    skills: [
      { title: 'Data & apprentissage', items: ['Python', 'SQL', 'scikit-learn', 'XGBoost', 'CatBoost', 'PyTorch', 'TensorFlow', 'Statistiques', 'Optimisation'] },
      { title: 'Ingénierie & MLOps', items: ['Git', 'pytest', 'PySpark', 'Databricks', 'Kedro', 'MLflow', 'Azure DevOps', 'CI/CD'] },
      { title: 'Recherche & méthodes', items: ['Expérimentation', 'Évaluation de modèles', 'Mathématiques appliquées', 'Résolution de problèmes'] },
    ],
    contactTitle: 'Explorons les opportunités.',
    contactText: 'Je m’intéresse aux projets qui combinent rigueur scientifique, ingénierie et impact concret, dans des secteurs variés. Retrouvez mes travaux publics sur GitHub et contactez-moi sur LinkedIn.',
    cvLabel: 'Télécharger le CV (FR)',
    linkedInLabel: 'LinkedIn',
    footer: 'Portfolio professionnel · Mickaël VO',
  },
  en: {
    nav: { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', opportunities: 'Opportunities', contact: 'Contact' },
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
      id: 'applied-ml', title: 'Data Scientist / ML Engineer (apprenticeship)',
      organization: 'Direct Assurance · AXA Group',
      date: '2025 — 2027',
      description: 'Predictive modelling in insurance, supervised learning, applied research and ML pipelines: automation, testing, deployment and monitoring.',
    }, {
      id: 'site-management', title: 'Assistant site manager (internship)',
      organization: 'Burobox',
      date: '2022 · 2 months',
      description: 'Following initial hands-on site experience, gained exposure to construction site management and organisation.',
    }, {
      id: 'site-work', title: 'Construction worker (internship)',
      organization: 'H. Chevalier',
      date: 'June 2021 · 3 weeks',
      description: 'Masonry work on the renovation of a historic Parisian building into a luxury hotel. First hands-on professional experience on a construction site.',
    }],
    education: [
      { id: 'engineering-degree', title: 'Engineering degree — Artificial Intelligence & Data Science', organization: 'Télécom Paris · Institut Polytechnique de Paris', date: '2023 — 2027', description: 'Machine learning, applied mathematics, optimisation and computer science.' },
      { id: 'ats', title: 'ATS preparatory programme', organization: 'Lycée Robert Doisneau', date: '2022 — 2023', description: 'Advanced mathematics and industrial sciences. Ranked 6th nationwide in the ATS entrance examination.' },
      { id: 'civil-engineering', title: 'University diploma in Civil Engineering (DUT)', organization: 'Université Gustave Eiffel', date: '2020 — 2022', description: 'Sustainable construction, modelling and practical problem-solving.' },
    ],
    projectLink: 'View project on GitHub',
    projectsIntro: 'Selected work and areas of exploration reflecting my interest in applied research, systems and experimentation.',
    projects: [
      { id: 'financial-mdl', title: 'Financial-MDL', category: 'Applied research · Finance', description: 'Minimum Description Length feature selection for financial volatility forecasting. A Ridge held-out experiment uses 40% fewer features for a 0.77% increase in RMSE.', tools: ['Python', 'MDL', 'Time series'], url: 'https://github.com/MipeyV/financial-mdl' },
      { id: 'fgi-deepfake', title: 'FGI Deepfake Detection', category: 'Academic project · Deep Learning', description: 'Reimplementation of a BMVC 2024 paper on deepfake detection through audiovisual inconsistencies, with baseline models and a modular multimodal architecture.', tools: ['PyTorch', 'Vision', 'Audio'], url: 'https://github.com/MipeyV/fgi-deepfake-detection-pytorch' },
      { id: 'notebook-to-kedro', title: 'Notebook-to-Kedro', category: 'Personal project · Open source', description: 'Tool for converting a controlled subset of Jupyter notebooks into modular Kedro pipelines: analysis, planning and reviewable code generation.', tools: ['Python', 'Kedro', 'MLOps'], url: 'https://github.com/MipeyV/notebook-to-kedro' },
    ],
    skillsIntro: 'Skills I use and continue to develop.',
    skills: [
      { title: 'Data & learning', items: ['Python', 'SQL', 'scikit-learn', 'XGBoost', 'CatBoost', 'PyTorch', 'TensorFlow', 'Statistics', 'Optimisation'] },
      { title: 'Engineering & MLOps', items: ['Git', 'pytest', 'PySpark', 'Databricks', 'Kedro', 'MLflow', 'Azure DevOps', 'CI/CD'] },
      { title: 'Research & methods', items: ['Experimentation', 'Model evaluation', 'Applied mathematics', 'Problem-solving'] },
    ],
    contactTitle: 'Let’s explore opportunities.',
    contactText: 'I am interested in projects that bring together scientific rigour, engineering and real-world impact across industries. Find my public work on GitHub and connect with me on LinkedIn.',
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
