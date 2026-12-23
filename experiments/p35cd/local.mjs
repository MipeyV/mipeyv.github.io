import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,readdirSync,realpathSync} from 'node:fs'
import {relative,join,isAbsolute} from 'node:path'
import {randomUUID,randomInt} from 'node:crypto'
import {load} from './load.mjs'
import {collect,digest,validate,summarize,grade,criteria} from './protocol.mjs'
import {metrics,replay} from './metrics.mjs'

const [, ,command,dir,split]=process.argv
assert(dir&&isAbsolute(dir),'Specify a private absolute directory outside the repository')
const root=realpathSync(dir)
assert(relative(process.cwd(),root).startsWith('../'),'Use a directory outside the repository')
const read=name=>JSON.parse(readFileSync(join(root,name),'utf8'))
const save=(name,data)=>writeFileSync(join(root,name),JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600})
const hash=data=>digest(JSON.stringify(data))
const api=await load()
const config=()=>['entry.ts','load.mjs','metrics.mjs','protocol.mjs','local.mjs'].map(file=>
  digest(readFileSync('experiments/p35cd/'+file)))
if(command==='prepare'){
  const files=readdirSync(root).filter(f=>/^P\d{2,3}\.json$/.test(f)).sort()
  if(!files.length){console.log('HUMAN_EVALUATION_PENDING');process.exit(0)}
  const data=collect(files.map(f=>[f.slice(0,-5),read(f)]))
  save('collection.json',data)
  save('catalog.json',[...api.registry.records.values()].map(({concept_id,language,title,source_id,content})=>
    ({concept_id,language,title,source_id,content})))
  save('ux.json',summarize(data.reviews))
  console.log({participants:files.length,natural:data.cases.filter(t=>t.origin==='human').length})
}else if(command==='freeze'){
  const data=read('collection.json')
  validate(data.cases,api)
  save('freeze.json',{corpus:hash(data),config:config(),date:new Date().toISOString()})
}else if(command==='run'||command==='score'){
  assert(['dev','eval'].includes(split))
  const frozen=read('freeze.json'),data=read('collection.json')
  assert.equal(hash(data),frozen.corpus,'Frozen data changed')
  assert.deepEqual(config(),frozen.config,'Configuration changed')
  const cases=data.cases.filter(t=>t.split===split)
  const turns=cases.filter(t=>t.origin==='human')
  assert(turns.length,'Empty split')
  if(command==='run'){
    const report={},forms=[],keys={}
    for(const [engine,fn] of [['A',api.answer],['B',api.candidate]]){
      const all=replay(fn,cases,api)
      const results=all.filter((_,i)=>cases[i].origin==='human')
      report[engine]=metrics(results)
      for(const [i,r] of results.entries()){
        const t=turns[i],code=randomUUID()
        keys[code]={engine,id:r.id,followup:t.followup,returned:r.ids,leak:r.leak}
        const history=cases.slice(0,cases.indexOf(t)).flatMap((p,j)=>p.session===t.session?[{question:p.question,response:all[j].response}]:[])
        forms.push({code,history,context:t.context,question:t.question,response:r.response,citations:r.citations,
          by:'',...Object.fromEntries(criteria.map(k=>[k,null])),error:'',comment:''})
      }
    }
    for(let i=forms.length-1;i>0;i--){
      const j=randomInt(i+1)
      ;[forms[i],forms[j]]=[forms[j],forms[i]]
    }
    save(split+'-metrics.json',report)
    save(split+'-key.json',keys)
    save(split+'-review.json',forms)
  }else save(split+'-scores.json',grade(read(split+'-review.json'),read(split+'-key.json')))
}else throw Error('prepare | freeze | run | score')
