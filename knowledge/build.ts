import { candidateProfile } from '../src/candidateProfile'
import { links, profile } from '../src/profile'
import { dashboardSkillById } from '../src/dashboardCatalog'
import { approvedAssessments } from '../src/personalAssessments'
import { skillRules } from '../src/matchingRules'
import { normalize } from '../src/matchingV1'
import { cvHashes, cvSupplement } from './cvSupplement'
import { KNOWLEDGE_VERSION, SOURCE_REVISION, validateKnowledge } from './schema'
import type { Category, KnowledgeBase, Language, RecordEntry, Source } from './schema'

const languages = ['fr','en'] as const
const base = 'https://mipeyv.github.io/'
const publicUrl = (path: string) => new URL(path,base).href
const byId = <T extends {id:string}>(a:T,b:T) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0
const unique = (values: string[]) => [...new Set(values)]

// Build exclusively from the validated portfolio data and the reviewed CV
// supplements. External URLs are references only; no external content is fetched.
export function buildKnowledge(): KnowledgeBase {
  const sources: Source[]=[]
  const records: RecordEntry[]=[]
  function source(id:string,url:string,provenance:string,kind:Source['kind']='portfolio',language:Source['language']='both',evidenceIds:string[]=[],sha256?:string) {
    sources.push({id,url,kind,language,provenance,evidence_ids:evidenceIds,publication_status:'approved_public',version:KNOWLEDGE_VERSION,...(sha256?{sha256}:{})})
  }
  source('portfolio:top',publicUrl('#top'),'src/profile.ts — profile[language].eyebrow, headline, introduction, profile')
  source('portfolio:about',publicUrl('#about'),'src/profile.ts — profile[language].aboutTitle, about','portfolio','both',['aspirations'])
  source('portfolio:contact',publicUrl('#contact'),'src/profile.ts — profile[language].contactTitle, contactText, links')
  source('portfolio:skills',publicUrl('#skills'),'src/profile.ts — profile[language].skills','portfolio','both',['skills'])
  source('portfolio:opportunities',publicUrl('#opportunities'),'src/candidateProfile.ts — approved public capability index and sourceIds')
  source('portfolio:assessments',publicUrl('#personal-skills-matrix'),'src/personalAssessments.ts — owner-approved operational self-assessments')
  source('portfolio:interests',publicUrl('#top'),'src/profile.ts — profile[language].profile, Intérêts / Interests','portfolio','both',['career-interests'])
  for (const [kind,entries] of [['experience',profile.fr.experience],['education',profile.fr.education]] as const) for (const entry of entries) {
    source(`portfolio:${kind}:${entry.id}`,publicUrl('#'+entry.id),`src/profile.ts — profile[language].${kind}, id=${entry.id}`,'portfolio','both',[entry.id])
  }
  for (const project of profile.fr.projects) {
    source(`portfolio:project:${project.id}`,publicUrl('#'+project.id),`src/profile.ts — profile[language].projects, id=${project.id}`,'portfolio','both',[project.id])
    source(`repo:${project.id}`,project.url,`src/profile.ts — profile[language].projects, id=${project.id}, url`,'approved_link')
  }
  source('link:github',links.github,'src/profile.ts — links.github','approved_link')
  if (links.linkedIn) source('link:linkedin',links.linkedIn,'src/profile.ts — links.linkedIn','approved_link')
  for (const language of languages) {
    const path=links.cv[language]
    if (!path) throw new Error(`Missing approved CV for ${language}`)
    source(`cv:${language}`,publicUrl(path+'#page=1'),`src/profile.ts — links.cv.${language}; public${path}; reviewed visible page 1`,'public_cv',language,[],cvHashes[language])
  }
  const bySource=new Map(sources.map(item=>[item.id,item]))
  const evidenceSources=new Map(sources.flatMap(item=>item.evidence_ids.map(id=>[id,item.id] as const)))
  const references = (ids: readonly string[]) => ids.map(id=>{
    const ref=evidenceSources.get(id)
    if (!ref) throw new Error(`Unknown evidence ${id}`)
    return ref
  })
  function add(language:Language,concept:string,category:Category,title:string,content:string,sourceId:string,locator:string,claim:RecordEntry['claim_type']='statement',evidenceIds:string[]=[],related:string[]=[]) {
    const origin=bySource.get(sourceId)
    if(!origin) throw new Error(`Unknown source ${sourceId}`)
    records.push({id:`${concept}:${language}`,concept_id:concept,language,category,title,content,claim_type:claim,source_id:sourceId,source_url:origin.url,source_locator:locator,evidence_ids:unique(evidenceIds).sort(),related_source_ids:unique(related.filter(id=>id!==sourceId)).sort(),publication_status:'approved_public',version:KNOWLEDGE_VERSION})
  }
  for (const language of languages) {
    const copy=profile[language], candidate=candidateProfile(language), fr=language==='fr'
    const evidence = new Map(candidate.evidence.map(item=>[item.id,item]))
    const evidenceTitles = (ids: readonly string[]) => ids.map(id=>{
      const item=evidence.get(id)
      if(!item) throw new Error(`Missing public evidence ${id} (${language})`)
      return item.title
    }).join(' · ')
    const graduation=copy.profile.find(item=>item.label===(fr?'Diplôme visé':'Expected graduation'))
    if(!graduation) throw new Error(`Missing graduation summary ${language}`)
    add(language,'profile:introduction','professional_profile',copy.headline,[copy.eyebrow,copy.introduction,`${graduation.label} – ${graduation.value}`].join('\n'),'portfolio:top',`profile.${language}.eyebrow, introduction, profile (graduation)`)
    const approvedLinks=['link:github',...(links.linkedIn?['link:linkedin']:[])]
    add(language,'profile:professional-links','professional_profile',fr?'Liens professionnels publics':'Public professional links',[`${copy.github} – ${links.github}`,...(links.linkedIn?[`${copy.linkedInLabel} – ${links.linkedIn}`]:[])].join('\n'),'portfolio:contact',`links.github, links.linkedIn; profile.${language}.github, linkedInLabel`,'reference',[],approvedLinks)
    add(language,'profile:public-cv','professional_profile',copy.cvLabel,fr?'CV professionnel public approuvé en français (PDF, 1 page).':'Approved public professional CV in English (PDF, 1 page).',`cv:${language}`,'Page 1','reference')
    for (const [category,entries] of [['experience',copy.experience],['education',copy.education]] as const) for (const entry of entries) {
      add(language,`${category}:${entry.id}`,category,entry.title,[entry.organization,entry.date,entry.description].join('\n'),`portfolio:${category}:${entry.id}`,`profile.${language}.${category}[id=${entry.id}]`,'statement',[entry.id])
    }
    for(const project of copy.projects) {
      const repository=bySource.get(`repo:${project.id}`)
      if (repository?.url!==project.url) throw new Error(`Project URL differs by language: ${project.id}`)
      add(language,`project:${project.id}`,'public_projects',project.title,[project.category,project.description,`${fr?'Outils et domaines':'Tools and topics'} – ${project.tools.join(' · ')}`].join('\n'),`portfolio:project:${project.id}`,`profile.${language}.projects[id=${project.id}]`,'statement',[project.id],[`repo:${project.id}`])
    }
    // Use stable existing dictionary IDs to pair declared labels across languages.
    const declared=new Map<string,{label:string;group:string}>()
    for(const group of copy.skills) for(const label of group.items) {
      const rules=skillRules.filter(rule=>[rule.label.fr,rule.label.en,...rule.aliases].some(alias=>normalize(alias)===normalize(label)))
      if(rules.length!==1 || declared.has(rules[0].id)) throw new Error(`Unresolved/duplicate declared skill ${label} (${language})`)
      declared.set(rules[0].id,{label,group:group.title})
    }
    const documented=new Map(candidate.capabilities.filter(cap=>cap.relation==='documented').map(cap=>{
      const rules=skillRules.filter(rule=>rule.capability===cap.id)
      if(rules.length!==1) throw new Error(`Missing canonical capability ${cap.id}`)
      return [rules[0].id,cap] as const
    }))
    for (const id of unique([...declared.keys(),...documented.keys()])) {
      const rule=skillRules.find(item=>item.id===id)!
      const declaredSkill=declared.get(id), capability=documented.get(id)
      if(capability) {
        const evidenceIds=unique([...capability.sourceIds,...(declaredSkill?['skills']:[])])
        const label=capability.label === rule.label[language] ? capability.label : `${capability.label} (${rule.label[language]})`
        const content=fr?`Capacité documentée dans l’index du profil public : ${label}. Éléments publics : ${evidenceTitles(capability.sourceIds)}.`:`Documented capability in the public profile index: ${label}. Public evidence: ${evidenceTitles(capability.sourceIds)}.`
        add(language,`skill:${id}`,'technical_skills',label,content,'portfolio:opportunities',`candidateProfile('${language}').capabilities[id=${capability.id}]`,'documented_capability',evidenceIds,references(evidenceIds))
      } else if (declaredSkill) {
        const direct=rule.sources??[]
        const evidenceIds=unique(['skills',...direct])
        const content=fr?`Compétence déclarée dans le profil public, rubrique ${declaredSkill.group} : ${declaredSkill.label}.`:`Skill declared in the public profile, under ${declaredSkill.group}: ${declaredSkill.label}.`
        const supporting=direct.length?(fr?` Éléments publics associés : ${evidenceTitles(direct)}.`:` Related public evidence: ${evidenceTitles(direct)}.`):''
        add(language,`skill:${id}`,'technical_skills',declaredSkill.label,content+supporting,'portfolio:skills',`profile.${language}.skills[${declaredSkill.group}], ${declaredSkill.label}`,'declared_skill',evidenceIds,references(evidenceIds))
      }
    }
    for(const cap of candidate.capabilities.filter(item=>item.relation==='transferable')) {
      const content=fr?`Capacité transférable identifiée dans l’index public : ${cap.label}. Éléments connexes : ${evidenceTitles(cap.sourceIds)}.`:`Transferable capability identified in the public index: ${cap.label}. Related evidence: ${evidenceTitles(cap.sourceIds)}.`
      add(language,`transferable:${cap.id}`,'transferable_skills',cap.label,content,'portfolio:opportunities',`candidateProfile('${language}').capabilities[id=${cap.id}]`,'transferable_capability',[...cap.sourceIds],references(cap.sourceIds))
    }
    add(language,'aspiration:about','professional_aspirations',copy.aboutTitle,copy.about,'portfolio:about',`profile.${language}.about`,'statement',['aspirations'])
    // The first sentence describes interests; the professional contact links have their own record.
    add(language,'aspiration:professional-projects','professional_aspirations',copy.contactTitle,copy.contactText.split(/(?<=\.)\s+/u)[0],'portfolio:contact',`profile.${language}.contactText (first sentence)`)
    const interests=evidence.get('career-interests')
    if(!interests) throw new Error(`Missing approved interests ${language}`)
    add(language,'interest:professional','interests',interests.title,interests.description,'portfolio:interests',`profile.${language}.profile (${interests.title})`,'statement',['career-interests'])
    for (const [id, assessment] of Object.entries(approvedAssessments)) {
      if (!assessment) continue
      const rule=dashboardSkillById.get(id)
      if (!rule) throw new Error(`Unknown assessed skill ${id}`)
      const name=rule.label[language], level=assessment.operational_proficiency
      const title=fr?`Autoévaluation — ${name}`:`Self-assessment — ${name}`
      const content=fr?`${name} : ${level} % — autoévaluation opérationnelle déclarative approuvée par Mickaël VO, avec assistance IA possible. Valeur indicative. Les niveaux conceptuel, autonome et assisté par IA restent non renseignés.`:`${name}: ${level}% — declarative operational self-assessment approved by Mickaël VO, with possible AI assistance. Indicative value. Conceptual, autonomous and AI-assisted levels remain unprovided.`
      add(language,`assessment:${id}`,'technical_skills',title,content,'portfolio:assessments',fr?`Référentiel personnel → ${name}, autoévaluation approuvée`:`Personal skills matrix → ${name}, approved self-assessment`,'self_assessment')
    }
    for(const item of cvSupplement) add(language,item.concept_id,item.category,item.title[language],item.content[language],`cv:${language}`,item.source_locator[language],item.claim_type)
  }
  const knowledge: KnowledgeBase = {
    sources:{version:KNOWLEDGE_VERSION,source_revision:SOURCE_REVISION,sources:sources.sort(byId)},
    records:{version:KNOWLEDGE_VERSION,source_revision:SOURCE_REVISION,records:records.sort(byId)},
  }
  validateKnowledge(knowledge.sources,knowledge.records)
  return knowledge
}
