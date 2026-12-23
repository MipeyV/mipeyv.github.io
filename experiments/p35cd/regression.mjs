import { load } from './load.mjs'
import { checkFreeze } from '../p34r1/protocol.mjs'
import { replay, metrics } from './metrics.mjs'
await checkFreeze(process.cwd())
const api=await load()
const report={origin:'AI synthetic regression only',human:'HUMAN_EVALUATION_PENDING'}
for(const [name,cases] of Object.entries({R1:api.professional,P35:api.testimony})){
  const sessions=new Set()
  const turns=cases.map(t=>{
    const followup=t.followup??sessions.has(t.session)
    sessions.add(t.session)
    return {...t,followup}
  })
  report[name]={}
  for(const [key,engine] of [['A',api.answer],['B',api.candidate]]){
    const rows=replay(engine,turns,api)
    report[name][key]={metrics:metrics(rows),mismatches:rows.filter(r=>r.leak||r.valid!==r.ids.length||
      (r.answerable?r.expected.length?!r.exact:!r.answered:r.answered)).map(r=>[r.id,r.ids])}
    if(name==='R1'){
      const yes=turns.filter(t=>t.kind==='answer')
      const matched=yes.map(t=>api.lexicalMatches(t.facts,rows.find(r=>r.id===t.id).response).length)
      report[name][key].lexical={
        facts:[matched.reduce((a,b)=>a+b),yes.reduce((n,t)=>n+t.facts.length,0)],
        any:[matched.filter(Boolean).length,yes.length],
        all:[matched.filter((n,i)=>n===yes[i].facts.length).length,yes.length],
        incompleteDespiteRetrieval:yes.filter((t,i)=>matched[i]!==t.facts.length&&
          rows.find(r=>r.id===t.id).relevant===t.expected.length).map(t=>t.id)
      }
    }
  }
}
console.log(JSON.stringify(report,null,2))
