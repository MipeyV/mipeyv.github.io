import { dashboardSkillRules, skillDomain } from '../src/dashboardCatalog'
import { normalize } from '../src/matching'
import type { Category, Language, KnowledgeBase, RecordEntry } from './schema'
import type { RetrievalOptions, SearchHit, SearchResult } from './retrieval'
import { analyzeQuery, normalizedTerms, skillToken } from './queryV2'
import type { QueryPlan } from './queryV2'

export const RETRIEVAL_VERSION='2.0.0' // P3.2.1; historical retrieval.ts stays frozen.
export type RetrievalV2Options=RetrievalOptions & { scopeConceptIds?:readonly string[] }
export type RetrievalV2Result=SearchResult & { reason?:QueryPlan['block']|'insufficient-coverage' }
type Document={records:Map<Language,RecordEntry>;title:Set<string>;counts:Map<string,number>;length:number}
const categories:Partial<Record<Category,string>>={public_projects:'project',experience:'experience',education:'education',technical_skills:'skill',transferable_skills:'skill',professional_profile:'profile',interests:'interest',professional_aspirations:'aspiration'}
function indexTerms(record:RecordEntry) {
  const title=normalizedTerms(record.title),content=normalizedTerms(record.content)
  const skillId=record.concept_id.match(/^(?:skill|assessment|transferable):(.+)$/u)?.[1]
  if(skillId&&dashboardSkillRules.some(rule=>rule.id===skillId)){
    title.push(skillToken(skillId))
    if(skillDomain(skillId)==='mathematics'&&!title.includes('mathematics'))content.push('mathematics')
  }
  const group=categories[record.category]
  if(group)content.push(group)
  // Category-level signals come from audited record titles, IDs, and text only.
  if(record.concept_id==='interest:professional')content.push('professional_interest')
  if(record.concept_id==='interest:hobbies')content.push('hobby')
  if(record.concept_id==='interest:community-engagement')content.push('volunteering')
  if(record.concept_id==='profile:languages')content.push('language')
  if(record.concept_id==='profile:professional-links')content.push('profile')
  return {title,content}
}
function countTerms(terms:string[]){const result=new Map<string,number>();for(const term of terms)result.set(term,(result.get(term)??0)+1);return result}
const isSkillClaim=(record:RecordEntry)=>['declared_skill','documented_capability','transferable_capability'].includes(record.claim_type)
const skillConcept=(id:string)=>id.replace(/^(skill|assessment):/u,'')
const exactDuration=(record:RecordEntry)=>/\b\d+\s*(?:mois|months?|semaines?|weeks?)\b/u.test(normalize(record.content))
const measuredResult=(record:RecordEntry)=>/\b(?:rmse|precision|accuracy|recall|f1.score|erreur)\b/u.test(normalize(record.content))&&/\d/u.test(record.content)
function allowed(record:RecordEntry,doc:Document,plan:QueryPlan,options:RetrievalV2Options){
  if(options.category&&record.category!==options.category)return false
  if(plan.category&&record.category!==plan.category)return false
  if(options.scopeConceptIds&&!options.scopeConceptIds.includes(record.concept_id))return false
  if(plan.intent==='assessment')return record.claim_type==='self_assessment'&&plan.skills.includes(skillConcept(record.concept_id))
  if(record.claim_type==='self_assessment')return false
  switch(plan.intent){
    case 'languages':return record.concept_id==='profile:languages'
    case 'links':return record.concept_id==='profile:professional-links'
    case 'profile':return record.concept_id==='profile:introduction'||record.concept_id==='profile:public-cv'
    case 'employer':return record.category==='experience'&&(!plan.terms.includes('apprenticeship')||doc.counts.has('apprenticeship'))&&(!plan.terms.includes('internship')||doc.counts.has('internship'))
    case 'duration':return record.category==='experience'&&exactDuration(record)
    case 'rank':return record.category==='education'&&doc.counts.has('rank')
    case 'institution':return record.category==='education'&&record.claim_type!=='cv_statement'
    case 'coursework':return record.category==='education'&&record.claim_type==='cv_statement'
    case 'results':return record.category==='public_projects'&&measuredResult(record)
    case 'experience':return record.category==='experience'||record.category==='public_projects'||record.claim_type==='documented_capability'||record.claim_type==='transferable_capability'
    case 'skills':case 'evidence':return ['technical_skills','transferable_skills','education','public_projects','experience'].includes(record.category)&&(!isSkillClaim(record)||!plan.skills.length||plan.skills.some(id=>doc.title.has(skillToken(id)))||plan.terms.includes('mathematics'))
    case 'tools':return record.category==='public_projects'
    case 'interests':{
      if(plan.terms.includes('professional_interest'))return record.concept_id==='interest:professional'
      if(plan.terms.includes('hobby')||plan.terms.includes('volunteering'))return (plan.terms.includes('hobby')&&record.concept_id==='interest:hobbies')||(plan.terms.includes('volunteering')&&record.concept_id==='interest:community-engagement')
      return record.category==='interests'
    }
    case 'aspirations':return record.category==='professional_aspirations'&&(!plan.terms.includes('project')||record.concept_id==='aspiration:professional-projects')
    default:return true
  }
}

// BM25 (k1=1.2, b=0.75) with one bilingual document per public concept.
// Title/body frequency uses the maximum over translations. Query intent gates
// which records are eligible; the coverage thresholds preserve the v1 ratios.
export function createRetrievalV2(knowledge:KnowledgeBase) {
  const sources=new Map(knowledge.sources.sources.map(source=>[source.id,source]))
  const documentsById=new Map<string,Document>()
  for(const record of knowledge.records.records){
    const source=sources.get(record.source_id)
    if(record.publication_status!=='approved_public'||source?.publication_status!=='approved_public'||record.source_url!==source.url||!record.source_locator||!record.content||!record.title)continue
    const doc:Document=documentsById.get(record.concept_id)??{records:new Map(),title:new Set(),counts:new Map(),length:0}
    doc.records.set(record.language,record)
    const {title,content}=indexTerms(record)
    for(const term of title)doc.title.add(term)
    for(const [term,n] of countTerms([...title,...title,...content]))doc.counts.set(term,Math.max(doc.counts.get(term)??0,n))
    documentsById.set(record.concept_id,doc)
  }
  const documents=[...documentsById.values()],df=new Map<string,number>()
  for(const doc of documents){
    doc.length=[...doc.counts.values()].reduce((sum,n)=>sum+n,0)
    for(const term of doc.counts.keys())df.set(term,(df.get(term)??0)+1)
  }
  const averageLength=documents.reduce((sum,doc)=>sum+doc.length,0)/Math.max(documents.length,1)
  const idf=(term:string)=>Math.log(1+(documents.length-(df.get(term)??0)+0.5)/((df.get(term)??0)+0.5))
  const insufficient=(reason:RetrievalV2Result['reason']='insufficient-coverage'):RetrievalV2Result=>({hits:[],abstention:'insufficient',reason})
  function recordFor(doc:Document,options:RetrievalV2Options){return doc.records.get(options.language==='all'?options.preferredLanguage:options.language)??(options.language==='all'?[...doc.records.values()][0]:undefined)}
  return function search(question:string,options:RetrievalV2Options):RetrievalV2Result {
    const plan=analyzeQuery(question)
    if(!plan.normal)return {hits:[],abstention:'empty'}
    if(plan.block)return insufficient(plan.block)
    if(!plan.terms.length&&!(options.scopeConceptIds?.length&&['tools','duration'].includes(plan.intent)))return insufficient()
    if(plan.intent==='assessment'&&!plan.skills.length)return insufficient('ambiguous')
    if(plan.intent==='duration'&&!plan.anchors.length&&!options.scopeConceptIds?.length)return insufficient('ambiguous')
    if((plan.reference||plan.follow&&plan.intent==='skills'&&plan.terms.length===plan.skills.length)&&!options.scopeConceptIds?.length)return insufficient('ambiguous')
    const known=plan.anchors.filter(term=>df.has(term))
    if(plan.anchors.length&&(!known.length||known.length/plan.anchors.length<0.6))return insufficient()
    // Precise attributes should never be answered on unrelated partial subject
    // overlap. Intent/flexion tokens have already been excluded from anchors.
    if(['assessment','duration','employer','results'].includes(plan.intent)&&known.length!==plan.anchors.length)return insufficient()
    if(plan.intent==='general'&&!plan.anchors.length)return insufficient('ambiguous')
    const candidates:{doc:Document;hit:SearchHit}[]=[]
    for(const doc of documents){
      const record=recordFor(doc,options)
      if(!record||!allowed(record,doc,plan,options))continue
      const matched=known.filter(term=>doc.counts.has(term))
      // Multiple explicit skill/project subjects may be covered by separate
      // records. For other questions retain the original per-hit overlap gate.
      const multiSubject=plan.skills.length>1||known.filter(term=>term.startsWith('project_')).length>1
      if(known.length&&(!matched.length||(!multiSubject&&matched.length/known.length<0.5)))continue
      let score=0
      for(const term of plan.terms){
        const frequency=doc.counts.get(term)??0
        if(!frequency)continue
        score+=idf(term)*(frequency*2.2)/(frequency+1.2*(0.25+0.75*doc.length/averageLength))
        if(doc.title.has(term))score+=0.7*idf(term)
      }
      if(record.claim_type==='documented_capability'&&plan.intent==='evidence')score+=2
      if(plan.intent==='experience'&&record.category==='experience')score+=1
      if((plan.intent==='skills'||plan.intent==='assessment')&&plan.skills.some(id=>doc.title.has(skillToken(id))))score+=2
      if(!known.length)score+=1
      candidates.push({doc,hit:{record,excerpt:record.content,source:sources.get(record.source_id)!,score}})
    }
    candidates.sort((a,b)=>b.hit.score-a.hit.score||a.hit.record.concept_id.localeCompare(b.hit.record.concept_id))
    if(!candidates.length)return insufficient()
    const topK=Math.min(20,Math.max(1,Math.floor(options.topK??5)))
    // Prefer a directly documented declaration/capability for a named skill.
    // Combine all named skills when the question enumerates more than one.
    let chosen=candidates.filter(item=>item.hit.score>=candidates[0].hit.score*0.25)
    if(plan.intent==='assessment'){
      chosen=plan.skills.flatMap(id=>candidates.filter(item=>item.hit.record.concept_id===`assessment:${id}`))
      if(chosen.length!==plan.skills.length||chosen.length>topK)return insufficient()
    }else if(plan.intent==='skills'&&plan.skills.length){
      const direct=plan.skills.flatMap(id=>candidates.filter(item=>isSkillClaim(item.hit.record)&&item.doc.title.has(skillToken(id))))
      if(plan.skills.every(id=>direct.some(item=>item.doc.title.has(skillToken(id)))))chosen=[...new Map(direct.map(item=>[item.hit.record.concept_id,item])).values()]
    }else if(plan.intent==='evidence'&&plan.skills.length){
      const direct=candidates.filter(item=>isSkillClaim(item.hit.record)&&plan.skills.some(id=>item.doc.title.has(skillToken(id))))
      if(direct.length){
        chosen=[...direct]
        // evidence_ids are approved links to specific portfolio records; add
        // only those records requested by an explicit documentary evidence query.
        for(const item of direct)for(const evidenceId of item.hit.record.evidence_ids){
          for(const prefix of ['experience','project','education']){
            const doc=documentsById.get(`${prefix}:${evidenceId}`),record=doc&&recordFor(doc,options)
            if(doc&&record&&(!options.category||record.category===options.category)&&(!options.scopeConceptIds||options.scopeConceptIds.includes(record.concept_id)))chosen.push({doc,hit:{record,excerpt:record.content,source:sources.get(record.source_id)!,score:item.hit.score*0.25}})
          }
        }
        chosen=[...new Map(chosen.map(item=>[item.hit.record.concept_id,item])).values()]
      }
    }
    chosen=chosen.slice(0,topK)
    if(!chosen.length)return insufficient()
    if(plan.skills.length>1&&!plan.skills.every(id=>chosen.some(item=>item.doc.counts.has(skillToken(id)))))return insufficient()
    if(known.some(term=>!chosen.some(item=>item.doc.counts.has(term))))return insufficient()
    return {hits:chosen.map(item=>item.hit),abstention:null}
  }
}
