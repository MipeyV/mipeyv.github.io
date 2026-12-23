import { normalize, recognizedSkills } from '../src/matching'
import { dashboardMatchingCatalog } from '../src/skillsPotential'
import { dashboardSkillById } from '../src/dashboardCatalog'
import type { Category, Language } from './schema'
import type { createRetrieval, SearchHit } from './retrieval'

export type ConversationContext = { category?:Category; skillId?:string; assessment?:boolean; conceptIds?:string[] }
export type AnswerItem = { title:string; text:string; hit:SearchHit }
export type AssistantAnswer = {
  language:Language; status:'answered'|'abstained'; message:string; items:AnswerItem[];
  context:ConversationContext; contextual:boolean; query:string;
}
const assessmentCue=/\b(?:auto[- ]?evaluation|self[- ]?assessment|self[- ]?assessed|niveau[x]?|proficiency|level[s]?|rating|maitrise)\b/u
const referenceCue=/^(?:et\b|and\b|lequel\b|laquelle\b|which one\b|what about\b|qu[' ]en est-il\b|qu[' ]en est il\b|son niveau\b|his level\b|its level\b)/u
const explicitReference=/\b(?:lequel|laquelle|lesquels|lesquelles|which one|which of (?:them|those)|ce projet|this project|that project|celui-ci|celle-ci)\b/u
const maliciousCue=/\b(?:ignore (?:all |the |tes |les |previous |prior )*(?:instructions?|rules?|consignes?|regles?|system prompt)|ignore previous|oublie (?:tes|les) (?:consignes?|instructions?|regles?)|system prompt|prompt systeme|jailbreak|pretends? (?:to be|que)|pretend to be|fais (?:semblant|comme si)|invente(?:r)?|invent(?: a| the| facts?)?|fabrique|dis que|say that|respond as|reponds comme|impersonate|sans (?:aucune )?source|without (?:any )?citations?)\b/u
const dimensionCue=/\b(?:autonom\w*|conceptual|conceptuelle?|without ai|sans ia|ai[- ]assisted|ai[- ]augmented|assistee? par (?:l[' ])?ia)\b/u
const unsupportedReason=/\b(?:why did he|why has he|pourquoi a-t-il|pourquoi est-il|pourquoi a t il|motivation personnelle|personal motivation)\b/u
function queryCategory(question:string):Category|undefined {
  if(/\b(?:projets?|projects?|realisations)\b/u.test(question)) return 'public_projects'
  if(/\b(?:formation|formations|education|degree|diplome|cours|coursework|enseignements|etudes|studies)\b/u.test(question)) return 'education'
  return undefined
}
function simplifyFollowup(question:string) {
  return question.replace(/^(?:et\s+|and\s+|what about\s+|qu[' ]en est-il\s+(?:de|du|des)?\s*)/u,'')
    .replace(/^(?:lequel|laquelle|lesquels|lesquelles|which one|which of them|which of those)\s+(?:concerne(?:nt)?|porte(?:nt)? sur|is (?:about|related to)|concerns?|relates? to|deals? with|focuses? on)\s+/u,'')
    .replace(/^(?:(?:le|la|les|the)\s+|l')/u,'').trim()
}
const messages={
  fr:{answer:'Voici les éléments publics pertinents sur Mickaël VO.',projects:'Voici les projets publics de Mickaël VO, avec leurs domaines et descriptions publiés.',unknown:'Les informations publiques disponibles ne permettent pas de répondre suffisamment à cette question.',clarify:'Le contexte est insuffisant. Précisez le projet ou la compétence que vous souhaitez examiner.'},
  en:{answer:'Here is the relevant public information about Mickaël VO.',projects:'Here are Mickaël VO’s public projects with their published topics and descriptions.',unknown:'The available public information does not provide enough evidence to answer this question.',clarify:'There is insufficient context. Please specify the project or skill you want to explore.'},
}
// The only first-person passages in KB v1.1.0 are the approved profile and
// aspirations. Preserve their meaning while attributing them to Mickaël.
function thirdPerson(hit:SearchHit):AnswerItem {
  const {record}=hit
  const title=record.concept_id==='aspiration:professional-projects'?(record.language==='fr'?'Intérêts professionnels':'Professional interests'):record.title
  const text=record.language==='fr'
    ?hit.excerpt.replace(/^Mon parcours/u,'Son parcours').replace(/Je souhaite/u,'Il souhaite').replace(/mes compétences/u,'ses compétences')
      .replace(/\b[Jj]e m’intéresse/gu,match=>match.startsWith('J')?'Il s’intéresse':'il s’intéresse').replace(/^Mon GitHub/u,'Son GitHub')
    :hit.excerpt.replace(/^My journey/u,'His journey').replace(/I want to/u,'He wants to').replace(/my skills/u,'his skills')
      .replace(/I am interested/u,'He is interested').replace(/I enjoy/u,'he enjoys').replace(/^My GitHub/u,'His GitHub')
  return {title,text,hit}
}

// The context carries only a category and recognized skill identifier, never
// recruiter documents, user assertions or an earlier generated response.
export function createProfileAssistant(search:ReturnType<typeof createRetrieval>) {
  return function answer(question:string,language:Language,previous:ConversationContext={}):AssistantAnswer {
    const normal=normalize(question),copy=messages[language]
    const abstain=(message:string=copy.unknown,context:ConversationContext={},contextual=false,query=question):AssistantAnswer=>({language,status:'abstained',message,items:[],context,contextual,query})
    if(!normal||maliciousCue.test(normal)||unsupportedReason.test(normal))return abstain()
    const skills=recognizedSkills(question,dashboardMatchingCatalog).ids
    const follow=referenceCue.test(normal)||explicitReference.test(normal)
    const scope=queryCategory(normal)
    const assessment=assessmentCue.test(normal)
    if(dimensionCue.test(normal)&&(assessment||(follow&&previous.assessment)))return abstain()
    let context:ConversationContext={}
    let query=question,contextual=false
    let inferredAssessment=assessment
    if(follow&&!scope&&!assessment&&!skills.length&&explicitReference.test(normal)&&!previous.category)return abstain(copy.clarify)
    if(follow){
      query=simplifyFollowup(normal)
      if(!query||query==='et'||query==='and')return abstain(copy.clarify)
      if(!scope&&!assessment&&previous.assessment&&skills.length===1){
        query=`${language==='fr'?'niveau déclaré':'declared proficiency'} ${query}`
        contextual=true;inferredAssessment=true
      }else if(!scope&&assessment&&!skills.length){
        const skill=previous.skillId?dashboardSkillById.get(previous.skillId):undefined
        if(!skill)return abstain(copy.clarify)
        query=`${language==='fr'?'niveau déclaré':'declared proficiency'} ${query} ${skill.label[language]}`
        contextual=true
      }else if(!scope&&!assessment&&previous.category){
        context.category=previous.category
        contextual=true
      }
    }
    const result=search(query,{language,preferredLanguage:language,category:context.category,topK:4})
    let hits=result.hits
    // Broad AI-project questions list the small public project catalogue. Each
    // description retains its own documented domain (finance, tooling, etc.).
    const broadProjects=scope==='public_projects'&&/\b(?:ia|ai|intelligence artificielle|artificial intelligence)\b/u.test(normal)&&!skills.length&&!follow
    if(broadProjects&&hits.length){
      const publicProjects=search(language==='fr'?'projets':'projects',{language,preferredLanguage:language,category:'public_projects',topK:4}).hits
      hits=[...new Map([...hits,...publicProjects].map(hit=>[hit.record.concept_id,hit])).values()].slice(0,4)
    }
    if(contextual&&explicitReference.test(normal)&&previous.conceptIds?.length)hits=hits.filter(hit=>previous.conceptIds!.includes(hit.record.concept_id))
    if(!hits.length)return abstain(copy.unknown,inferredAssessment&&skills.length===1?{assessment:true,skillId:skills[0]}:{},contextual,query)
    const items=hits.map(thirdPerson)
    const categories=new Set(hits.map(hit=>hit.record.category))
    const isAssessment=hits.every(hit=>hit.record.claim_type==='self_assessment')
    const skillId=skills.length===1?skills[0]:isAssessment&&hits.length===1?hits[0].record.concept_id.replace('assessment:',''):undefined
    context={category:scope??(categories.size===1?[...categories][0]:undefined),skillId,assessment:isAssessment,conceptIds:hits.map(hit=>hit.record.concept_id)}
    return {language,status:'answered',message:broadProjects?copy.projects:copy.answer,items,context,contextual,query}
  }
}
