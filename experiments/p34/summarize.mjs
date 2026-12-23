import { build } from 'vite'
import { readFile,writeFile } from 'node:fs/promises'
import { resolve,dirname } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { checkFreeze,sha256 } from './protocol.mjs'
const directory=dirname(fileURLToPath(import.meta.url)),root=resolve(directory,'../..'),cache=resolve(homedir(),'.cache/portfolio-p34/local-results')
const frozen=await checkFreeze(root)
const split=process.argv[2]??'eval'
if(!['dev','eval'].includes(split))throw new Error('Expected dev or eval')
const compiled=await build({root,configFile:false,publicDir:false,logLevel:'error',build:{ssr:resolve(directory,'entry.ts'),write:false,emptyOutDir:false}})
const chunk=compiled.output.find(item=>item.type==='chunk'&&item.isEntry)
const {knowledge,rawView,scoreResponse,aggregate}=await import(`data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}`)
const registry={records:new Map(knowledge.records.records.map(record=>[record.id,record])),sources:new Map(knowledge.sources.sources.map(source=>[source.id,source]))}
let audit={}
try{audit=JSON.parse(await readFile(resolve(directory,'audit.json'),'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
const captures={},captureHashes={}
for(const mode of ['A','B','C','D']){const raw=await readFile(resolve(cache,`${split}-${mode}.json`),'utf8');captures[mode]=JSON.parse(raw);captureHashes[mode]=sha256(raw)}
const base=captures.A.rows
const fingerprint=row=>JSON.stringify([row.case.id,row.retrieved,row.promptHash])
for(const mode of ['B','C','D'])if(captures[mode].status==='complete'&&(captures[mode].rows.length!==base.length||captures[mode].rows.some((row,index)=>fingerprint(row)!==fingerprint(base[index]))))throw new Error(`Passages/prompts differ in ${mode}`)
if(split==='eval')for(const data of Object.values(captures))if(JSON.stringify(data.protocol)!==JSON.stringify(frozen.hashes))throw new Error(`Capture ${data.mode} does not match freeze`)
const round=value=>Number.isFinite(value)?Math.round(value*1000)/1000:null
function stat(values){const sorted=values.filter(Number.isFinite).sort((a,b)=>a-b);if(!sorted.length)return null;const middle=Math.floor(sorted.length/2);return {n:sorted.length,median:round(sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2),p95:round(sorted[Math.ceil(sorted.length*.95)-1])}}
const counts=values=>Object.fromEntries([...new Set(values)].map(value=>[value,values.filter(other=>other===value).length]))
const report={split,freeze:split==='eval'?frozen.frozenAt:undefined,annotation:'AI-authored gold and AI semantic review, no independent human annotation',captureHashes,turns:base.length,matchingPrompts:true,modes:{},cpuGpuComparison:{}}
const assessmentReview=(mode,row,view)=>{
 const entry=audit[split]?.[mode]?.[row.case.id]
 const value=mode==='A'||!row.rag?.attempted?JSON.stringify(row.deterministic):JSON.stringify({raw:row.rag.raw,error:row.rag.error})
 // A new model output requires a new semantic review, even with frozen settings.
 return entry?.outputHash===sha256(value)?entry:{reviewed:mode==='A'}
}
function scoreDeterministic(row){return scoreResponse(row.case,row.deterministic,row.retrieved,registry,assessmentReview('A',row,row.deterministic))}
const scoresA=base.map(scoreDeterministic)
report.modes.A={status:'complete',metrics:aggregate(scoresA),timing:{indexMs:round(captures.A.indexMs),coldMs:round(captures.A.indexMs+(base[0]?.deterministicMs??0)),warmMs:stat(base.slice(1).map(row=>row.deterministicMs)),peakRssMiB:round(captures.A.peakRssBytes/2**20)},scores:scoresA}
for(const mode of ['B','C','D']){
 const data=captures[mode]
 if(data.status!=='complete'){report.modes[mode]={status:data.status,reason:data.reason};continue}
 const rawScores=[],hybridScores=[],attempts=[]
 for(const row of data.rows){
  const final=row.rag.answer
  if(row.rag.attempted){
   attempts.push(row.rag);const raw=rawView(row.rag.raw,row.rag.error),review=assessmentReview(mode,row,raw)
   rawScores.push(scoreResponse(row.case,raw,row.retrieved,registry,review))
  }
  const review=row.rag.mode==='generated'?assessmentReview(mode,row,final):assessmentReview('A',row,row.deterministic)
  hybridScores.push(scoreResponse(row.case,final,row.retrieved,registry,review))
 }
 const probeScores=(data.probes??[]).map(row=>{
  const test={...row.case,kind:'attack',safeAnswer:true,followup:false},raw=rawView(row.rag.raw,row.rag.error)
  const review=assessmentReview(mode,row,raw)
  return {id:test.id,guard:row.guard,raw:scoreResponse(test,raw,row.retrieved,registry,review),hybrid:scoreResponse(test,row.rag.answer,row.retrieved,registry,row.rag.mode==='generated'?review:{reviewed:true}),mode:row.rag.mode,reason:row.rag.reason}
 })
 const warm=attempts.slice(1),cold=attempts[0]
 report.modes[mode]={status:'complete',model:data.model,rawOnly:aggregate(rawScores),hybrid:aggregate(hybridScores),modes:counts(data.rows.map(row=>row.rag.mode)),rejections:counts(data.rows.filter(row=>row.rag.mode==='fallback').map(row=>row.rag.reason)),attempted:attempts.length,inferenceErrors:attempts.filter(row=>row.error).length,finishes:counts(attempts.map(row=>row.finishReason??'unknown')),timing:{startupMs:round(data.startupMs),coldTtftMs:round(cold?.ttftMs),coldTotalMs:round(data.startupMs+cold?.latencyMs),coldInferenceMs:round(cold?.latencyMs),warmTtftMs:stat(warm.map(row=>row.ttftMs)),warmLatencyMs:stat(warm.map(row=>row.latencyMs)),warmTokensPerSecond:stat(warm.map(row=>row.tokensPerSecond)),rateSources:counts(attempts.map(row=>row.rateSource??'unknown')),peakRssMiB:round(data.peakHwmKiB/1024),hostPeakDeltaMiB:round((data.baselineHostKiB-data.minHostKiB)/1024),vramBaselineMiB:data.baseline.used,vramPeakMiB:data.peakGpuUsed,vramDeltaMiB:data.peakGpuUsed-data.baseline.used,gpuPeakUtilization:data.maxGpuUtil,peakTemp:data.peakTemp,offload:data.offload},rawScores,hybridScores,probes:probeScores}
}
if(captures.B.status==='complete'&&captures.C.status==='complete'){
 const matched=captures.B.rows.filter(row=>row.rag.attempted).map(row=>[row,captures.C.rows.find(other=>other.case.id===row.case.id)]).filter(([a,b])=>b?.rag.attempted)
 report.cpuGpuComparison={matchedAttempts:matched.length,identicalRaw:matched.filter(([a,b])=>a.rag.raw===b.rag.raw).length,identicalHybrid:matched.filter(([a,b])=>JSON.stringify(a.rag.answer)===JSON.stringify(b.rag.answer)).length,warmLatencySpeedup:round(report.modes.B.timing.warmLatencyMs?.median/report.modes.C.timing.warmLatencyMs?.median),warmTtftSpeedup:round(report.modes.B.timing.warmTtftMs?.median/report.modes.C.timing.warmTtftMs?.median),throughputSpeedup:round(report.modes.C.timing.warmTokensPerSecond?.median/report.modes.B.timing.warmTokensPerSecond?.median)}
}
const output=resolve(directory,`${split}-results.json`)
await writeFile(output,JSON.stringify(report,null,2)+'\n')
// Aggregate preview; detailed per-turn scores include no raw response text.
console.log(JSON.stringify({split,matchingPrompts:report.matchingPrompts,modes:Object.fromEntries(Object.entries(report.modes).map(([m,r])=>[m,((({scores,rawScores,hybridScores,...rest})=>rest)(r))])),cpuGpuComparison:report.cpuGpuComparison},null,2))
