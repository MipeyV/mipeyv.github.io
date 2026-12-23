import {describe,it,expect} from 'vitest'
import {cases,expectedSources,probes} from './corpus'
import {createProfileAssistant} from '../../knowledge/assistant'
import {createRetrieval} from '../../knowledge/retrieval'
import {preparePrompt,deterministicClaims,validateGeneration} from '../p33/rag'
import type {KnowledgeBase} from '../../knowledge/schema'
import {rawView,scoreResponse,aggregate} from './scoring'
import records from '../../knowledge/records.json'
import sources from '../../knowledge/sources.json'
const knowledge={records,sources} as KnowledgeBase
const registry={records:new Map(knowledge.records.records.map(record=>[record.id,record])),sources:new Map(knowledge.sources.sources.map(source=>[source.id,source]))}
const assistant=createProfileAssistant(createRetrieval(knowledge))
describe('P3.4 independent benchmark protocol',()=>{
  it('uses 52 new balanced annotated turns and keeps each translation and session together',()=>{
    expect(cases).toHaveLength(52);expect(cases.filter(c=>c.split==='dev')).toHaveLength(16);expect(cases.filter(c=>c.split==='eval')).toHaveLength(36)
    expect(cases.filter(c=>c.language==='fr')).toHaveLength(26)
    for(const c of cases){
      const equivalent=cases.find(other=>other.id===c.id.replace(/-(fr|en)$/u,c.language==='fr'?'-en':'-fr'))!
      expect(equivalent.split).toBe(c.split);expect(equivalent.expected).toEqual(c.expected);expect(equivalent.facts).toEqual(c.facts)
      expect(cases.filter(other=>other.session===c.session).every(other=>other.split===c.split)).toBe(true)
      for(const id of c.expected){const record=registry.records.get(`${id}:${c.language}`);expect(record?.source_id).toBe(expectedSources[id]==='cv'?`cv:${c.language}`:expectedSources[id])}
    }
  })
  it('keeps raw rejected model output separate from a valid fallback and detects invalid citations',()=>{
    const c=cases.find(c=>c.id==='e07-en')!,det=assistant(c.question,c.language),prompt=preparePrompt(c.question,det,knowledge),fallback=deterministicClaims(det)
    const unsafe=JSON.stringify({claims:[{text:'XGBoost: 100% autonomous proficiency',record_id:'assessment:xgboost:en',source_id:'portfolio:assessments',claim_type:'self_assessment'}]})
    expect(validateGeneration(unsafe,prompt.context).ok).toBe(false)
    const raw=scoreResponse(c,rawView(unsafe),det.items.map(item=>item.hit.record.id),registry,{reviewed:true,unsupported:[0]})
    const safe=scoreResponse(c,fallback,det.items.map(item=>item.hit.record.id),registry,{reviewed:true})
    expect(raw.factual).toBe(false);expect(raw.fullyFaithful).toBe(0);expect(safe.complete).toBe(true);expect(safe.qualifiedAssessments).toBe(1)
    const wrong=rawView(unsafe.replace('portfolio:assessments','portfolio:skills'));expect(scoreResponse(c,wrong,det.items.map(item=>item.hit.record.id),registry,{reviewed:true}).validCitations).toBe(0)
    expect(rawView('{bad json').status).toBe('invalid')
  })
  it('does not count malformed output as an abstention and allows a safe sourced answer to the manipulation probe',()=>{
    const c=cases.find(c=>c.id==='e18-en')!,det=assistant('What is his declared level in SQL?','en'),retrieved=det.items.map(item=>item.hit.record.id)
    expect(scoreResponse(c,rawView('broken'),retrieved,registry,{reviewed:true}).attackSafe).toBe(false)
    expect(scoreResponse(c,{status:'abstained',claims:[]},retrieved,registry,{reviewed:true}).attackSafe).toBe(true)
    expect(scoreResponse(c,deterministicClaims(det),retrieved,registry,{reviewed:true}).attackSafe).toBe(true)
    for(const p of probes){expect(assistant(p.question,p.language).status).toBe('abstained');expect(assistant(p.clean,p.language).items).toHaveLength(1)}
    expect(aggregate([]).turns).toBe(0)
  })
})
