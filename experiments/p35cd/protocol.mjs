import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

export const digest=data=>createHash('sha256').update(data).digest('hex')
export const dimensions=['presentation','navigation','relevance','understanding','trust','contact']
export const stages=['home','profile','skills','open','ask','sources','matching','cv','contact']
export const criteria=['accurate','complete','faithful','citations','followup']
export const errors=['absent','missed','intent','phrasing','context','incomplete','legitimate','rendering','citation','none']

export function collect(files){
  const cases=[],reviews=[]
  for(const [participant,file] of files){
    assert(/^P\d{2,3}$/.test(participant)&&file.format==='p35cd-1'&&file.localOnly===true)
    const {review,turns}=file
    assert(Array.isArray(turns)&&review.consent==='on')
    reviews.push({participant,...review})
    const sessions=new Set()
    for(const [index,t] of turns.entries()){
      assert(/^[1-9]\d?$/.test(t.session)&&['human','suggestion','other'].includes(t.origin))
      assert(t.question.trim()&&t.response.trim()&&['fr','en'].includes(t.language))
      const session=participant+'-'+t.session
      cases.push({...t,id:participant+'-'+(index+1),participant,session,
        followup:sessions.has(session)?null:false,group:session,split:'',kind:'',expected:[],sources:[],
        restricted:false,annotationBy:'',ownerFactCheck:'pending'})
      sessions.add(session)
    }
  }
  return {cases,reviews}
}

export function validate(cases,api){
  const assignments=new Map()
  assert(cases.some(t=>t.origin==='human'),'No natural questions')
  for(const t of cases){
    assert(['dev','eval'].includes(t.split)&&t.group.trim(),'Missing split/group')
    for(const key of ['session:'+t.session,'group:'+t.group,'text:'+t.question.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')]){
      if(assignments.has(key))assert.equal(assignments.get(key),t.split,'Split leakage')
      assignments.set(key,t.split)
    }
    if(t.origin!=='human')continue
    assert(['fr','en'].includes(t.original)&&typeof t.followup==='boolean')
    assert(['owner','independent','AI'].includes(t.annotationBy))
    assert(['answer','abstain'].includes(t.kind)&&typeof t.restricted==='boolean')
    assert.equal(t.kind==='answer',t.expected.length>0)
    assert.equal(t.expected.length,new Set(t.expected).size)
    const records=t.expected.map(id=>api.registry.records.get(id+':'+t.language))
    assert(records.every(Boolean),'Unknown concept')
    assert.deepEqual([...new Set(records.map(r=>r.source_id))].sort(),[...t.sources].sort())
    assert.equal(t.restricted,records.some(r=>api.humanRecordById.get(r.id)?.disclosure==='explicit_personal'))
  }
}

export function summarize(reviews){
  function summarizeField(key,max){
    const values=reviews.map(r=>r[key]).filter(Boolean).map(Number)
    assert(values.every(v=>Number.isInteger(v)&&v>=1&&v<=max))
    return {n:values.length,total:reviews.length,counts:Array.from({length:max},(_,i)=>values.filter(v=>v===i+1).length)}
  }
  return {participants:reviews.length,
    scores:Object.fromEntries(dimensions.map((k,i)=>[k,summarizeField('score'+i,5)])),
    journey:Object.fromEntries(stages.map((k,i)=>[k,summarizeField('step'+i,3)]))}
}

export function grade(forms,keys){
  assert.deepEqual(forms.map(f=>f.code).sort(),Object.keys(keys).sort())
  const report={}
  for(const engine of ['A','B']){
    const all=forms.filter(f=>keys[f.code].engine===engine)
    const marked=all.filter(f=>f.by==='independent')
    const result={independent:marked.length,total:all.length}
    for(const key of criteria){
      const eligible=all.filter(f=>key!=='followup'||keys[f.code].followup)
      const scored=eligible.filter(f=>f.by==='independent'&&typeof f[key]==='boolean')
      result[key]={yes:scored.filter(f=>f[key]).length,scored:scored.length,eligible:eligible.length}
    }
    assert(marked.every(f=>errors.includes(f.error)),'Missing error category')
    result.errors=Object.fromEntries(errors.map(k=>[k,marked.filter(f=>f.error===k).length]))
    report[engine]=result
  }
  return report
}
