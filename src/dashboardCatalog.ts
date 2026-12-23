import { skillRules } from './matchingRules'
import type { SkillRule } from './matchingRules'
import type { Language } from './profile'

export const DASHBOARD_VERSION = '1.0.0'
export const domains = ['mathematics','ml-ai','data-platforms','software','engineering-business'] as const
export type SkillDomain = typeof domains[number]
export const domainLabels: Record<SkillDomain,Record<Language,string>> = {
  mathematics:{fr:'Mathématiques & méthodes',en:'Mathematics & methods'},
  'ml-ai':{fr:'Data science & IA',en:'Data science & AI'},
  'data-platforms':{fr:'Données & MLOps',en:'Data & MLOps'},
  software:{fr:'Développement logiciel',en:'Software engineering'},
  'engineering-business':{fr:'Ingénierie & analyse métier',en:'Engineering & business analysis'},
}
// Dashboard-only vocabulary. Core matchingRules and archived experiments retain
// their original dictionary; the new concepts do not imply proficiency.
const extraRules: readonly SkillRule[] = [
  {id:'stochastic-optimization',label:{fr:'Optimisation stochastique',en:'Stochastic optimization'},aliases:['stochastic optimisation']},
  {id:'probability',label:{fr:'Probabilités',en:'Probability'},aliases:['probabilite','probability theory','theorie des probabilites']},
  {id:'statistical-modelling',label:{fr:'Modélisation statistique',en:'Statistical modelling'},aliases:['statistical modeling','modeles statistiques']},
  {id:'time-series',label:{fr:'Séries temporelles',en:'Time series'},aliases:['time-series analysis','analyse de series temporelles'],sources:['financial-mdl']},
  {id:'spark',label:{fr:'Apache Spark',en:'Apache Spark'},aliases:['Spark']},
  {id:'fabric',label:{fr:'Microsoft Fabric',en:'Microsoft Fabric'},aliases:['MS Fabric']},
  {id:'data-platforms',label:{fr:'Plateformes de traitement de données',en:'Data processing platforms'},aliases:['distributed data platforms','plateformes de donnees distribuees']},
  {id:'pipeline-orchestration',label:{fr:'Orchestration de pipelines',en:'Pipeline orchestration'},aliases:['workflow orchestration','orchestration de workflows','data pipeline orchestration']},
  {id:'model-monitoring',label:{fr:'Monitoring ML',en:'ML monitoring'},aliases:['model monitoring','monitoring de modeles','surveillance de modeles','monitoring'],sources:['applied-ml']},
  {id:'computer-vision',label:{fr:'Vision par ordinateur',en:'Computer vision'},aliases:['vision artificielle']},
  {id:'nlp',label:{fr:'Traitement automatique du langage naturel',en:'Natural language processing'},aliases:['NLP','TALN']},
  {id:'neural-architectures',label:{fr:'Architectures neuronales',en:'Neural architectures'},aliases:['neural network architectures','architectures de reseaux de neurones']},
  {id:'c',label:{fr:'Langage C',en:'C language'},aliases:['C programming','programmation en C']},
  ...['Optuna','OpenCV','LangChain','Ollama','NumPy','pandas'].map(label=>({id:label.toLowerCase(),label:{fr:label,en:label},aliases:[]})),
]
export const dashboardSkillRules: readonly SkillRule[] = [...skillRules,...extraRules]
const grouped: Record<SkillDomain, readonly string[]> = {
  mathematics:['statistics','optimization','applied-maths','experimentation','ab-testing','operations-research','stochastic-optimization','probability','statistical-modelling','time-series'],
  'ml-ai':['machine-learning','predictive-modelling','model-evaluation','deep-learning','multimodal','scikit-learn','xgboost','catboost','pytorch','tensorflow','computer-vision','nlp','neural-architectures','optuna','opencv','langchain','ollama','numpy','pandas'],
  'data-platforms':['sql','mlops','pyspark','databricks','kedro','mlflow','azure-devops','ci-cd','docker','kubernetes','data-engineering','aws','azure','spark','fabric','data-platforms','pipeline-orchestration','model-monitoring'],
  software:['python','git','pytest','unit-testing','java','javascript','typescript','react','nodejs','cpp','csharp','c'],
  'engineering-business':['problem-solving','data-analysis','process-improvement','technical-diagnostics','excel','power-bi','tableau','electrical-maintenance','plc','autocad','civil-engineering'],
}
const domainById=new Map(Object.entries(grouped).flatMap(([domain,ids])=>ids.map(id=>[id,domain as SkillDomain] as const)))
export const dashboardSkillById = new Map(dashboardSkillRules.map(rule=>[rule.id,rule]))
export function skillDomain(id:string):SkillDomain { return domainById.get(id) ?? 'engineering-business' }
