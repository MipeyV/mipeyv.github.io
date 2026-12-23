import type { AssistantAnswer } from '../../knowledge/assistant'
import type { KnowledgeBase } from '../../knowledge/schema'
import { preparePrompt as prepareHistoricalPrompt,validateGeneration as validateHistoricalGeneration } from '../p33/rag'
import type { ContextRecord, Prompt } from '../p33/rag'

export function preparePrompt(question:string,answer:AssistantAnswer,knowledge:KnowledgeBase):Prompt {
  const prompt=prepareHistoricalPrompt(question,answer,knowledge)
  // One claim can combine several facts from one record; citations always
  // retain a one-to-one relationship with a source. The UI can join claims.
  prompt.messages[0].content+= ' Answer the requested attribute directly using the factual passage, not only its title or a single keyword. When asked for a list or several activities, cover the relevant enumeration in one concise sentence. Name the project or skill so the answer is understandable without the citation. Use one compact sentence per relevant record and preserve qualifications, comparisons and scope. For multiple requested subjects, include all supported subjects in distinct claims. Do not duplicate the same record or repeat facts already stated. For a self_assessment, copy the exact supplied assessment passage verbatim as one claim, including the unprovided dimensions. If a capability is described as transferable or declared, retain that qualifier. Do not infer learning speed, objective mastery, a future outcome or a completion date from interests, dates, declarations or evidence of related work. An increase in error is an increase, even when feature count is reduced.'
  return prompt
}
const canonical=(text:string)=>text.normalize('NFC').replace(/\s+/gu,' ').trim()
export function validateGeneration(raw:string,context:ContextRecord[]){
  const validation=validateHistoricalGeneration(raw,context)
  if(!validation.ok)return validation
  const ids=new Set<string>()
  for(const claim of validation.value.claims){
    if(ids.has(claim.record_id))return {ok:false as const,reason:'duplicate-record'}
    ids.add(claim.record_id)
    const record=context.find(item=>item.record_id===claim.record_id)!
    // Historical validation checks schema, source/type, allowed numbers and
    // qualification. Exact copy additionally protects the approved assessment
    // value and all uncalibrated dimensions against semantic inversion.
    if(record.claim_type==='self_assessment'&&canonical(claim.text)!==canonical(record.passage))return {ok:false as const,reason:'altered-self-assessment'}
  }
  return validation
}
