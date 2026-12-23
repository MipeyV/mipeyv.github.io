import { dashboardSkillById } from '../src/dashboardCatalog'
import type { Language } from './schema'
import type { AssistantAnswer, AnswerItem, ConversationContext } from './assistant'
import type { SearchHit } from './retrieval'
import type { createRetrievalV2 } from './retrievalV2'
import { analyzeQuery } from './queryV2'

const messages={
  fr:{answer:'Voici les éléments publics pertinents sur Mickaël VO.',projects:'Voici les projets publics de Mickaël VO, avec leurs domaines et descriptions publiés.',unknown:'Les informations publiques disponibles ne permettent pas de répondre suffisamment à cette question.',clarify:'Le contexte est insuffisant. Précisez le projet ou la compétence que vous souhaitez examiner.',dimension:'Les niveaux de maîtrise conceptuelle, d’autonomie sans IA et d’ingénierie assistée par IA ne sont pas renseignés. Les niveaux approuvés correspondent à des autoévaluations opérationnelles avec assistance IA possible.'},
  en:{answer:'Here is the relevant public information about Mickaël VO.',projects:'Here are Mickaël VO’s public projects with their published topics and descriptions.',unknown:'The available public information does not provide enough evidence to answer this question.',clarify:'There is insufficient context. Please specify the project or skill you want to explore.',dimension:'Conceptual proficiency, autonomy without AI and AI-assisted engineering proficiency are unprovided. The approved levels are operational self-assessments with possible AI assistance.'},
}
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
function simplify(question:string) {
  return question.replace(/^(?:et\s+|and\s+|what about\s+|qu[' ]en est-il\s+(?:de|du|des)?\s*)/u,'')
    .replace(/^(?:lequel|laquelle|lesquels|lesquelles|which one|which of them|which of those)\s+(?:concerne(?:nt)?|porte(?:nt)? sur|is (?:about|related to)|concerns?|relates? to|deals? with|focuses? on)\s+/u,'')
    .replace(/\b(?:pour ce projet|for (?:this|that) project|ce projet|this project|that project|ce stage|that internship|this internship)\b/gu,' ')
    .replace(/^(?:(?:le|la|les|the)\s+|l')/u,'').trim()
}

// Only the documented concept IDs, category and a uniquely identified skill
// are carried in session context. Never reuse recruiter documents or assertions.
export function createProfileAssistantV2(search:ReturnType<typeof createRetrievalV2>) {
  return function answer(question:string,language:Language,previous:ConversationContext={}):AssistantAnswer {
    const copy=messages[language],plan=analyzeQuery(question)
    const abstain=(message:string=copy.unknown,context:ConversationContext={},contextual=false,query=question):AssistantAnswer=>({language,status:'abstained',message,items:[],context,contextual,query})
    if(plan.block==='dimension')return abstain(copy.dimension)
    if(plan.block||!plan.normal)return abstain()
    let query=question,contextual=false,category:ConversationContext['category'],scopeConceptIds:string[]|undefined
    if(plan.follow){
      const simplified=simplify(plan.normal)
      if(!simplified||/^(?:et|and|lequel|laquelle|which one)\??$/u.test(simplified))return abstain(copy.clarify)
      if((plan.reference||plan.intent==='skills'&&plan.terms.length===plan.skills.length&&!previous.assessment)&&!previous.conceptIds?.length)return abstain(copy.clarify)
      query=simplified
      if(previous.assessment&&plan.skills.length&&['general','skills','assessment'].includes(plan.intent)){
        query=`${language==='fr'?'niveau déclaré':'declared proficiency'} ${query}`;contextual=true
      }else if(plan.intent==='assessment'&&!plan.skills.length){
        const skill=previous.skillId?dashboardSkillById.get(previous.skillId):undefined
        if(!skill)return abstain(copy.clarify)
        query=`${language==='fr'?'niveau déclaré':'declared proficiency'} ${query} ${skill.label[language]}`;contextual=true
      }else if(plan.reference&&previous.conceptIds?.length){
        if(/\b(?:ce projet|that project|this project|ce stage|that internship|this internship)\b/u.test(plan.normal)&&previous.conceptIds.length!==1)return abstain(copy.clarify)
        scopeConceptIds=previous.conceptIds;category=previous.category;contextual=true
      }else if(previous.category&&['general','tools','duration'].includes(plan.intent)){
        category=previous.category;contextual=true
        if(['tools','duration'].includes(plan.intent)&&!plan.anchors.length){if(previous.conceptIds?.length!==1)return abstain(copy.clarify);scopeConceptIds=previous.conceptIds}
      }
    }
    const resolved=analyzeQuery(query)
    if(resolved.block==='dimension')return abstain(copy.dimension,{},contextual,query)
    if(resolved.block)return abstain(copy.unknown,{},contextual,query)
    const broadProjects=plan.intent==='projects'&&/\b(?:ia|ai|intelligence artificielle|artificial intelligence)\b/u.test(plan.normal)&&!plan.skills.length&&!plan.follow&&plan.anchors.every(term=>term==='ai')
    let result=search(query,{language,preferredLanguage:language,category,scopeConceptIds,topK:5})
    if(broadProjects&&result.hits.length){
      const publicProjects=search(language==='fr'?'projets publics':'public projects',{language,preferredLanguage:language,category:'public_projects',topK:4}).hits
      result={...result,hits:[...new Map([...result.hits,...publicProjects].map(hit=>[hit.record.concept_id,hit])).values()].slice(0,4)}
    }
    if(!result.hits.length){const context=resolved.intent==='assessment'&&resolved.skills.length===1?{assessment:true,skillId:resolved.skills[0]}:{};return abstain(result.reason==='dimension'?copy.dimension:copy.unknown,context,contextual,query)}
    const categories=new Set(result.hits.map(hit=>hit.record.category)),assessment=result.hits.every(hit=>hit.record.claim_type==='self_assessment')
    const context:ConversationContext={category:resolved.category??(categories.size===1?[...categories][0]:undefined),skillId:resolved.skills.length===1?resolved.skills[0]:undefined,assessment,conceptIds:result.hits.map(hit=>hit.record.concept_id)}
    return {language,status:'answered',message:broadProjects?copy.projects:copy.answer,items:result.hits.map(thirdPerson),context,contextual,query}
  }
}
