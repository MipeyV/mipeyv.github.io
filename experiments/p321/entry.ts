import { createRetrieval } from '../../knowledge/retrieval'
import { createProfileAssistant } from '../../knowledge/assistant'
import { createRetrievalV2 } from '../../knowledge/retrievalV2'
import { createProfileAssistantV2 } from '../../knowledge/assistantV2'
import { validateKnowledge } from '../../knowledge/schema'
import type { KnowledgeBase } from '../../knowledge/schema'
import records from '../../knowledge/records.json'
import sources from '../../knowledge/sources.json'
export {cases,expectedSources} from './corpus'
export {cases as regressionCases,expectedSources as regressionSources} from '../p34/corpus'
validateKnowledge(sources,records)
export const knowledge={records,sources} as KnowledgeBase
export function engines(){
  const A=createRetrieval(knowledge),B=createRetrievalV2(knowledge)
  return {A:{search:A,answer:createProfileAssistant(A)},B:{search:B,answer:createProfileAssistantV2(B)}}
}
