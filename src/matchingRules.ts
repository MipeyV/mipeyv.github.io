import type { Language } from './profile'

export const DICTIONARY_VERSION = '1.0.0'
export const MATCHING_RULES_VERSION = '1.0.0'
export type Bilingual = Record<Language, string>
type Relation = { capability: string; explanation: Bilingual }
export type SkillRule = {
  id: string
  label: Bilingual
  aliases: readonly string[]
  sources?: readonly string[]
  capability?: string
  transfer?: Relation
  learning?: Relation
}

// Direct sources and relationships refer exclusively to the approved P2.1 index.
// A related capability provides a basis for exploration, never evidence of mastery.
export const skillRules: readonly SkillRule[] = [
  { id: 'python', label: { fr: 'Python', en: 'Python' }, aliases: [], sources: ['financial-mdl', 'notebook-to-kedro'] },
  { id: 'sql', label: { fr: 'SQL', en: 'SQL' }, aliases: ['structured query language'] },
  { id: 'machine-learning', label: { fr: 'Apprentissage automatique', en: 'Machine learning' }, aliases: ['ML', 'apprentissage supervisé', 'supervised learning'], sources: ['engineering-degree', 'applied-ml'] },
  { id: 'predictive-modelling', label: { fr: 'Modélisation prédictive', en: 'Predictive modelling' }, aliases: ['predictive modeling', 'modèles prédictifs', 'predictive models'], capability: 'predictive-modelling' },
  { id: 'model-evaluation', label: { fr: 'Évaluation de modèles', en: 'Model evaluation' }, aliases: ['évaluation des modèles', 'model validation', 'validation de modèles'], capability: 'model-evaluation' },
  { id: 'deep-learning', label: { fr: 'Deep learning', en: 'Deep learning' }, aliases: ['apprentissage profond', 'réseaux de neurones', 'neural networks'], sources: ['fgi-deepfake'] },
  { id: 'multimodal', label: { fr: 'Deep learning multimodal', en: 'Multimodal deep learning' }, aliases: ['apprentissage profond multimodal', 'multimodal learning'], capability: 'deep-learning' },
  { id: 'scikit-learn', label: { fr: 'scikit-learn', en: 'scikit-learn' }, aliases: ['sklearn', 'scikit learn'] },
  { id: 'xgboost', label: { fr: 'XGBoost', en: 'XGBoost' }, aliases: [] },
  { id: 'catboost', label: { fr: 'CatBoost', en: 'CatBoost' }, aliases: [] },
  { id: 'pytorch', label: { fr: 'PyTorch', en: 'PyTorch' }, aliases: [], sources: ['fgi-deepfake'] },
  { id: 'tensorflow', label: { fr: 'TensorFlow', en: 'TensorFlow' }, aliases: [] },
  { id: 'statistics', label: { fr: 'Statistiques', en: 'Statistics' }, aliases: ['statistique', 'statistical analysis', 'analyse statistique'] },
  { id: 'optimization', label: { fr: 'Optimisation', en: 'Optimization' }, aliases: ['optimisation'] },
  { id: 'applied-maths', label: { fr: 'Mathématiques appliquées', en: 'Applied mathematics' }, aliases: ['applied maths', 'applied math'] },
  { id: 'experimentation', label: { fr: 'Expérimentation', en: 'Experimentation' }, aliases: ['démarche expérimentale', 'experimental methodology'] },
  { id: 'problem-solving', label: { fr: 'Résolution de problèmes', en: 'Problem-solving' }, aliases: ['problem solving'] },
  { id: 'mlops', label: { fr: 'MLOps', en: 'MLOps' }, aliases: ['ML operations', 'ML pipeline engineering', 'industrialisation de pipelines ML', 'machine learning pipelines', 'pipelines ML'], capability: 'mlops' },
  { id: 'git', label: { fr: 'Git', en: 'Git' }, aliases: [] },
  { id: 'pytest', label: { fr: 'pytest', en: 'pytest' }, aliases: [] },
  { id: 'pyspark', label: { fr: 'PySpark', en: 'PySpark' }, aliases: [] },
  { id: 'databricks', label: { fr: 'Databricks', en: 'Databricks' }, aliases: [] },
  { id: 'kedro', label: { fr: 'Kedro', en: 'Kedro' }, aliases: [], sources: ['notebook-to-kedro'] },
  { id: 'mlflow', label: { fr: 'MLflow', en: 'MLflow' }, aliases: [] },
  { id: 'azure-devops', label: { fr: 'Azure DevOps', en: 'Azure DevOps' }, aliases: [] },
  { id: 'ci-cd', label: { fr: 'CI/CD', en: 'CI/CD' }, aliases: ['CI CD', 'intégration continue', 'continuous integration', 'continuous delivery', 'déploiement continu'] },
  { id: 'ab-testing', label: { fr: 'Tests A/B', en: 'A/B testing' }, aliases: ['test A/B', 'A/B tests', 'AB testing'], transfer: { capability: 'experimentation', explanation: { fr: 'La démarche expérimentale documentée fournit des méthodes connexes pour concevoir et évaluer des expériences contrôlées.', en: 'The documented experimental methodology provides related methods for designing and evaluating controlled experiments.' } } },
  { id: 'operations-research', label: { fr: 'Recherche opérationnelle', en: 'Operations research' }, aliases: ['operational research', 'optimisation combinatoire', 'combinatorial optimization'], transfer: { capability: 'applied-maths', explanation: { fr: 'Les mathématiques appliquées et l’optimisation sont des fondements connexes de la recherche opérationnelle.', en: 'Applied mathematics and optimisation are related foundations for operations research.' } } },
  { id: 'unit-testing', label: { fr: 'Tests unitaires', en: 'Unit testing' }, aliases: ['unit tests', 'test unitaire'], transfer: { capability: 'mlops', explanation: { fr: 'Les tests et l’automatisation de pipelines donnent une base connexe pour approfondir les tests unitaires.', en: 'Pipeline testing and automation provide a related basis for exploring unit testing.' } } },
  { id: 'data-engineering', label: { fr: 'Ingénierie des données', en: 'Data engineering' }, aliases: ['pipelines de données', 'data pipelines'], transfer: { capability: 'mlops', explanation: { fr: 'La construction de pipelines ML mobilise des méthodes connexes de traitement et d’automatisation de données.', en: 'ML pipeline engineering uses related data processing and automation methods.' } } },
  { id: 'data-analysis', label: { fr: 'Analyse de données', en: 'Data analysis' }, aliases: ['analyses de données', 'data analytics'], transfer: { capability: 'predictive-modelling', explanation: { fr: 'La modélisation prédictive fournit une base connexe pour l’analyse de données, à préciser selon le contexte.', en: 'Predictive modelling provides a related foundation for data analysis, subject to the context.' } } },
  { id: 'process-improvement', label: { fr: 'Amélioration des processus', en: 'Process improvement' }, aliases: ['optimisation des processus'], transfer: { capability: 'practical-problem-solving', explanation: { fr: 'La résolution de problèmes concrets en ingénierie est une base connexe pour étudier un processus et ses contraintes.', en: 'Practical engineering problem-solving is a related foundation for examining processes and constraints.' } } },
  { id: 'technical-diagnostics', label: { fr: 'Diagnostic technique', en: 'Technical diagnostics' }, aliases: ['technical troubleshooting'], transfer: { capability: 'practical-problem-solving', explanation: { fr: 'La résolution de problèmes concrets fournit une démarche connexe pour aborder un diagnostic, selon le domaine.', en: 'Practical problem-solving provides a related approach to diagnostics, subject to the domain.' } } },
  { id: 'docker', label: { fr: 'Docker', en: 'Docker' }, aliases: ['containerisation', 'containerization'], learning: { capability: 'mlops', explanation: { fr: 'Les pipelines et le déploiement ML peuvent faciliter l’exploration de la conteneurisation.', en: 'ML pipelines and deployment may help when exploring containerisation.' } } },
  { id: 'kubernetes', label: { fr: 'Kubernetes', en: 'Kubernetes' }, aliases: ['K8s'], learning: { capability: 'mlops', explanation: { fr: 'Les pipelines et le déploiement ML offrent des concepts de départ pour étudier l’orchestration.', en: 'ML pipelines and deployment provide starting concepts for studying orchestration.' } } },
  { id: 'java', label: { fr: 'Java', en: 'Java' }, aliases: [] },
  { id: 'javascript', label: { fr: 'JavaScript', en: 'JavaScript' }, aliases: ['JS'] },
  { id: 'typescript', label: { fr: 'TypeScript', en: 'TypeScript' }, aliases: [] },
  { id: 'react', label: { fr: 'React', en: 'React' }, aliases: ['React.js', 'ReactJS'] },
  { id: 'nodejs', label: { fr: 'Node.js', en: 'Node.js' }, aliases: ['NodeJS'] },
  { id: 'cpp', label: { fr: 'C++', en: 'C++' }, aliases: ['C plus plus'] },
  { id: 'csharp', label: { fr: 'C#', en: 'C#' }, aliases: ['C sharp'] },
  { id: 'aws', label: { fr: 'AWS', en: 'AWS' }, aliases: ['Amazon Web Services'] },
  { id: 'azure', label: { fr: 'Azure', en: 'Azure' }, aliases: ['Microsoft Azure'] },
  { id: 'excel', label: { fr: 'Excel', en: 'Excel' }, aliases: ['Microsoft Excel'] },
  { id: 'power-bi', label: { fr: 'Power BI', en: 'Power BI' }, aliases: ['PowerBI'] },
  { id: 'tableau', label: { fr: 'Tableau Software', en: 'Tableau Software' }, aliases: ['Tableau Desktop'] },
  { id: 'electrical-maintenance', label: { fr: 'Maintenance électrique', en: 'Electrical maintenance' }, aliases: [] },
  { id: 'plc', label: { fr: 'Automates programmables', en: 'Programmable logic controllers' }, aliases: ['automate programmable', 'PLC'] },
  { id: 'autocad', label: { fr: 'AutoCAD', en: 'AutoCAD' }, aliases: [] },
  { id: 'civil-engineering', label: { fr: 'Génie civil', en: 'Civil engineering' }, aliases: [], sources: ['civil-engineering'] },
]

// These three interests are the literal, approved “At a glance” interests.
export const aspirationRules = [
  { id: 'applied-ai', label: { fr: 'IA appliquée', en: 'Applied AI' }, aliases: ['IA appliquée', 'intelligence artificielle appliquée', 'applied AI', 'applied artificial intelligence'] },
  { id: 'research', label: { fr: 'Recherche', en: 'Research' }, aliases: ['recherche appliquée', 'recherche scientifique', 'projet de recherche', 'projets de recherche', 'applied research', 'scientific research', 'research project', 'research projects'] },
  { id: 'engineering', label: { fr: 'Ingénierie', en: 'Engineering' }, aliases: ['ingénierie logicielle', 'software engineering', 'ingénierie des données', 'data engineering', 'ML engineering', 'projet d’ingénierie', 'engineering project', 'engineering projects', 'génie civil', 'civil engineering'] },
] as const
