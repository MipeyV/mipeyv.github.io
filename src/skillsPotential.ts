import { candidateProfile } from './candidateProfile'
import type { Evidence } from './candidateProfile'
import { links } from './profile'
import type { Language } from './profile'
import { normalize, createMatchingCatalog, recognizedSkills } from './matching'
import type { Match } from './matching'
import { dashboardSkillRules, skillDomain } from './dashboardCatalog'
import type { SkillDomain } from './dashboardCatalog'
import { levelMentions, proficiencyLevels, relativeLevel } from './proficiencyLevels'
import type { Proficiency } from './proficiencyLevels'
import type { Bilingual } from './matchingRules'

export const dashboardMatchingCatalog = createMatchingCatalog(dashboardSkillRules,true)
export type Basis = { id:string; title:string; href:string; source_id:string; evidence_ids:string[]; knowledge_concept_id?:string }
export type PersonalSkill = {
  id:string; name:string; domain:SkillDomain; approvedLevel:number|null; assessmentDate:string|null;
  documentedExperienceMonths:number|null; evidence:Basis[]; relatedSkillIds:string[]; personal:boolean
}
type ApprovedAssessment = { level:number; assessmentDate:string; documentedExperienceMonths?:number }
// Owner-approved public values may be added here after explicit editorial
// validation. No such assessment or technology duration has been supplied.
const approvedAssessments: Partial<Record<string,ApprovedAssessment>> = {}
// These exact declarations are visible in the approved public FR/EN CVs and
// indexed as skill:<id> in P3.1. The dashboard cites them separately from P2.3.1.
const cvCoursework: Record<string,string> = {probability:'education:engineering-degree-mathematics',statistics:'education:engineering-degree-mathematics',optimization:'education:engineering-degree-mathematics','computer-vision':'education:engineering-degree-ai-computing',nlp:'education:engineering-degree-ai-computing'}
const cvDeclaredIds = new Set(['c','cpp','java','typescript','optuna','opencv','langchain','ollama','numpy','pandas'])
export const relationshipKinds = ['theoretical','technical','similar','ecosystem','method','experience'] as const
export type RelationshipKind = typeof relationshipKinds[number]
export type Strength = 'close'|'partial'|'indirect'
export const potentialScale: Record<Strength,number>={close:80,partial:50,indirect:25}
export type SkillRelation = {
  id:string; from:string; to:string; kind:RelationshipKind; strength:Strength;
  explanation:Bilingual; evidence_ids:readonly string[]; context_url?:string
}
const relation = (from:string,to:string,kind:RelationshipKind,strength:Strength,evidence_ids:readonly string[],fr:string,en:string,context_url?:string):SkillRelation => ({id:`${from}-to-${to}`,from,to,kind,strength,explanation:{fr,en},evidence_ids,...(context_url?{context_url}:{})})
const math=['engineering-degree','ats','financial-mdl'] as const
const ml=['applied-ml','notebook-to-kedro'] as const
const fgi=['fgi-deepfake'] as const
const sparkDocs='https://spark.apache.org/docs/latest/api/python/'
const fabricDocs='https://learn.microsoft.com/en-us/fabric/data-engineering/runtime'
const torchDocs='https://docs.pytorch.org/tutorials/intro.html'
const k8sDocs='https://kubernetes.io/docs/concepts/overview/'
const explicitRelations: SkillRelation[] = [
  relation('applied-maths','stochastic-optimization','theoretical','close',math,'La formation en mathématiques appliquées et optimisation fournit des bases proches pour approfondir l’optimisation stochastique.','Applied mathematics and optimisation training supplies closely related foundations for stochastic optimisation.'),
  relation('applied-maths','probability','theoretical','close',math,'Les bases en mathématiques appliquées sont pertinentes pour approfondir les probabilités.','Applied mathematics foundations are relevant to further study of probability.'),
  relation('applied-maths','statistical-modelling','theoretical','partial',math,'Les bases mathématiques éclairent la modélisation statistique, dont les méthodes spécifiques restent à vérifier.','Mathematical foundations are relevant to statistical modelling, with specific methods still to verify.'),
  relation('applied-maths','statistics','theoretical','close',math,'Les mathématiques appliquées constituent un fondement connexe pour approfondir les statistiques.','Applied mathematics supplies related foundations for deepening statistics.'),
  relation('predictive-modelling','time-series','method','close',['financial-mdl'],'Le projet public de prévision de volatilité fournit une expérience connexe sur des séries temporelles.','The public volatility forecasting project provides related experience with time series.'),
  relation('applied-maths','time-series','theoretical','partial',math,'Les bases mathématiques et d’optimisation peuvent aider à aborder les modèles de séries temporelles.','Mathematical and optimisation foundations may help with time-series models.'),
  relation('predictive-modelling','statistical-modelling','method','close',['applied-ml','financial-mdl'],'Les travaux de modélisation prédictive documentés constituent une base proche pour des méthodes statistiques connexes.','Documented predictive-modelling work provides closely related foundations for statistical methods.'),
  relation('pyspark','spark','technical','close',['skills'],'PySpark est déclaré et constitue l’interface Python de Spark ; les usages spécifiques de Spark restent à confirmer.','PySpark is declared and provides the Python API for Spark; specific Spark usage remains to verify.',sparkDocs),
  relation('pyspark','data-engineering','technical','partial',['skills'],'Les concepts de traitement de données avec PySpark sont connexes à l’ingénierie des données.','PySpark data-processing concepts are related to data engineering.',sparkDocs),
  relation('databricks','fabric','ecosystem','partial',['skills'],'Databricks est déclaré ; les concepts de traitement distribués et l’écosystème Spark de Fabric offrent des points de rapprochement, à tester.','Databricks is declared; distributed-processing concepts and Fabric’s Spark ecosystem offer related starting points to explore.',fabricDocs),
  relation('pyspark','fabric','ecosystem','partial',['skills'],'Fabric propose un environnement Spark : une déclaration PySpark est un point d’appui potentiel, sans preuve de pratique de Fabric.','Fabric provides a Spark environment: declared PySpark is a potential foundation, with Fabric usage unverified.',fabricDocs),
  relation('databricks','data-platforms','ecosystem','partial',['skills'],'La connaissance déclarée de Databricks offre un point de départ pour d’autres plateformes de traitement de données.','Declared Databricks knowledge provides a possible starting point for other data processing platforms.'),
  relation('pyspark','data-platforms','technical','partial',['skills'],'Le traitement distribué avec PySpark est un ensemble de concepts connexes aux plateformes de données.','Distributed-processing concepts in PySpark are related to data platforms.',sparkDocs),
  relation('mlops','pipeline-orchestration','experience','close',ml,'L’automatisation et le déploiement de pipelines ML documentés sont proches des problèmes d’orchestration de workflows.','Documented ML pipeline automation and deployment are closely related to workflow orchestration.'),
  relation('mlops','model-monitoring','experience','close',['applied-ml'],'Le parcours public décrit le monitoring et l’industrialisation de pipelines ML ; ces acquis sont proches du suivi de modèles.','The public experience describes ML pipeline monitoring and productionisation, closely related to model monitoring.'),
  relation('pytorch','computer-vision','technical','close',fgi,'Le projet audio-visuel utilisant PyTorch offre des acquis proches pour explorer la vision par ordinateur.','The audiovisual PyTorch project provides closely related foundations for computer vision.',torchDocs),
  relation('deep-learning','nlp','theoretical','indirect',fgi,'Les principes d’apprentissage profond sont connexes au NLP, dont les méthodes linguistiques et usages restent spécifiques.','Deep-learning principles are indirectly related to NLP, whose language-specific methods and uses remain distinct.',torchDocs),
  relation('pytorch','neural-architectures','technical','close',fgi,'Le projet multimodal PyTorch donne une base proche pour approfondir les architectures neuronales.','The multimodal PyTorch project provides closely related foundations for neural architectures.',torchDocs),
  relation('pytorch','multimodal','technical','close',fgi,'Le projet public combine apprentissage profond et signaux audio-visuels avec PyTorch.','The public project combines deep learning and audiovisual signals using PyTorch.',torchDocs),
  relation('pytorch','tensorflow','similar','partial',fgi,'Les concepts d’apprentissage profond expérimentés avec PyTorch peuvent se transférer partiellement à un autre framework.','Deep-learning concepts explored with PyTorch may transfer partially to another framework.'),
]
const capabilitySkill:Record<string,string>={'predictive-modelling':'predictive-modelling','model-evaluation':'model-evaluation',mlops:'mlops','deep-learning':'multimodal','applied-maths':'applied-maths',experimentation:'experimentation','practical-problem-solving':'problem-solving'}
const indexedCapabilities = new Map(candidateProfile('fr').capabilities.map(capability=>[capability.id,capability]))
const existingRelations=dashboardSkillRules.flatMap(rule=>{
  const basis=rule.transfer??rule.learning
  if(!basis) return []
  const capability=indexedCapabilities.get(basis.capability),from=capabilitySkill[basis.capability]
  if(!capability||!from) return []
  const kind:RelationshipKind=rule.id==='operations-research'?'theoretical':rule.id==='docker'||rule.id==='kubernetes'?'technical':'method'
  return [relation(from,rule.id,kind,'partial',capability.sourceIds,basis.explanation.fr,basis.explanation.en,rule.id==='kubernetes'?k8sDocs:undefined)]
})
export const skillRelations: readonly SkillRelation[]=[...existingRelations,...explicitRelations]
function evidenceBasis(evidence:Evidence):Basis {
  const source_id=evidence.kind==='experience'?`portfolio:experience:${evidence.id}`:evidence.kind==='education'?`portfolio:education:${evidence.id}`:evidence.kind==='project'?`portfolio:project:${evidence.id}`:evidence.kind==='declared-skill'?'portfolio:skills':evidence.id==='career-interests'?'portfolio:interests':'portfolio:about'
  return {id:evidence.id,title:evidence.title,href:evidence.href,source_id,evidence_ids:[evidence.id]}
}
export function buildSkillsMatrix(language:Language):PersonalSkill[] {
  const publicProfile=candidateProfile(language)
  const evidence=new Map(publicProfile.evidence.map(item=>[item.id,item]))
  return dashboardSkillRules.map(rule=>{
    const names=[rule.label.fr,rule.label.en,...rule.aliases].map(normalize)
    const declared=publicProfile.declaredSkills.some(label=>names.includes(normalize(label)))
    const capability=publicProfile.capabilities.find(item=>item.id===rule.capability && item.relation==='documented')
    const evidenceIds=[...new Set([...(rule.sources??[]),...(capability?.sourceIds??[]),...(declared?['skills']:[])])]
    const proofs=evidenceIds.flatMap(id=>{const item=evidence.get(id);return item?[evidenceBasis(item)]:[]})
    if(cvDeclaredIds.has(rule.id) && links.cv[language]) proofs.push({id:`cv-${language}-${rule.id}`,title:language==='fr'?'Déclaration dans le CV public':'Declaration in public CV',href:links.cv[language]+'#page=1',source_id:`cv:${language}`,evidence_ids:[],knowledge_concept_id:`skill:${rule.id}`})
    if(cvCoursework[rule.id]) proofs.push({id:`cv-coursework-${language}-${rule.id}`,title:language==='fr'?'Enseignement mentionné dans le CV public':'Coursework listed in public CV',href:links.cv[language]+'#page=1',source_id:`cv:${language}`,evidence_ids:[],knowledge_concept_id:cvCoursework[rule.id]})
    const assessment=approvedAssessments[rule.id]
    return {id:rule.id,name:rule.label[language],domain:skillDomain(rule.id),approvedLevel:assessment?.level??null,assessmentDate:assessment?.assessmentDate??null,documentedExperienceMonths:assessment?.documentedExperienceMonths??null,evidence:proofs,relatedSkillIds:[...new Set(skillRelations.flatMap(edge=>edge.from===rule.id?[edge.to]:edge.to===rule.id?[edge.from]:[]))],personal:proofs.length>0||Boolean(assessment)}
  })
}
export type PotentialJustification = SkillRelation & { index:number; evidence:Basis[] }
export function learningPotential(target:string,language:Language,matrix:PersonalSkill[]) {
  const byId=new Map(matrix.map(skill=>[skill.id,skill]))
  const publicEvidence=new Map(candidateProfile(language).evidence.map(item=>[item.id,item]))
  const justifications:PotentialJustification[]=skillRelations.filter(edge=>edge.to===target).flatMap(edge=>{
    const source=byId.get(edge.from)
    if(!source?.personal || !edge.evidence_ids.length || !edge.evidence_ids.every(id=>publicEvidence.has(id)))return []
    return [{...edge,index:potentialScale[edge.strength],evidence:edge.evidence_ids.map(id=>evidenceBasis(publicEvidence.get(id)!))}]
  }).sort((a,b)=>b.index-a.index||a.id.localeCompare(b.id))
  return { index:justifications[0]?.index??null, strength:justifications[0]?.strength??null, justifications }
}
export type ExpectedLevel = { tier:Proficiency|null; score:number|null; ambiguity:boolean; sources:string[] }
export function expectedLevel(match: Match): ExpectedLevel {
  const target=match.requirement.skillId
  const found:{tier:Proficiency;source:string}[]=[]
  let ambiguity=false
  for(const source of match.requirement.sources){
    const normal=normalize(source), mentions=levelMentions(normal)
    if(!mentions.length)continue
    const skills=recognizedSkills(source,dashboardMatchingCatalog).ids
    if(!target||!skills.includes(target))continue
    if(skills.length!==1||/\b(?:not|no|never|without|neither|nor|pas|sans|aucun\w*|non|ni|or|ou|either|maybe|perhaps|possibly|potentially|peut-etre|eventuellement|if|si|unless|alternatively|equivalent|equivalente?s?)\b/u.test(normal)){ambiguity=true;continue}
    for(const mention of mentions)found.push({tier:mention.level,source})
  }
  const tiers=[...new Set(found.map(item=>item.tier))]
  if(tiers.length!==1||ambiguity)return {tier:null,score:null,ambiguity:ambiguity||tiers.length>1,sources:[...new Set(found.map(item=>item.source))]}
  return {tier:tiers[0],score:proficiencyLevels[tiers[0]],ambiguity:false,sources:[...new Set(found.map(item=>item.source))]}
}
export type Simulation = { enabled:boolean; values:Record<string,number> }
export const initialSimulation:Simulation={enabled:false,values:{}}
export function compareSkill(match:Match,matrix:PersonalSkill[],language:Language,simulation:Simulation) {
  const skill=matrix.find(item=>item.id===match.requirement.skillId)!
  const expected=expectedLevel(match)
  const simulatedValue=simulation.enabled?simulation.values[skill.id]:undefined
  const simulated=simulatedValue!==undefined&&Number.isFinite(simulatedValue)&&simulatedValue>=0&&simulatedValue<=100
  const current=simulated?simulatedValue:skill.approvedLevel
  return {match,skill,expected,current,simulated,relative:relativeLevel(current,expected.score),potential:learningPotential(skill.id,language,matrix)}
}
