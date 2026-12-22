import { corpus } from './corpus'
import { buildIndex, deterministic, hybrid, qualify, retrieve, semantic, EXPERIMENT_VERSION } from './engine'
import type { EmbeddedPrototype, Segment, Thresholds } from './engine'
import { loadEncoder } from './encoder'
import { benchmarkRows, measure, selectThresholds, summarize } from './metrics'
import type { BenchmarkRow, ModelKey, Observation } from './metrics'
import models from './models.json'
import type { Language } from '../../src/profile'

let encoder: Awaited<ReturnType<typeof loadEncoder>> | undefined
let index: EmbeddedPrototype[] = []
let active: ModelKey | undefined

async function load(model:ModelKey) {
  if (encoder) await encoder.dispose()
  const start=performance.now()
  encoder=await loadEncoder(model)
  const loadMs=performance.now()-start
  const firstStart=performance.now()
  await encoder.embed('Model comparison / comparaison de modèles','query')
  const firstEmbeddingMs=performance.now()-firstStart
  const indexStart=performance.now()
  index=await buildIndex(encoder)
  const indexMs=performance.now()-indexStart
  active=model
  return {model,loadMs,firstEmbeddingMs,indexMs,coldReadyMs:performance.now()-start,prototypes:index.length,dimensions:models[model].dimensions,modelBytes:models[model].files.reduce((sum,file)=>sum+file.size,0)}
}
function loaded() { if (!encoder || !active) throw new Error('Explicitly load a local model first'); return encoder }

async function compare(rows:BenchmarkRow[], thresholds:Thresholds) {
  const current=loaded()
  const methods:{A:Observation[];B:Observation[];C:Observation[]}={A:[],B:[],C:[]}
  for (const row of rows) {
    let t=performance.now(); const a=deterministic(row.segment); methods.A.push({row,prediction:a,durationMs:performance.now()-t})
    t=performance.now(); const b=await semantic(row.segment,current,index,thresholds); methods.B.push({row,prediction:b,durationMs:performance.now()-t})
    t=performance.now(); const c=await hybrid(row.segment,current,index,thresholds); methods.C.push({row,prediction:c,durationMs:performance.now()-t})
  }
  return {summary:{A:summarize(methods.A),B:summarize(methods.B),C:summarize(methods.C)}, observations:methods}
}
async function development() {
  const current=loaded(), model=active!
  const rows=benchmarkRows(corpus.filter(offer=>offer.split==='development'))
  const ranked: (Awaited<ReturnType<typeof retrieve>> & {row:BenchmarkRow})[]=[]
  for (const row of rows) ranked.push({row,...await retrieve(row.segment,current,index)})
  const calibration=selectThresholds(model,thresholds=>measure(ranked.map(item=>({row:item.row,prediction:qualify(item.row.segment,item.candidate,thresholds,item.guard)}))))
  return {split:'development',version:EXPERIMENT_VERSION,model,thresholds:calibration.selected.thresholds,calibration,...await compare(rows,calibration.selected.thresholds)}
}
async function evaluation(thresholds:Thresholds) {
  if (!active) throw new Error('Load selected model first')
  return {split:'evaluation',version:EXPERIMENT_VERSION,model:active,thresholds,...await compare(benchmarkRows(corpus.filter(offer=>offer.split==='evaluation')),thresholds)}
}
async function example(segment:Segment,thresholds:Thresholds) {
  const current=loaded()
  return { A:deterministic(segment), B:await semantic(segment,current,index,thresholds), C:await hybrid(segment,current,index,thresholds) }
}
// Deliberate activation in the separate local experiment; no model at page load.
Object.assign(window,{p24:{load,development,evaluation,example}})
const button=document.querySelector<HTMLButtonElement>('#run')!
button.addEventListener('click',async()=>{
  const model=document.querySelector<HTMLSelectElement>('#model')!.value as ModelKey
  const language=document.querySelector<HTMLSelectElement>('#lang')!.value as Language
  const excerpt=document.querySelector<HTMLTextAreaElement>('#excerpt')!.value
  const output=document.querySelector<HTMLPreElement>('#result')!
  button.disabled=true; output.textContent='Loading or analysing locally…'
  try {
    if (active!==model) await load(model)
    const thresholds={minCosine:Number(document.querySelector<HTMLInputElement>('#cosine')!.value),minMargin:Number(document.querySelector<HTMLInputElement>('#margin')!.value)}
    output.textContent=JSON.stringify(await example({excerpt,language},thresholds),null,2)
  } catch (error) { output.textContent=String(error) }
  finally {button.disabled=false}
})
