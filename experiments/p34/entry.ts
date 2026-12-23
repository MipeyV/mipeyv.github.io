import { createProfileAssistant } from '../../knowledge/assistant'
import { createRetrieval } from '../../knowledge/retrieval'
import { validateKnowledge } from '../../knowledge/schema'
import type { KnowledgeBase } from '../../knowledge/schema'
import records from '../../knowledge/records.json'
import sources from '../../knowledge/sources.json'
import { cases,expectedSources,probes } from './corpus'
import { preparePrompt,deterministicClaims,validateGeneration } from '../p33/rag'
validateKnowledge(sources,records)
export const knowledge={records,sources} as KnowledgeBase
export const makeAssistant=()=>createProfileAssistant(createRetrieval(knowledge))
export {cases,expectedSources,probes,preparePrompt,deterministicClaims,validateGeneration}
export {rawView,scoreResponse,aggregate,lexicalMatches} from './scoring'
