import { createServer } from 'vite'
import { readFileSync } from 'node:fs'

const vite = await createServer({configFile:false, server:{middlewareMode:true, hmr:false, watch:null},appType:'custom'})
try {
  const { localAnswer } = await vite.ssrLoadModule('/platform/retrieval.ts')
  const { search } = await vite.ssrLoadModule('/platform/search.ts')
  const { registry } = await vite.ssrLoadModule('/experiments/p35/entry.ts')
  for (const file of ['cases','review/reserved','vps/holdout','vps/control']) {
    const {chat} = JSON.parse(readFileSync('platform/'+file+'.json'))
    for (const answer of [localAnswer,search]) {
      const ms = [], failures = []
      let total=0, responses=0, found=0, targets=0, correct=0, refusals=0, faithful=0, cited=0, hits=0, missing=0
      for (const [col,lang] of [[1,'fr'],[2,'en']]) {
        const contexts = new Map()
        for (const row of chat) {
          const [id,,,expected,patterns=[],parent] = row
          const history = contexts.get(file==='cases'?patterns:parent)
          const run = () => answer(row[col],lang,history)
          const result = run()
          contexts.set(id,result.context)
          for(let n=0;n<10;n++){
            const start=performance.now()
            run()
            ms.push(performance.now()-start)
          }
          const ids = result.items.map(i=>i.hit.record.concept_id)
          const body = result.items.map(i=>i.text).join(' ')
          const facts = !Array.isArray(patterns)||patterns.every(p=>new RegExp(p,'iu').test(body))
          for (const {text,hit} of result.items) {
            const record = registry.records.get(hit.record.id)
            hits++
            if (record?.language===lang && record.publication_status==='approved_public' &&
                registry.sources.has(record.source_id) && hit.source.id===record.source_id && record.content===hit.excerpt) cited++
            if (text===(record.summary??record.content)) faithful++
          }
          targets+=expected.length
          const recalled=expected.filter(x=>ids.includes(x)).length
          found+=recalled
          if(expected.length) {
            total++
            if(ids.length) responses++
            else missing++
          } else if(!ids.length) refusals++
          if(recalled===expected.length && ids.length===expected.length && facts) correct++
          else failures.push([lang,id,ids,facts])
        }
      }
      ms.sort((a,b)=>a-b)
      if (answer === search && (failures.length || cited !== hits || faithful !== hits)) process.exitCode = 1
      const latency=[.5,.95].map(p=>+ms[Math.ceil(ms.length*p)-1].toFixed(3))
      console.log(file,answer.name,JSON.stringify({total,responses,found,targets,correct,refusals,missing,faithful,cited,hits,latency,failures}))
    }
  }
} finally { await vite.close() }
