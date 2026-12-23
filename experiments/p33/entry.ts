import { createProfileAssistant } from '../../knowledge/assistant'
import { createRetrieval } from '../../knowledge/retrieval'
import { validateKnowledge } from '../../knowledge/schema'
import type { KnowledgeBase } from '../../knowledge/schema'
import records from '../../knowledge/records.json'
import sources from '../../knowledge/sources.json'
export { cases } from './corpus'
export { runRag, deterministicClaims, preparePrompt, validateGeneration } from './rag'
validateKnowledge(sources,records)
export const knowledge={records,sources} as KnowledgeBase
export const makeAssistant=()=>createProfileAssistant(createRetrieval(knowledge))
