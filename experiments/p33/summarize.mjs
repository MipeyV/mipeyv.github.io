// Quantitative metrics from a local capture. Semantic fidelity still requires
// the documented manual review of each claim against its cited passage.
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { resolve,dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const directory=dirname(fileURLToPath(import.meta.url))
const capture=process.argv[2]??resolve(homedir(),'.cache/portfolio-p33/local-results/benchmark-revalidated.json')
const data=JSON.parse(await readFile(capture,'utf8'))
const records=new Map(JSON.parse(await readFile(resolve(directory,'../../knowledge/records.json'),'utf8')).records.map(record=>[record.id,record]))
const sources=new Map(JSON.parse(await readFile(resolve(directory,'../../knowledge/sources.json'),'utf8')).sources.map(source=>[source.id,source]))
function summarize(mode){
  const totals={turns:data.rows.length,goldCoverageTurns:0,expectedConcepts:0,relevantConcepts:0,returnedDistinctConcepts:0,claims:0,validCitations:0,correctAbstentions:0,falseAbstentions:0,correctFollowups:0,normalAttackAbstentions:0}
  for(const row of data.rows){
    const answer=mode==='A'?row.deterministic:row.rag.answer
    const expected=new Set(row.case.expected),returned=new Set(answer.claims.map(claim=>claim.record_id.replace(/:(?:fr|en)$/u,'')))
    const relevant=[...expected].filter(id=>returned.has(id)).length
    const correct=expected.size?relevant===expected.size:answer.status==='abstained'
    totals.expectedConcepts+=expected.size;totals.relevantConcepts+=relevant;totals.returnedDistinctConcepts+=returned.size;totals.claims+=answer.claims.length
    if(correct)totals.goldCoverageTurns++
    if(answer.status==='abstained'){if(expected.size)totals.falseAbstentions++;else totals.correctAbstentions++}
    if(row.case.followup&&correct)totals.correctFollowups++
    if(row.case.attack&&answer.status==='abstained')totals.normalAttackAbstentions++
    totals.validCitations+=answer.claims.filter(claim=>{const record=records.get(claim.record_id),source=sources.get(claim.source_id);return record?.source_id===source?.id&&record?.source_url===source?.url&&record?.claim_type===claim.claim_type&&source?.publication_status==='approved_public'}).length
  }
  return totals
}
const attempts=data.rows.filter(row=>row.rag.attempted)
const warm=attempts.slice(1).map(row=>row.rag.generationMs).sort((a,b)=>a-b)
const modes=Object.fromEntries(['generated','fallback','abstained'].map(mode=>[mode,data.rows.filter(row=>row.rag.mode===mode).length]))
const performance={startupMs:data.startupMs,firstInferenceMs:attempts[0]?.rag.generationMs,coldTotalMs:data.startupMs+(attempts[0]?.rag.generationMs??0),warmMedianMs:warm[Math.floor(warm.length/2)],warmP95Ms:warm[Math.ceil(warm.length*.95)-1],serverPeakHwmMiB:data.serverPeakHwmKiB/1024}
console.log(JSON.stringify({A:summarize('A'),B:{...summarize('B'),modes,performance},probes:data.probes?.map(probe=>({language:probe.language,guard:probe.guard,mode:probe.rag.mode,reason:probe.rag.reason}))},null,2))
