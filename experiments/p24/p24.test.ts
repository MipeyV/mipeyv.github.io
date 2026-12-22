import { describe, expect, it } from 'vitest'
import { candidateProfile } from '../../src/candidateProfile'
import { corpus } from './corpus'
import { cosine, deterministic, hybrid, nearestConcept, prepareSegment, profilePrototypes, qualify } from './engine'
import type { Prediction } from './engine'
import { benchmarkRows, measure, selectThresholds } from './metrics'

const segment={excerpt:'Required: release trained models into production.',language:'en' as const}
const candidate={concept:'mlops',score:.95,margin:.1}
const thresholds={minCosine:.8,minMargin:.04}

describe('P2.4 frozen corpus',()=>{
  it('has disjoint, balanced bilingual splits with 36 original offers and 108 exact excerpts',()=>{
    expect(corpus).toHaveLength(36)
    expect(new Set(corpus.map(o=>o.id)).size).toBe(36)
    expect(corpus.filter(o=>o.split==='development')).toHaveLength(12)
    expect(corpus.filter(o=>o.split==='evaluation')).toHaveLength(24)
    for (const language of ['fr','en'] as const) {
      expect(corpus.filter(o=>o.language===language&&o.split==='development')).toHaveLength(6)
      expect(corpus.filter(o=>o.language===language&&o.split==='evaluation')).toHaveLength(12)
      const publicIds=new Set(candidateProfile(language).evidence.map(e=>e.id))
      for(const offer of corpus.filter(o=>o.language===language)) for(const requirement of offer.requirements){
        expect(offer.text).toContain(requirement.excerpt)
        expect(requirement.rationale.length).toBeGreaterThan(0)
        expect(requirement.evidenceIds.every(id=>publicIds.has(id))).toBe(true)
        if(requirement.status!=='UNKNOWN')expect(requirement.evidenceIds.length).toBeGreaterThan(0)
      }
    }
    expect(benchmarkRows(corpus)).toHaveLength(108)
  })
})
describe('P2.4 evidence-gated semantic proposals',()=>{
  it('uses the frozen public catalogue in both languages and keeps concept retrieval distinct from qualification',()=>{
    const prototypes=profilePrototypes()
    expect(prototypes.some(p=>p.concept==='mlops'&&p.text.includes('Industrialisation'))).toBe(true)
    expect(prototypes.some(p=>p.concept==='mlops'&&p.text.includes('ML pipeline engineering'))).toBe(true)
    const result=qualify(segment,candidate,thresholds)
    expect(result.links[0]).toMatchObject({concept:'mlops',status:'DOCUMENTED',reviewRequired:true,cosine:.95})
    expect(result.links[0].evidence.some(e=>e.id==='applied-ml'&&e.href==='#applied-ml')).toBe(true)
    expect(result.links[0].explanation).toContain('requiring confirmation')
  })
  it('calculates cosine and a margin over different concepts and abstains below either threshold',()=>{
    expect(cosine([1,0],[1,0])).toBe(1)
    expect(cosine([1,0],[0,1])).toBe(0)
    expect(nearestConcept([1,0],[{concept:'python',text:'a',vector:[1,0]},{concept:'python',text:'b',vector:[1,0]},{concept:'sql',text:'c',vector:[0,1]}])).toEqual({concept:'python',score:1,margin:1})
    expect(qualify(segment,{...candidate,score:.7},thresholds).links).toEqual([])
    expect(qualify(segment,{...candidate,margin:.01},thresholds).links).toEqual([])
  })
  it('never promotes an unknown or protected concept to an evidenced status',()=>{
    const unknown=qualify(segment,{...candidate,concept:'docker'},thresholds)
    expect(unknown.links[0]).toMatchObject({status:'UNKNOWN',evidence:[],reviewRequired:true})
    for(const text of ['Python is not required.','Python ou SQL.','5 years of Python.','Young applicant with Python.','Python / Java.']) {
      const input={excerpt:text,language:'en' as const}
      expect(prepareSegment(input).abstention).toBeTruthy()
      expect(qualify(input,candidate,thresholds).links).toEqual([])
    }
  })
  it('retains a baseline recognised unknown rather than substituting a favourable semantic concept',async()=>{
    const input={excerpt:'Required: Docker.',language:'en' as const}
    expect(deterministic(input).links[0]).toMatchObject({concept:'docker',status:'UNKNOWN'})
    const encoder={embed:async()=>{throw new Error('Hybrid should not invoke inference for an exact match')}}
    expect((await hybrid(input,encoder,[],thresholds)).links[0]).toMatchObject({concept:'docker',status:'UNKNOWN',reviewRequired:false})
  })
})
describe('P2.4 matching metrics',()=>{
  it('counts a wrong evidence-backed proposal as both false positive and false negative when gold is positive',()=>{
    const row=benchmarkRows(corpus)[0]
    const wrong:Prediction={method:'B',source:row.segment.excerpt,links:[{concept:'python',status:'DOCUMENTED',evidence:[{id:'financial-mdl',title:'Financial-MDL',href:'#example'}],explanation:'Test',reviewRequired:true}]}
    const metrics=measure([{row,prediction:wrong}])
    expect(metrics).toMatchObject({n:1,tp:0,fp:1,fn:1,f1:0,statusAccuracy:0})
    const abstained=measure([{row,prediction:{method:'B',source:row.segment.excerpt,links:[]}}])
    expect(abstained).toMatchObject({tp:0,fp:0,fn:1,precision:null,recall:0,f1:0,abstained:1})
  })
  it('uses a deterministic prespecified development grid and stricter tie-breaking',()=>{
    const row=benchmarkRows(corpus)[0]
    const selected=selectThresholds('e5',()=>measure([{row,prediction:{method:'B',source:row.segment.excerpt,links:[]}}]))
    expect(selected.grid).toHaveLength(28)
    expect(selected.selected.thresholds).toEqual({minCosine:.9,minMargin:.05})
  })
})
