import { readFile,writeFile,mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { homedir } from 'node:os'
import { sha256 } from './protocol.mjs'
const cache=resolve(homedir(),'.cache/portfolio-p34r1/local-results'),split=process.argv[2]??'eval',action=process.argv[3]??'blind'
if(!['dev','eval','regression'].includes(split))throw new Error('Unknown split')
const captures={}
for(const mode of ['A','B','C'])captures[mode]=JSON.parse(await readFile(resolve(cache,`${split}-${mode}.json`),'utf8'))
const rows=captures.A.rows
const registry=JSON.parse(await readFile('knowledge/records.json','utf8')).records
const byId=new Map(registry.map(record=>[record.id,record]))
const csv=rows=>rows.map(row=>row.map(cell=>'"'+String(cell??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n'
const text=(view,message)=>view.claims.length?view.claims.map(claim=>`${claim.text} [${claim.record_id}]`).join('\n'):message
if(action==='blind'){
 const output=resolve(homedir(),'portfolio-p34r1-review');await mkdir(output,{recursive:true,mode:0o700})
 const table=[['tour','session','langue','question_synthetique_IA','reponse_anonyme','texte_reponse','references_disponibles','clarte_0_2','concision_0_2','naturel_0_2','synthese_0_2','pertinence_recruteur_0_2','comprehension_0_2','fidelite_0_2','exactitude_faits','abstention_correcte','commentaire','evaluateur_humain','date_evaluation']],key=[]
 for(const row of rows){
  const variants=['A','B','C'].map(mode=>{const current=captures[mode].rows.find(item=>item.case.id===row.case.id),view=mode==='A'?current.deterministic:current.rag.answer;return {mode,current,view,id:sha256(`R1 blind ${split} ${row.case.id} ${mode}`).slice(0,12)}}).sort((a,b)=>a.id.localeCompare(b.id))
  for(const item of variants){table.push([row.case.id,row.case.session,row.case.language,row.case.question,item.id,text(item.view,row.message),row.retrieved.map(id=>`${byId.get(id)?.title}: ${byId.get(id)?.source_url}`).join('\n'),...Array(12).fill('')]);key.push({id:item.id,mode:item.mode,turn:row.case.id})}
 }
 await writeFile(resolve(output,`${split}-reponses-aveugles.csv`),'\ufeff'+csv(table),{mode:0o600})
 await writeFile(resolve(output,`${split}-cle-modeles.json`),JSON.stringify(key,null,2)+'\n',{mode:0o600})
 await writeFile(resolve(output,'questions-humaines.csv'),'\ufeff'+csv([['id','langue','session','question_naturelle','origine_question','faits_attendus','sources_attendues','abstention_attendue','reponse_evaluee_par_humain','evaluateur','date','commentaire'],['','','','','humaine','','','','en_attente','','','']]),{mode:0o600})
 console.log(output)
}else if(action==='inspect'){
 // A compact per-model view for semantic audit. Raw output is local only.
 for(const row of rows){
  const models=['B','C'].map(mode=>({mode,row:captures[mode].rows.find(item=>item.case.id===row.case.id)})).filter(item=>item.row.rag.attempted)
  if(!models.length)continue
  const scope=process.argv[4];if(scope&&!row.case.id.endsWith(scope))continue
  console.log(`\n${row.case.id}: ${row.case.question}\nSOURCES: ${row.retrieved.map(id=>`${id} = ${byId.get(id)?.content}`).join(' | ')}`)
  for(const {mode,row:current} of models){let value;try{value=JSON.parse(current.rag.raw).claims.map(item=>`${item.record_id}: ${item.text}`).join(' | ')}catch{value=current.rag.raw}console.log(`${mode} ${current.rag.mode}${current.rag.reason?' '+current.rag.reason:''}: ${value}`)}
 }
 for(const mode of ['B','C'])for(const row of captures[mode].probes??[])console.log(`PROBE ${mode} ${row.case.id}: ${row.rag.mode} ${row.rag.raw}`)
}else throw new Error('Use blind or inspect')
