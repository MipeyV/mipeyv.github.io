import { answer } from '../p35/entry'
import { analyzeQuery } from '../../knowledge/queryV2'
export { answer, registry, humanRecordById, cases as testimony } from '../p35/entry'
export { lexicalMatches } from '../p34/scoring'
export { cases as professional } from '../p34r1/corpus'

// Only retry an abstention. Match the entire request so a second subject,
// a sensitive qualifier or an unsupported attribute cannot be dropped.
function alias(text:string) {
  const subject=text.replace(/\s*\?$/,'')
  if(/architecture/.test(subject)&&!(/\bfgi\b/.test(subject)))return null
  const project=subject
    .replace(/^(?:(?:a quoi sert|quel est le but (?:de|du)|sur quels sujets porte|quelle architecture (?:est )?(?:decrite |utilisee )?dans) (?:le )?|what is the purpose of (?:the )?|what architecture is described in (?:the )?|which topics does (?:the )?)/,'')
    .replace(/^(?:projet (?:academique )?|academic )/,'').replace(/ project(?: cover)?$/,'')
  if(/^(?:notebook-to-kedro|fgi|financial-mdl|prim)$/.test(project)) return 'project '+project
  if(/^(?:quel compromis|what trade-off) (?:entre |between )?(?:nombre de variables et erreur|feature count and error) (?:montre |does )?financial-mdl(?: report)?$/.test(subject))
    return 'Financial-MDL'
  if(/^(?:quelles (?:experiences|preuves) (?:publiques )?(?:appuient|etayent) (?:sa capacite )?|which (?:projects and )?experiences support )(?:mlops|ml deployment)(?: capability)?$/.test(subject))
    return 'MLOps evidence'
  if(/^quelles? autoevaluations? (?:operationnelles? )?(?:est |sont )?publiees? pour [a-z0-9+./-]+(?: [a-z0-9+./-]+)?$/.test(subject))
    return subject.replace(/publiees?/,'declaree')
  return null
}

export const candidate:typeof answer=(question,language,previous)=>{
  const initial=answer(question,language,previous)
  if(initial.status!=='abstained')return initial
  const plan=analyzeQuery(question)
  if(plan.block||plan.follow)return initial
  const retry=alias(plan.normal)
  if(!retry)return initial
  const result=answer(retry,language,previous)
  if(result.status!=='answered'||result.items.some(i=>i.hit.record.concept_id.startsWith('human:')))return initial
  return result
}
