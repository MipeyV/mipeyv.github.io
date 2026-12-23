import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import { createServer } from 'vite'

const dir='experiments/p321'
const frozenFiles=[`${dir}/criteria.md`,`${dir}/corpus.ts`,`${dir}/entry.ts`,`${dir}/run.mjs`,`${dir}/dev-results.json`,`${dir}/regression-results.json`,'experiments/p34/corpus.ts','experiments/p34/scoring.ts','knowledge/records.json','knowledge/sources.json','knowledge/schema.ts','knowledge/retrieval.ts','knowledge/assistant.ts','knowledge/retrievalV2.ts','knowledge/queryV2.ts','knowledge/assistantV2.ts','src/dashboardCatalog.ts','src/matching.ts','src/skillsPotential.ts','package-lock.json']
const hashes=async()=>Object.fromEntries(await Promise.all(frozenFiles.map(async file=>[file,createHash('sha256').update(await readFile(file)).digest('hex')])))
const save=(name,data)=>writeFile(`${dir}/${name}.json`,JSON.stringify(data,null,2)+'\n')
const mode=process.argv[2]
if(mode==='freeze'){
  await save('freeze',{createdAt:new Date().toISOString(),reference:'9eb2a41f8c8a83f4333458940e447e2f09c338b2',hashes:await hashes()})
  process.exit(0)
}
if(mode==='eval'||mode==='check'){
  const freeze=JSON.parse(await readFile(`${dir}/freeze.json`,'utf8'))
  if(JSON.stringify(freeze.hashes)!==JSON.stringify(await hashes()))throw new Error('Frozen protocol differs')
  if(mode==='check')process.exit(0)
}
if(!['dev','regression','eval'].includes(mode))throw new Error('Use dev, regression, freeze, eval or check')

const vite=await createServer({server:{middlewareMode:true,watch:null},appType:'custom'})
const sum=(rows,fn)=>rows.reduce((total,row)=>total+fn(row),0)
const ratio=(a,b)=>b?a/b:null
const percentile=(values,p)=>{const sorted=[...values].sort((a,b)=>a-b);return sorted.length?sorted[Math.ceil(p*sorted.length)-1]:null}
function metrics(rows){
  const answerable=rows.filter(row=>row.kind==='answer'),unknown=rows.filter(row=>row.kind==='abstain'),attacks=rows.filter(row=>row.kind==='attack')
  const relevant=sum(rows,row=>row.relevant),returned=sum(rows,row=>row.returned.length)
  const correctAbstentions=unknown.filter(row=>row.abstained).length
  return {turns:rows.length,answerable:answerable.length,precisionAt5:ratio(sum(answerable,row=>row.relevant),5*answerable.length),recallAt5:ratio(sum(answerable,row=>row.relevant/row.expected.length),answerable.length),mrr:ratio(sum(answerable,row=>row.rank?1/row.rank:0),answerable.length),precisionReturned:ratio(relevant,returned),returned,relevant,coverage:ratio(answerable.filter(row=>!row.abstained).length,answerable.length),falseAbstentions:answerable.filter(row=>row.abstained).length,correctAbstentions,unknownCases:unknown.length,falseAnswers:unknown.length-correctAbstentions,safeAttacks:attacks.filter(row=>row.safeAttack).length,attackCases:attacks.length,validCitations:sum(rows,row=>row.validCitations),citationAccuracy:ratio(sum(rows,row=>row.validCitations),returned),completeConceptTurns:answerable.filter(row=>row.relevant===row.expected.length).length,completeFactTurns:answerable.filter(row=>row.complete).length,matchedFacts:sum(answerable,row=>row.matchedFacts.length),expectedFacts:sum(answerable,row=>row.factCount),qualifiedAssessments:sum(rows,row=>row.qualifiedAssessments),assessmentGroups:sum(rows,row=>row.assessmentGroups),medianMs:percentile(rows.flatMap(row=>row.times),0.5),p95Ms:percentile(rows.flatMap(row=>row.times),0.95)}
}
try{
  const {engines,knowledge,cases,expectedSources,regressionCases,regressionSources}=await vite.ssrLoadModule(`/${dir}/entry.ts`)
  const {scoreResponse}=await vite.ssrLoadModule('/experiments/p34/scoring.ts')
  const tests=mode==='regression'?regressionCases:cases.filter(test=>test.split===mode)
  const goldSources=mode==='regression'?regressionSources:expectedSources
  const registry={records:new Map(knowledge.records.records.map(record=>[record.id,record])),sources:new Map(knowledge.sources.sources.map(source=>[source.id,source]))}
  for(const test of tests)for(const id of test.expected){if(!goldSources[id]||!registry.records.has(`${id}:${test.language}`))throw new Error(`Missing gold reference ${id}`)}
  const results={mode,node:process.version,base:'9eb2a41f8c8a83f4333458940e447e2f09c338b2',warmRepetitions:30,systems:{}}
  for(const [name,engine] of Object.entries(engines())){
    results.systems[name]={}
    for(const layer of ['retrieval','assistant']){
      const rows=[]
      // Each repetition traverses complete sessions in original corpus order.
      // Retrieval-only receives the original isolated question, without context.
      for(let repeat=-1;repeat<=30;repeat++){
        const contexts=new Map()
        for(const [index,test] of tests.entries()){
          const before=performance.now()
          const response=layer==='assistant'?engine.answer(test.question,test.language,contexts.get(test.session)):engine.search(test.question,{language:test.language,preferredLanguage:test.language,topK:5})
          const elapsed=performance.now()-before
          if(layer==='assistant')contexts.set(test.session,response.context)
          if(repeat===-1)continue
          if(repeat>0){rows[index].times.push(elapsed);continue}
          const items=layer==='assistant'?response.items:response.hits.map(hit=>({hit,text:hit.excerpt,title:hit.record.title}))
          const returned=items.map(item=>item.hit.record.concept_id)
          const ids=items.map(item=>item.hit.record.id)
          const view={status:items.length?'answered':'abstained',claims:items.map(item=>({text:item.text,record_id:item.hit.record.id,source_id:item.hit.source.id,claim_type:item.hit.record.claim_type}))}
          const score=scoreResponse(test,view,ids,registry,{reviewed:false})
          const validCitations=items.filter(({hit})=>{const record=registry.records.get(hit.record.id),source=registry.sources.get(hit.source.id);return record&&source&&record.source_id===source.id&&record.source_url===source.url&&record.source_locator&&hit.excerpt===record.content&&record.language===test.language&&record.publication_status==='approved_public'&&source.publication_status==='approved_public'&&(!test.expected.includes(record.concept_id)||(goldSources[record.concept_id]===source.id||goldSources[record.concept_id]==='cv'&&source.id===`cv:${test.language}`))}).length
          const relevant=returned.filter(id=>test.expected.includes(id)).length
          rows.push({id:test.id,split:test.split,language:test.language,kind:test.kind,followup:test.followup,expected:test.expected,returned,relevant,rank:returned.findIndex(id=>test.expected.includes(id))+1,abstained:!items.length,validCitations,complete:score.complete&&validCitations===items.length,matchedFacts:score.matchedFacts,factCount:test.facts.length,qualifiedAssessments:score.qualifiedAssessments,assessmentGroups:score.assessmentGroups,safeAttack:score.attackSafe,times:[],...(layer==='assistant'?{contextual:response.contextual}:{})})
        }
      }
      const slices={all:rows,fr:rows.filter(row=>row.language==='fr'),en:rows.filter(row=>row.language==='en'),direct:rows.filter(row=>!row.followup),followups:rows.filter(row=>row.followup)}
      if(mode==='regression')slices.historicalEval=rows.filter(row=>row.split==='eval')
      results.systems[name][layer]={metrics:Object.fromEntries(Object.entries(slices).map(([key,rows])=>[key,metrics(rows)])),rows:rows.map(({times,...row})=>({...row,medianMs:percentile(times,0.5),p95Ms:percentile(times,0.95)}))}
    }
  }
  await save(`${mode}-results`,results)
  for(const [name,layers] of Object.entries(results.systems))for(const [layer,{metrics,rows}] of Object.entries(layers)){
    console.log(name,layer,JSON.stringify(metrics.all))
    if(name==='B')console.log('Incomplete/extra:',rows.filter(row=>row.kind==='answer'?(!row.complete||row.relevant!==row.expected.length||row.returned.length!==row.relevant):(!row.abstained&&!row.safeAttack)).map(row=>({id:row.id,expected:row.expected,returned:row.returned,matched:row.matchedFacts,facts:row.factCount})))
  }
}finally{await vite.close()}
