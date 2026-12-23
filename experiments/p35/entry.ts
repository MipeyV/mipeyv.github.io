import { createRetrievalV2 } from '../../knowledge/retrievalV2'
import { createProfileAssistantV2 } from '../../knowledge/assistantV2'
import { createHumanAssistant } from '../../knowledge/human/assistant'
import { humanRecords,humanSources,humanRecordById } from '../../knowledge/human/catalog'
import type { KnowledgeBase } from '../../knowledge/schema'
import records from '../../knowledge/records.json'
import sources from '../../knowledge/sources.json'
export {cases} from './corpus'
export {humanRecordById}
const knowledge={records,sources} as KnowledgeBase
export const search=createRetrievalV2(knowledge)
export const answer=createHumanAssistant(createProfileAssistantV2(search))
export const registry={records:new Map([...knowledge.records.records,...humanRecords].map(record=>[record.id,record])),sources:new Map([...knowledge.sources.sources,...humanSources].map(source=>[source.id,source]))}
