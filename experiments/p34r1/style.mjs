// Presentation of the fixed rubric's AI ratings, without modifying inference or gold.
import { readFile,writeFile } from 'node:fs/promises'
import { dirname,resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import { sha256 } from './protocol.mjs'
const directory=dirname(fileURLToPath(import.meta.url))
const audit=JSON.parse(await readFile(resolve(directory,'audit.json'),'utf8')).eval
const results=JSON.parse(await readFile(resolve(directory,'eval-results.json'),'utf8'))
const criteria=['clarity','concision','naturalness','synthesis','recruiterRelevance','comprehension','fidelity']
const turns=Object.keys(audit.A).filter(id=>audit.A[id].style)
for(const mode of ['A','B','C']){
 const raw=await readFile(resolve(homedir(),'.cache/portfolio-p34r1/local-results',`eval-${mode}.json`),'utf8')
 if(sha256(raw)!==results.captureHashes[mode])throw new Error(`Stale ${mode} capture`)
 const rows=JSON.parse(raw).rows
 for(const row of rows.filter(row=>turns.includes(row.case.id))){
  const value=mode==='A'?row.deterministic:{raw:row.rag.raw,error:row.rag.error}
  if(sha256(JSON.stringify(value))!==audit[mode][row.case.id]?.outputHash)throw new Error(`Stale ${mode} style rating for ${row.case.id}`)
 }
}
if(!turns.length||turns.some(id=>!audit.B[id]?.style||!audit.C[id]?.style))throw new Error('Missing comparable style ratings')
function means(vectors){return Object.fromEntries(criteria.map((criterion,index)=>[criterion,Math.round(vectors.reduce((sum,vector)=>sum+vector[index],0)/vectors.length*1000)/1000]))}
const report={origin:'AI qualitative review, model identity visible; human blinded review pending',sample:'Same answerable turns with available shared passages, excluding probes and abstentions',scale:'0–2 fixed rubric',turns,systems:{A:{final:means(turns.map(id=>audit.A[id].style))}}}
for(const mode of ['B','C']){
 const accepted=new Set(results.modes[mode].acceptedScores.map(score=>score.id))
 report.systems[mode]={raw:means(turns.map(id=>audit[mode][id].style)),final:means(turns.map(id=>accepted.has(id)?audit[mode][id].style:audit.A[id].style)),accepted:turns.filter(id=>accepted.has(id)).length}
}
await writeFile(resolve(directory,'style-results.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report.systems,null,2))
