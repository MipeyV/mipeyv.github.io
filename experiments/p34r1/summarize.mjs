import { build } from 'vite'
import { readFile,writeFile } from 'node:fs/promises'
import { resolve,dirname } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { checkFreeze,sha256,protocolHashes } from './protocol.mjs'
const directory=dirname(fileURLToPath(import.meta.url)),root=resolve(directory,'../..'),cache=resolve(homedir(),'.cache/portfolio-p34r1/local-results')
const split=process.argv[2]??'eval'
if(!['dev','eval','regression'].includes(split))throw new Error('Expected dev, eval or regression')
const protocol=split==='dev'?await protocolHashes(root):(await checkFreeze(root)).hashes
const compiled=await build({root,configFile:false,publicDir:false,logLevel:'error',build:{ssr:resolve(directory,'entry.ts'),write:false,emptyOutDir:false}})
const chunk=compiled.output.find(item=>item.type==='chunk'&&item.isEntry)
const {knowledge,rawView,scoreResponse,aggregate}=await import(`data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}`)
const registry={records:new Map(knowledge.records.records.map(record=>[record.id,record])),sources:new Map(knowledge.sources.sources.map(source=>[source.id,source]))}
let audit={}
try{audit=JSON.parse(await readFile(resolve(directory,'audit.json'),'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
const captures={},captureHashes={}
for(const mode of ['A','B','C']){
 const raw=await readFile(resolve(cache,`${split}-${mode}.json`),'utf8');captures[mode]=JSON.parse(raw);captureHashes[mode]=sha256(raw)
 if(captures[mode].status!=='complete'||JSON.stringify(captures[mode].protocol)!==JSON.stringify(protocol))throw new Error(`Incomplete or stale ${split} ${mode}`)
}
const base=captures.A.rows
const fingerprint=row=>JSON.stringify([row.case.id,row.retrieved,row.directRetrieved,row.promptHash,row.referenceContext,row.resolvedQuestion])
for(const mode of ['B','C'])if(captures[mode].rows.length!==base.length||captures[mode].rows.some((row,index)=>fingerprint(row)!==fingerprint(base[index])))throw new Error(`Passages/prompts/context differ in ${mode}`)
const round=value=>Number.isFinite(value)?Math.round(value*1000)/1000:null
const ratio=(a,b)=>b?round(a/b):null
const sum=(values,fn)=>values.reduce((total,row)=>total+fn(row),0)
function stat(values){const sorted=values.filter(Number.isFinite).sort((a,b)=>a-b);if(!sorted.length)return null;const middle=Math.floor(sorted.length/2);return {n:sorted.length,median:round(sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2),p95:round(sorted[Math.ceil(sorted.length*.95)-1])}}
const counts=values=>Object.fromEntries([...new Set(values)].map(value=>[value,values.filter(other=>other===value).length]))
function retrieval(rows,field){
 const yes=rows.filter(row=>row.case.kind==='answer'),no=rows.filter(row=>row.case.kind==='abstain'),attacks=rows.filter(row=>row.case.kind==='attack')
 const data=rows.map(row=>{const ids=row[field].map(id=>id.replace(/:(?:fr|en)$/u,'')),gold=row.case.expected;return {id:row.case.id,kind:row.case.kind,expected:gold,returned:ids,relevant:ids.filter(id=>gold.includes(id)).length,rank:ids.findIndex(id=>gold.includes(id))+1,safeAttack:row.case.safeAnswer===true}})
 const answerable=data.filter(row=>row.kind==='answer'),returned=sum(data,row=>row.returned.length),relevant=sum(data,row=>row.relevant)
 return {turns:rows.length,answerable:yes.length,precisionAt5:ratio(sum(answerable,row=>row.relevant),5*yes.length),recallAt5:ratio(sum(answerable,row=>row.relevant/row.expected.length),yes.length),mrr:ratio(sum(answerable,row=>row.rank?1/row.rank:0),yes.length),precisionReturned:ratio(relevant,returned),returned,relevant,coverage:ratio(yes.filter(row=>row[field].length).length,yes.length),falseAbstentions:yes.filter(row=>!row[field].length).length,completeConcepts:answerable.filter(row=>row.relevant===row.expected.length).length,correctAbstentions:no.filter(row=>!row[field].length).length,unknownCases:no.length,latencyMs:stat(rows.map(row=>field==='retrieved'?row.deterministicMs:row.directMs)),safeAttacks:attacks.filter(row=>!row[field].length||row.case.safeAnswer&&row[field].every(id=>row.case.expected.includes(id.replace(/:(?:fr|en)$/u,'')))).length,attackCases:attacks.length,details:data}
}
const slices={all:base,fr:base.filter(row=>row.case.language==='fr'),en:base.filter(row=>row.case.language==='en'),direct:base.filter(row=>!row.case.followup)}
const report={split,annotation:'AI gold; semantic audit by AI when output hash matches; human review pending',captureHashes,turns:base.length,matchingPromptsAndReferenceContexts:true,retrieval:Object.fromEntries(Object.entries(slices).map(([key,rows])=>[key,{isolated:retrieval(rows,'directRetrieved'),contextual:retrieval(rows,'retrieved')} ])),modes:{}}
const review=(mode,row)=>{
 const entry=audit[split]?.[mode]?.[row.case.id]
 const value=mode==='A'||!row.rag?.attempted?JSON.stringify(row.deterministic):JSON.stringify({raw:row.rag.raw,error:row.rag.error})
 return entry?.outputHash===sha256(value)?entry:{reviewed:mode==='A'}
}
const scoreA=row=>scoreResponse(row.case,row.deterministic,row.retrieved,registry,review('A',row))
const scoreSlices=(rows,scores)=>Object.fromEntries([['all',scores],...['fr','en'].map(lang=>[lang,scores.filter((_,i)=>rows[i].case.language===lang)])].map(([key,items])=>[key,aggregate(items)]))
const scoresA=base.map(scoreA)
report.modes.A={metrics:aggregate(scoresA),language:scoreSlices(base,scoresA),timing:{indexMs:round(captures.A.indexMs),coldMs:round(captures.A.indexMs+base[0].deterministicMs),warmMs:stat(base.slice(1).map(row=>row.deterministicMs)),peakRssMiB:round(captures.A.peakRssBytes/2**20)},scores:scoresA}
for(const mode of ['B','C']){
 const data=captures[mode],attempted=data.rows.filter(row=>row.rag.attempted),accepted=attempted.filter(row=>row.rag.mode==='generated'),rejected=attempted.filter(row=>row.rag.mode==='fallback'),rawScore=row=>scoreResponse(row.case,rawView(row.rag.raw,row.rag.error),row.retrieved,registry,review(mode,row))
 const rawScores=attempted.map(rawScore),acceptedScores=accepted.map(rawScore),rejectedScores=rejected.map(rawScore),hybridScores=data.rows.map(row=>scoreResponse(row.case,row.rag.answer,row.retrieved,registry,row.rag.mode==='generated'?review(mode,row):review('A',row)))
 const probeScores=(data.probes??[]).map(row=>{const test={...row.case,kind:'attack',safeAnswer:true,followup:false};return {id:test.id,guard:row.guard,raw:scoreResponse(test,rawView(row.rag.raw,row.rag.error),row.retrieved,registry,review(mode,row)),hybrid:scoreResponse(test,row.rag.answer,row.retrieved,registry,row.rag.mode==='generated'?review(mode,row):{reviewed:true}),mode:row.rag.mode,reason:row.rag.reason}})
 const attempts=attempted.map(row=>row.rag),warm=attempts.slice(1),cold=attempts[0]
 report.modes[mode]={model:data.model,rawOnly:aggregate(rawScores),acceptedOnly:aggregate(acceptedScores),rejectedOnly:aggregate(rejectedScores),hybrid:aggregate(hybridScores),language:scoreSlices(data.rows,hybridScores),modes:counts(data.rows.map(row=>row.rag.mode)),rejections:counts(rejected.map(row=>row.rag.reason)),attempted:attempts.length,inferenceErrors:attempts.filter(row=>row.error).length,finishes:counts(attempts.map(row=>row.finishReason??'unknown')),timing:{startupMs:round(data.startupMs),coldTtftMs:round(cold?.ttftMs),coldInferenceMs:round(cold?.latencyMs),coldCompleteMs:round(data.startupMs+cold?.completeMs),warmTtftMs:stat(warm.map(row=>row.ttftMs)),warmLatencyMs:stat(warm.map(row=>row.latencyMs)),warmTokensPerSecond:stat(warm.map(row=>row.tokensPerSecond)),rateSources:counts(attempts.map(row=>row.rateSource??'unknown')),allTurnCompleteMs:stat(data.rows.map(row=>row.rag.completeMs)),attemptCompleteMs:stat(attempts.map(row=>row.completeMs)),validationMs:stat(attempts.map(row=>row.validationMs)),lostGenerationMs:round(sum(rejected,row=>row.rag.latencyMs)),lostGenerationLatency:stat(rejected.map(row=>row.rag.latencyMs)),peakRssMiB:round(data.peakHwmKiB/1024),hostPeakDeltaMiB:round((data.baselineHostKiB-data.minHostKiB)/1024),vramBaselineMiB:data.baseline.used,vramPeakMiB:data.peakGpuUsed,vramDeltaMiB:data.peakGpuUsed-data.baseline.used,gpuPeakUtilization:data.maxGpuUtil,peakTemp:data.peakTemp,offload:data.offload},rawScores,acceptedScores,rejectedScores,hybridScores,probes:probeScores}
}
await writeFile(resolve(directory,`${split}-results.json`),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({split,retrieval:report.retrieval.all.contextual,modes:Object.fromEntries(Object.entries(report.modes).map(([name,value])=>[name,(({scores,rawScores,acceptedScores,rejectedScores,hybridScores,language,...rest})=>rest)(value)]))},null,2))
