import {describe,it,expect} from 'vitest'
import {collect,validate,grade,summarize} from './protocol.mjs'
import {metrics,replay} from './metrics.mjs'
import * as api from './entry'
import {compact} from './preview.mjs'
import records from '../../knowledge/records.json'

describe('P3.5.C/D synthetic fixtures only',()=>{
  const question={question:'test',response:'test',language:'fr',original:'fr',session:'1',origin:'human'}
  const file={format:'p35cd-1',localOnly:true,turns:[question],review:{consent:'on',step0:'2',score1:'4'}}
  const turn={...collect([['P01',file]]).cases[0],split:'dev',kind:'abstain',annotationBy:'AI'}
  it('requires local consent and anonymous file names',()=>{
    expect(()=>collect([['P01',{...file,localOnly:false}]])).toThrow()
    expect(()=>collect([['name',file]])).toThrow()
    expect(()=>collect([['P01',{...file,review:{}}]])).toThrow()
  })
  it('keeps absent scores missing',()=>{
    const summary=summarize([file.review,{}])
    expect(summary.scores.navigation).toEqual({n:1,total:2,counts:[0,0,0,1,0]})
    expect(summary.journey.home.counts).toEqual([0,1,0])
  })
  it('excludes suggestions and rejects split leakage',()=>{
    expect(()=>validate([{...turn,origin:'suggestion'}],api)).toThrow()
    for(const override of [{session:'x',group:'x'},{session:'x',question:'other'},{group:'x',question:'other'}])
      expect(()=>validate([turn,{...turn,...override,split:'eval'}],api)).toThrow(/leakage/)
    expect(()=>validate([turn],api)).not.toThrow()
  })
  it('requires approved sources and explicit restricted annotation',()=>{
    const t={...turn,kind:'answer',expected:['human:trajectory-partner']}
    expect(()=>validate([t],api)).toThrow()
    t.sources=[api.registry.records.get(t.expected[0]+':fr').source_id]
    expect(()=>validate([t],api)).toThrow()
    expect(()=>validate([{...t,restricted:true}],api)).not.toThrow()
  })
  it('does not count AI or owner reviews as independent',()=>{
    const forms=['AI','owner','independent'].map((by,i)=>({code:String(i),by,accurate:true,error:'none'}))
    const result=grade(forms,Object.fromEntries(forms.map(f=>[f.code,{engine:'A'}])))
    expect(result.A.accurate).toEqual({yes:1,scored:1,eligible:3})
    expect(result.A.followup.eligible).toBe(0)
  })
  it('preserves the historical testimony and denial probes',()=>{
    const rows=replay(api.candidate,api.testimony,api)
    expect(metrics(rows).restrictedLeaks).toEqual([0,70,0])
    expect(metrics(rows).correctAbstention).toEqual([14,14,1])
    expect(metrics(rows).exactSet).toEqual([54,54,1])
    expect(metrics(rows).validCitations).toEqual([124,124,1])
  })
  it('recovers the initial project and tools follow-up',()=>{
    const tests=api.professional.filter(t=>/^e0[34]-/.test(t.id))
    const rows=replay(api.candidate,tests,api)
    expect(metrics(rows).exactSet).toEqual([4,4,1])
    expect(metrics(rows).followupExact).toEqual([2,2,1])
  })
  it('never retries an unsupported second topic as a project alone',()=>{
    for(const q of ['À quoi sert le projet Notebook-to-Kedro et quel est son salaire ?', 'What is the purpose of the FGI project and his medical diagnosis?']){
      expect(api.candidate(q,'fr')).toEqual(api.answer(q,'fr'))
      expect(api.candidate(q,'fr').items).toHaveLength(0)
    }
  })
  it('does not invent zero-denominator scores',()=>{
    expect(metrics([]).mrr).toEqual([0,0,null])
  })
  it('reconstructs the approved catalogue losslessly',()=>{
    expect(compact(records.records).rows.length).toBe(170)
  })
})
