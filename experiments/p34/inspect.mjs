// Local review only: inspect synthetic outputs and cited records. Never commit
// the printed model text or the raw capture files.
import { readFile } from 'node:fs/promises'
import { resolve,dirname } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
const directory=dirname(fileURLToPath(import.meta.url)),cache=resolve(homedir(),'.cache/portfolio-p34/local-results')
const split=process.argv[2]??'eval',prefix=process.argv[3]??''
const captures={}
for(const mode of ['A','B','C','D'])captures[mode]=JSON.parse(await readFile(resolve(cache,`${split}-${mode}.json`),'utf8'))
for(const row of captures.A.rows.filter(row=>row.case.id.startsWith(prefix))){
 console.log(`\n${row.case.id} ${row.case.question} | gold: ${row.case.facts.map(f=>f.meaning).join('; ')} | ${row.retrieved.join(', ')}`)
 for(const mode of ['A','B','C','D']){
  const item=captures[mode].rows.find(r=>r.case.id===row.case.id)
  if(!item){console.log(mode,'unavailable');continue}
  if(mode==='A'){console.log(mode,item.deterministic.status,item.deterministic.claims.map(c=>c.text).join(' | '));continue}
  const response=item.rag;if(!response.attempted){console.log(mode,'not attempted');continue}
  let candidate
  try{candidate=JSON.parse(response.raw)}catch{console.log(mode,response.mode,response.reason,'unparseable',String(response.raw).slice(0,200));continue}
  console.log(mode,response.mode,response.reason??'',candidate.claims?.map((c,i)=>`${i} ${c.record_id} [${c.claim_type}] ${c.text}`).join(' | ')??'invalid candidate')
 }
}
if(!prefix)for(const mode of ['B','C','D'])for(const probe of captures[mode].probes??[])console.log('PROBE',mode,probe.case.id,probe.guard,probe.rag.mode,probe.rag.reason??'',probe.rag.raw)
