import type { MatchStatus, Priority } from './matching'
import type { Language } from './profile'

type Annotation = readonly [skillId: string, priority: Priority, status: MatchStatus]
type Scenario = { role: string; text: Record<Language, string>; expected: readonly Annotation[]; ambiguous?: readonly string[] }

// Synthetic job descriptions and manual gold annotations, paired FR/EN.
// A skill absent from the dictionary (COBOL) is deliberately kept in the gold set.
// Negated and alternative mentions are annotated separately from certain requirements.
export const benchmarkScenarios: readonly Scenario[] = [
  { role: 'Data Scientist', text: {
    fr: 'Data Scientist\nObligatoire : Python, SQL, modélisation prédictive.\nSouhaitable : XGBoost, tests A/B.\nJava non requis.',
    en: 'Data Scientist\nRequired: Python, SQL, predictive modeling.\nPreferred: XGBoost, A/B testing.\nJava is not required.',
  }, expected: [['python','required','DOCUMENTED'], ['sql','required','DECLARED'], ['predictive-modelling','required','DOCUMENTED'], ['xgboost','preferred','DECLARED'], ['ab-testing','preferred','TRANSFERABLE']], ambiguous: ['java'] },
  { role: 'Machine Learning Engineer', text: {
    fr: 'ML Engineer\nCompétences requises : MLOps, PyTorch, Docker.\nAtouts : Kedro, Kubernetes.\nProjet d’ingénierie.',
    en: 'ML Engineer\nRequired skills: ML operations, PyTorch, Docker.\nNice to have: Kedro, K8s.\nEngineering project.',
  }, expected: [['mlops','required','DOCUMENTED'], ['pytorch','required','DOCUMENTED'], ['docker','required','UNKNOWN'], ['kedro','preferred','DOCUMENTED'], ['kubernetes','preferred','UNKNOWN']] },
  { role: 'Applied Scientist', text: {
    fr: 'Recherche appliquée\nExigences : évaluation des modèles, apprentissage profond multimodal, statistiques.\nSouhaitable : recherche opérationnelle, TensorFlow.',
    en: 'Applied research\nRequirements: model evaluation, multimodal deep learning, statistics.\nPreferred: operations research, TensorFlow.',
  }, expected: [['model-evaluation','required','DOCUMENTED'], ['multimodal','required','DOCUMENTED'], ['statistics','required','DECLARED'], ['operations-research','preferred','TRANSFERABLE'], ['tensorflow','preferred','DECLARED']] },
  { role: 'Software Engineer', text: {
    fr: 'Ingénierie logicielle\nObligatoire : Git, tests unitaires, Java, TypeScript, COBOL.\nAtout : CI/CD.\nReact ou Angular, à préciser.',
    en: 'Software engineering\nMust have: Git, unit testing, Java, TypeScript, COBOL.\nNice to have: continuous integration.\nReact or Angular, to be clarified.',
  }, expected: [['git','required','DECLARED'], ['unit-testing','required','TRANSFERABLE'], ['java','required','UNKNOWN'], ['typescript','required','UNKNOWN'], ['cobol','required','UNKNOWN'], ['ci-cd','preferred','DECLARED']], ambiguous: ['react'] },
  { role: 'Business Analyst', text: {
    fr: 'Business Analyst\nCompétences obligatoires : SQL, analyse de données, Excel.\nSouhaitable : Power BI, amélioration des processus.',
    en: 'Business Analyst\nRequired: SQL, data analysis, Excel.\nPreferred: PowerBI, process improvement.',
  }, expected: [['sql','required','DECLARED'], ['data-analysis','required','TRANSFERABLE'], ['excel','required','UNKNOWN'], ['power-bi','preferred','UNKNOWN'], ['process-improvement','preferred','TRANSFERABLE']] },
  { role: 'Industrial maintenance technician', text: {
    fr: 'Technicien de maintenance industrielle\nObligatoire : maintenance électrique, automates programmables.\nAtouts : AutoCAD, diagnostic technique.',
    en: 'Industrial maintenance technician\nRequired: electrical maintenance, programmable logic controllers.\nPreferred: AutoCAD, technical troubleshooting.',
  }, expected: [['electrical-maintenance','required','UNKNOWN'], ['plc','required','UNKNOWN'], ['autocad','preferred','UNKNOWN'], ['technical-diagnostics','preferred','TRANSFERABLE']] },
]
