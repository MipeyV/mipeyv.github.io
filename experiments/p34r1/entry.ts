import { createProfileAssistantV2 } from '../../knowledge/assistantV2'
import { createRetrievalV2 } from '../../knowledge/retrievalV2'
import { validateKnowledge } from '../../knowledge/schema'
import type { KnowledgeBase } from '../../knowledge/schema'
import records from '../../knowledge/records.json'
import sources from '../../knowledge/sources.json'
import { cases,expectedSources } from './corpus'
import { cases as historicalCases,expectedSources as historicalSources,probes as historicalProbes } from '../p34/corpus'
import { deterministicClaims } from '../p33/rag'
import { preparePrompt,validateGeneration } from './rag'
validateKnowledge(sources,records)
export const knowledge={records,sources} as KnowledgeBase
export const makeAssistant=()=>createProfileAssistantV2(createRetrievalV2(knowledge))
export const makeRetrieval=()=>createRetrievalV2(knowledge)
export {cases,expectedSources,historicalCases,historicalSources,historicalProbes,preparePrompt,deterministicClaims,validateGeneration}
export {rawView,scoreResponse,aggregate,lexicalMatches} from '../p34/scoring'
