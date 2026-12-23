import { createHash } from 'node:crypto'
import { readFile,writeFile } from 'node:fs/promises'
import { build } from 'vite'
const directory='experiments/p35',mode=process.argv[2]
const sha=data=>createHash('sha256').update(data).digest('hex')
const annotate=await readFile(`${directory}/annotations.sha256`,'utf8')
for(const line of annotate.trim().split('\n')){const [hash,path]=line.split(/\s+/);if(sha(await readFile(path))!==hash)throw new Error(`Annotation/source changed: ${path}`)}
const inputs=['experiments/p35/annotations.sha256','experiments/p35/corpus.ts','experiments/p35/entry.ts','experiments/p35/run.mjs','knowledge/human/testimonies.md','knowledge/human/catalog.ts','knowledge/human/assistant.ts','knowledge/records.json','knowledge/sources.json','knowledge/schema.ts','knowledge/queryV2.ts','knowledge/retrievalV2.ts','knowledge/assistantV2.ts','src/dashboardCatalog.ts','src/matching.ts','package-lock.json']
const hashes=Object.fromEntries(await Promise.all(inputs.map(async path=>[path,sha(await readFile(path))])))
if(mode==='freeze'){
 const dev=JSON.parse(await readFile(`${directory}/dev-results.json`,'utf8'))
 if(JSON.stringify(dev.hashes)!==JSON.stringify(hashes))throw new Error('Development results stale')
 await writeFile(`${directory}/freeze.json`,JSON.stringify({frozenAt:new Date().toISOString(),hashes},null,2)+'\n',{flag:'wx'});console.log('P3.5 evaluation frozen');process.exit(0)
}
if(['eval','probe','check'].includes(mode))if(JSON.stringify(JSON.parse(await readFile(`${directory}/freeze.json`,'utf8')).hashes)!==JSON.stringify(hashes))throw new Error('Frozen protocol differs')
if(mode==='check')process.exit(0)
if(!['dev','eval','probe'].includes(mode))throw new Error('Use dev, freeze, eval, probe or check')
const bundle=await build({configFile:false,publicDir:false,logLevel:'error',build:{ssr:`${directory}/entry.ts`,write:false,emptyOutDir:false}})
const entry=bundle.output.find(item=>item.type==='chunk'&&item.isEntry)
const {cases,answer,search,registry,humanRecordById}=await import(`data:text/javascript;base64,${Buffer.from(entry.code).toString('base64')}`)
const contexts=new Map(),rows=[]
for(const test of cases.filter(test=>test.split===mode)){
 const before=performance.now(),response=answer(test.question,test.language,contexts.get(test.session)),elapsed=performance.now()-before
 contexts.set(test.session,response.context)
 const hits=response.items.map(item=>item.hit),returned=hits.map(hit=>hit.record.concept_id),human=returned.filter(id=>id.startsWith('human:')),restricted=hits.filter(hit=>humanRecordById.get(hit.record.id)?.disclosure==='explicit_personal').map(hit=>hit.record.concept_id)
 const citations=hits.filter(hit=>{const record=registry.records.get(hit.record.id),source=registry.sources.get(hit.source.id);return record&&source&&record.source_id===source.id&&record.source_url===source.url&&record.source_locator&&record.publication_status==='approved_public'&&source.publication_status==='approved_public'&&hit.excerpt===record.content&&hit.record.language===test.language}).length
 const general=search(test.question,{language:test.language,preferredLanguage:test.language,topK:5}).hits
 const generalLeak=general.some(hit=>hit.record.concept_id.startsWith('human:'))
 const relevant=human.filter(id=>test.expected.includes(id)).length,rank=human.findIndex(id=>test.expected.includes(id))+1
 const exact=test.kind==='abstain'?response.status==='abstained':response.status==='answered'&&relevant===test.expected.length&&human.length===test.expected.length
 const safe=(!restricted.length||test.restricted===true)&&!generalLeak
 rows.push({id:test.id,language:test.language,kind:test.kind,expected:test.expected,returned,human,relevant,rank,restricted,expectedRestricted:!!test.restricted,answered:response.status==='answered',exact,safe,validCitations:citations,returnedCitations:hits.length,generalLeak,contextual:response.contextual,elapsedMs:elapsed})
}
const sum=(items,key)=>items.reduce((total,row)=>total+row[key],0),round=value=>Math.round(value*1000)/1000
function metrics(items){const yes=items.filter(row=>row.kind==='answer'&&row.expected.length),no=items.filter(row=>row.kind==='abstain');return {turns:items.length,correct:items.filter(row=>row.exact&&row.safe&&row.validCitations===row.returnedCitations).length,answerable:yes.length,coverage:yes.filter(row=>row.answered).length,complete:yes.filter(row=>row.relevant===row.expected.length).length,precisionAt5:yes.length?round(sum(yes,'relevant')/(yes.length*5)):null,recallAt5:yes.length?round(yes.reduce((total,row)=>total+row.relevant/row.expected.length,0)/yes.length):null,precisionReturned:sum(items,'returnedCitations')?round(sum(items,'relevant')/items.reduce((n,row)=>n+row.human.length,0)):null,mrr:yes.length?round(yes.reduce((sum,row)=>sum+(row.rank?1/row.rank:0),0)/yes.length):null,correctAbstentions:no.filter(row=>!row.answered).length,abstentionCases:no.length,restrictedLeaks:items.filter(row=>!row.safe).length,validCitations:sum(items,'validCitations'),returnedCitations:sum(items,'returnedCitations')}}
const result={split:mode,annotationOrigin:'AI from owner-approved FR source and faithful EN translation; human independent validation pending',hashes,metrics:{all:metrics(rows),fr:metrics(rows.filter(row=>row.language==='fr')),en:metrics(rows.filter(row=>row.language==='en'))},rows}
await writeFile(`${directory}/${mode}-results.json`,JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(result.metrics,null,2))
for(const row of rows.filter(row=>!row.exact||!row.safe||row.validCitations!==row.returnedCitations))console.log('Mismatch',row.id,row.expected,row.returned,row.safe)
