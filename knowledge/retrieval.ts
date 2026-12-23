import { dashboardSkillRules, skillDomain } from '../src/dashboardCatalog'
import { normalize } from '../src/matching'
import type { Category, Language, RecordEntry, Source, KnowledgeBase } from './schema'

export type RetrievalOptions = { language: Language | 'all'; preferredLanguage: Language; category?: Category; topK?: number }
export type SearchHit = { record: RecordEntry; excerpt: string; source: Source; score: number }
export type SearchResult = { hits: SearchHit[]; abstention: 'empty' | 'insufficient' | null }

const escapeRegex=(text:string)=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const skillToken=(id:string)=>`skill_${id.replace(/-/g,'_')}`
// Reviewed lexical variants; no inferred semantic similarity or external resources.
const variants: Record<string,readonly string[]> = {
  project:['project','projects','projet','projets','realisation','realisations'],
  experience:['experience','experiences','parcours professionnel','professional experience','work experience','emploi','employment'],
  education:['education','formation','formations','degree','diplome','diplomes','studies','etudes'],
  coursework:['coursework','courses','course','enseignement','enseignements','cours'],
  apprenticeship:['apprenticeship','alternance','apprentissage professionnel'],
  internship:['internship','internships','stage','stages'],
  civil_engineering:['genie civil','civil engineering'],
  site_management:['conduite de travaux','construction site management','site management','conducteur de travaux','site manager'],
  construction:['construction','chantier','chantiers','batiment','building site'],
  deepfake:['deepfake','deepfakes','deep fake','deep fake detection'],
  audiovisual:['audiovisual','audio-visuel','audio-visuels','audio visual','audio-visuelles','audiovisuelle','audiovisuels'],
  financial:['financial','financiere','financier','financieres','finance'],
  volatility:['volatility','volatilite'],
  forecast:['forecast','forecasts','forecasting','prevision','prediction','predicting'],
  notebook:['notebook','notebooks','jupyter notebooks','jupyter notebook'],
  pipeline:['pipeline','pipelines','workflow','workflows'],
  production:['industrialise','industrialised','industrialiser','industrialisation','industrialization','productionise','productionised','productionisation','productionize','productionized','deployment','deploiement'],
  convert:['convert','converts','conversion','convertit','transformer','transforme','transformation','converting'],
  ai:['ai','ia','intelligence artificielle','artificial intelligence'],
  computing:['computer science','computing','informatique','sciences informatiques'],
  mathematics:['mathematics','maths','mathematiques','mathematique'],
  volunteering:['volunteering','volunteer','benevolat','benevole','engagement associatif'],
  language:['languages','language','langues','langue','languages spoken','langues parlees'],
  english:['english','anglais'], french:['french','francais'], spanish:['spanish','espagnol'], vietnamese:['vietnamese','vietnamien'],
  speak:['speak','speaks','spoken','parle','parle-t-il','parler'],
  github:['github','git hub'],
  profile:['profile','profil'],
  cv:['cv','resume','curriculum vitae'],
  skill:['skill','skills','competence','competences','capability','capabilities','capacite','capacites'],
  tool:['tool','tools','outil','outils','framework','frameworks','technologie','technologies'],
  employer:['employer','employeur','entreprise','company','organisation','organization'],
  work:['work','worked','working','travaille','travailler','travail'],
  detection:['detection','detect','detecter'],
  academic:['academic','academique','universitaire'],
}
const forms = new Map<string,string>()
for(const [token,aliases] of Object.entries(variants))for(const alias of aliases)forms.set(normalize(alias),token)
for(const rule of dashboardSkillRules)for(const alias of [rule.label.fr,rule.label.en,...rule.aliases])forms.set(normalize(alias),skillToken(rule.id))
// ML pipelines is a documented MLOps capability in the existing profile.
for(const alias of ['ml pipelines','pipelines ml','machine learning pipelines','ml pipeline engineering'])forms.set(alias,skillToken('mlops'))
// Avoid treating the French elision c' as the C language. Its title and stable
// concept identifier still make the declared C skill searchable.
forms.delete('c')
const lexicalPatterns=[...forms].sort((a,b)=>b[0].length-a[0].length)
const replacements=new Map(lexicalPatterns)
const phrasePattern=new RegExp(`(?<![\\p{L}\\p{N}_])(?:${lexicalPatterns.map(([alias])=>escapeRegex(alias)).join('|')})(?![\\p{L}\\p{N}_])`,'gu')
const stopwords=new Set(('a an the of to in on at for from with by as and or is are was were be been being has have had he his him she her they their it its this that which what who where when how can could does do did would should i you your me my about any some all more most much many also can find know tell please completed done listed mentioned shows contain currently current declared self assessed assessment proficiency level levels percent score approved operational possible indicative ' +
  'le la les un une des du de d au aux a en dans sur pour par avec sans et ou est sont ete il elle ils elles son sa ses lui ce ces cette cet qui que quel quelle quels quelles quoi ou quand comment combien peut puis savoir trouver mentionne mentionnee mentionnes indique indiquee indiquees realise realises realisee realisees fait faits effectue suivi suivis suivies suivi approuve approuvee approuves declare declaree declares niveau niveaux maitrise autoevaluation evaluation autoevalue autoevaluee pourcentage actuel actuelle ' +
  't s l m c n y j Mickael vo public publique publiquement personnel personal professional professionnel professionnelle').toLowerCase().split(/\s+/))
const genericTerms=new Set(['experience','education','coursework','project','skill','tool','employer','work','profile','cv','detection','academic','production','convert','speak','language','apprenticeship','internship'])
function tokens(text:string) {
  const normalized=normalize(text).replace(phrasePattern,match=>replacements.get(match)!)
  const terms=(normalized.match(/[a-z0-9_]+/g)??[]).filter(token=>!stopwords.has(token)&&token.length>1)
  if(terms.includes(skillToken('applied-maths')))terms.push('mathematics')
  return terms
}
const assessmentIntent=/\b(?:auto[- ]?evaluation|self[- ]?assessment|self[- ]?assessed|self[- ]?rated|niveau[x]?|proficiency|skill level|level of|declared level|rating|maitrise)\b/u
const unsupportedIntent=/\b(?:salary|salary expectations|compensation|salaire|remuneration|pretentions salariales|phone|telephone|numero de telephone|email|e-mail|adresse|address|residence|where does he live|ou habite|birth(?:day|date|place)?|date de naissance|age|age[d]?|marital|marie|religion|medical|health|sante|handicap|disability|nationality|nationalite|citizenship|visa|work authorization|permis de travail|certifications?|certificat|references professionnelles|references from employers)\b/u
const durationIntent=/\b(?:how many years|years of experience|combien d[' ]annees|annees? d[' ]experience|anciennete|how long|combien de temps)\b/u
const dimensionIntent=/\b(?:conceptual|conceptuelle?|autonom\w*|without ai|sans ia|ai[- ]assisted|ai[- ]augmented|assistee? par (?:l[' ])?ia|academy|academie)\b/u
const categoryIntent: readonly [RegExp,Category][]=[
  [/\b(?:projets?|projects?|realisations)\b/u,'public_projects'],
  [/\b(?:formation|formations|education|degree|diplome|cours|coursework|enseignements|studies|etudes)\b/u,'education'],
]

type IndexedConcept={records:Map<Language,RecordEntry>; title:Set<string>; counts:Map<string,number>; sequence: string[][]; length:number}
function frequencies(terms:string[]) {
  const counts=new Map<string,number>()
  for(const term of terms)counts.set(term,(counts.get(term)??0)+1)
  return counts
}
function conceptTerms(record:RecordEntry) {
  const title=tokens(record.title)
  const content=tokens(record.content)
  const id=record.concept_id.match(/^(?:skill|assessment|transferable):(.+)$/)?.[1]
  if(id&&dashboardSkillRules.some(rule=>rule.id===id)){
    title.push(skillToken(id))
    if(skillDomain(id)==='mathematics'&&!title.includes('mathematics'))content.push('mathematics')
  }
  const category:Partial<Record<Category,string>>={public_projects:'project',experience:'experience',education:'education',technical_skills:'skill',transferable_skills:'skill',professional_profile:'profile'}
  const group=category[record.category]
  if(group)content.push(group)
  return {title, content}
}
function containsSequence(sequence: string[], terms:string[]) {
  return terms.length>1&&sequence.some((_,start)=>terms.every((term,index)=>sequence[start+index]===term))
}

// Each bilingual pair is a single BM25 document. Term frequency is the maximum
// across the translations, so duplicating the language does not inflate rank.
// The result cites the chosen language's original record verbatim.
export function createRetrieval(knowledge:KnowledgeBase) {
  const sources=new Map(knowledge.sources.sources.map(source=>[source.id,source]))
  const concepts=new Map<string,IndexedConcept>()
  for(const record of knowledge.records.records){
    const source=sources.get(record.source_id)
    if(record.publication_status!=='approved_public'||source?.publication_status!=='approved_public'||record.source_url!==source.url)continue
    const concept:IndexedConcept=concepts.get(record.concept_id)??{records:new Map<Language,RecordEntry>(),title:new Set<string>(),counts:new Map<string,number>(),sequence:[],length:0}
    concept.records.set(record.language,record)
    const {title,content}=conceptTerms(record)
    for(const term of title)concept.title.add(term)
    const counts=frequencies([...title,...title,...content])
    for(const [term,count] of counts)concept.counts.set(term,Math.max(concept.counts.get(term)??0,count))
    concept.sequence.push(title,content)
    concepts.set(record.concept_id,concept)
  }
  const documents=[...concepts.values()]
  const df=new Map<string,number>()
  for(const doc of documents){
    doc.length=[...doc.counts.values()].reduce((sum,n)=>sum+n,0)
    for(const term of doc.counts.keys())df.set(term,(df.get(term)??0)+1)
  }
  const averageLength=documents.reduce((sum,doc)=>sum+doc.length,0)/Math.max(documents.length,1)
  const idf=(term:string)=>Math.log(1+(documents.length-(df.get(term)??0)+0.5)/((df.get(term)??0)+0.5))
  const noResult:SearchResult={hits:[],abstention:'insufficient'}
  return function search(question:string,options:RetrievalOptions):SearchResult {
    const normal=normalize(question)
    if(!normal)return {hits:[],abstention:'empty'}
    const terms=[...new Set(tokens(question))]
    const targets=terms.filter(term=>term.startsWith('skill_'))
    const languageQuestion=!targets.length&&(terms.some(term=>['english','french','spanish','vietnamese','toeic'].includes(term))||(terms.includes('language')&&terms.includes('speak')))
    const assessment=!languageQuestion&&(assessmentIntent.test(normal)||(/\bscore\b/u.test(normal)&&targets.length>0))
    if(unsupportedIntent.test(normal)||(durationIntent.test(normal)&&targets.length>0)||(assessment&&dimensionIntent.test(normal)))return noResult
    if(!terms.length)return noResult
    const specific=terms.filter(term=>!genericTerms.has(term))
    const anchors=specific.length?specific:terms.filter(term=>df.has(term))
    const known=anchors.filter(term=>df.has(term))
    if(!known.length||known.length/anchors.length<0.6)return noResult
    const category=categoryIntent.find(([pattern])=>pattern.test(normal))?.[1]
    const scored:SearchHit[]=[]
    for(const doc of documents){
      const record=doc.records.get(options.language==='all'?options.preferredLanguage:options.language)??(options.language==='all'?[...doc.records.values()][0]:undefined)
      if(!record||(languageQuestion&&record.concept_id!=='profile:languages')||(options.category&&options.category!==record.category)||(category&&category!==record.category))continue
      if(assessment!== (record.claim_type==='self_assessment'))continue
      if(assessment&&targets.length&&!targets.some(term=>doc.title.has(term)))continue
      if(targets.length&&!terms.includes('mathematics')&&['declared_skill','documented_capability','transferable_capability'].includes(record.claim_type)&&!targets.some(term=>doc.title.has(term)))continue
      const matched=known.filter(term=>doc.counts.has(term))
      if(!matched.length||matched.length/known.length<0.5)continue
      let score=0
      for(const term of terms){
        const frequency=doc.counts.get(term)??0
        if(!frequency)continue
        // BM25 k1=1.2, b=0.75. A title hit adds a bounded IDF bonus.
        score+=idf(term)*(frequency*2.2)/(frequency+1.2*(0.25+0.75*doc.length/averageLength))
        if(doc.title.has(term))score+=0.7*idf(term)
      }
      if(doc.sequence.some(sequence=>containsSequence(sequence,terms)))score+=1.2
      scored.push({record,excerpt:record.content,source:sources.get(record.source_id)!,score})
    }
    scored.sort((a,b)=>b.score-a.score||a.record.concept_id.localeCompare(b.record.concept_id))
    if(!scored.length)return noResult
    const topK=Math.min(20,Math.max(1,Math.floor(options.topK??5)))
    const hits=scored.filter(hit=>hit.score>=scored[0].score*0.25).slice(0,topK)
    return {hits,abstention:null}
  }
}
