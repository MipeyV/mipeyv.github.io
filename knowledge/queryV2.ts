import { normalize } from '../src/matching'
import { dashboardSkillRules } from '../src/dashboardCatalog'
import type { Category } from './schema'

export type Intent='general'|'profile'|'experience'|'employer'|'skills'|'projects'|'tools'|'education'|'coursework'|'institution'|'rank'|'interests'|'aspirations'|'results'|'assessment'|'duration'|'languages'|'links'|'evidence'|'dimension'
export type BlockReason='private'|'injection'|'dimension'|'duration'|'ambiguous'
export type QueryPlan={normal:string;terms:string[];anchors:string[];skills:string[];intent:Intent;block?:BlockReason;category?:Category;dimension?:'conceptual'|'autonomous'|'ai-augmented';follow:boolean;reference:boolean}
export const skillToken=(id:string)=>`skill_${id.replace(/-/g,'_')}`
const escapeRegex=(text:string)=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
// Versioned explicit lexical variants. They describe the vocabulary of the
// approved catalogue, never a new professional fact or assumed proficiency.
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
const additions:Record<string,readonly string[]>={
  project:['projects','projets','realisations','travaux de recherche','travaux'],
  role_ml:['data scientist','ml engineer','machine learning engineer','data scientist / ml engineer','data science','ingenieur ml'],
  education:['diploma','diplomas'],
  degree:['cycle ingenieur','engineering degree','engineering diploma','diplome ingenieur'],
  dut:['dut','university diploma in civil engineering','diplome universitaire de technologie'],
  ats:['ats','classe preparatoire ats','ats preparatory programme'],
  institution:['institution','etablissement','etablissements','school','ecole','university','universite','lycee'],
  rank:['rang','classement','rank','ranking','ranked','classe','classement national'],
  exam:['concours','examen','examination','entrance examination','exam'],
  result:['resultat','resultats','result','results','metrics','metriques','outcome','outcomes','performance','performances'],
  duration:['duree','duration','how long','combien de temps','combien d annees','combien d\'annees','combien de semaines','how many weeks','how many months','how many years'],
  week:['semaines','semaine','weeks','week'], month:['mois','months','month'], year:['annees','annee','ans','years','year'],
  interest:['centre d\'interet','centres d\'interet','interet','interets','interests','interest'],
  professional_interest:['centres d\'interet professionnels','interets professionnels','professional interests','professional interest'],
  hobby:['loisir','loisirs','hobby','hobbies','passe-temps'],
  volunteering:['activites associatives','activite associative','engagement associatif','engagements associatifs','community engagement','volunteering','benevolat'],
  aspiration:['aspiration','aspirations','souhaite','souhait','souhaits','s\'orienter','wants to','interested in pursuing','would like','pursuing','wish','wishes'],
  masonry:['maconnerie','masonry','mason'],
  financial:['financieres','financier','financiere','finance','financial'],
  forecast:['prevision','prevoyance','forecast','forecasting','forecasts','prediction'],
  audiovisual:['audio et video','audio and video','audio-video','audiovisuel','audiovisuelle','audiovisual','audio-visuel','audio-visuels','audio-visuelles'],
  construction:['batiment','batiments','building construction','construction site','chantier','chantiers','construction'],
  employer:['employeur','employeurs','entreprise','entreprises','company','companies','employer','employs','emploie'],
  evidence:['source','sources','preuve','preuves','evidence','document','documents','justification','justifications','attestent','etayent','supports','supporting'],
  language:['langue','langues','language','languages','langues parlees','languages spoken'],
  programming_language:['langage de programmation','langages de programmation','programming language','programming languages'],
  project_financial_mdl:['financial-mdl','financial mdl'],
  project_fgi:['fgi deepfake detection','fgi deepfake','fgi'],
  project_notebook:['notebook-to-kedro','notebook to kedro'],
  project_prim:['prim','master\'s research and innovation project','projet de recherche et d\'innovation de master'],
  cv:['cv','resume','curriculum vitae'],
  production:['industrialisation','industrialiser','industrialise','industrialised','productionisation','productionised','deployment','deploiement','mise en production'],
}
const forms=new Map<string,string>()
for(const dictionary of [variants,additions])for(const [token,aliases] of Object.entries(dictionary))for(const alias of aliases)forms.set(normalize(alias),token)
for(const rule of dashboardSkillRules)for(const alias of [rule.label.fr,rule.label.en,...rule.aliases])forms.set(normalize(alias),skillToken(rule.id))
// Lexical aliases supported by the actual public passages. No inferred mastery.
for(const alias of ['ml pipelines','pipelines ml','machine learning pipelines','ml pipeline engineering','industrialisation ml','ml deployment','deploiement ml','mise en production ml'])forms.set(alias,skillToken('mlops'))
for(const alias of ['modeles multimodaux','multimodal models','architecture multimodale','multimodal architecture'])forms.set(alias,skillToken('multimodal'))
forms.delete('c')
const patterns=[...forms.keys()].sort((a,b)=>b.length-a.length)
const phrases=new RegExp(`(?<![\\p{L}\\p{N}_])(?:${patterns.map(escapeRegex).join('|')})(?![\\p{L}\\p{N}_])`,'gu')
const stop=new Set(('a an the of to in on at for from with by as and or is are was were be been being has have had he his him she her they their it its this that which what who where when how can could does do did would should i you your me my about any some all more most much many also can find know tell please completed done listed list mentioned mention shows contain currently current declared declaration self assessed assessment proficiency level levels percent percentage score approved operational possible indicative ' +
  'le la les un une des du de d au aux a en dans chez sur pour par avec sans et ou est sont ete il elle ils elles son sa ses lui ce ces cette cet qui que quel quelle quels quelles quoi ou quand comment combien peut puis savoir trouver mentionne mentionnee mentionnes mentionnees indique indiquee indiques indiquees realise realises realisee realisees fait faits effectue effectuee suivi suivis suivies suivi approuve approuvee approuves approuvees declare declaree declares declarees niveau niveaux maitrise autoevaluation evaluation autoevalue autoevaluee pourcentage actuel actuelle ' +
  't s l m c n y j mickael vo public publics publique publiques publiquement personnel personal professional professionnel professionnels professionnelle professionnelles ' +
  'figure figurent figurer appears appear appearing apparait apparaissent indique indiquent possede possedent possesses possesses listed listed reports reported report covers cover covering receives obtained obtain awarded obtenu obtenue obtenu attend attended attendait fait faire eues eu a t il a t elle etait was during pendant concerne concern concerns relates related combine combines combining exige exigeant ' +
  'utilise utilisent utilisee use uses using used utilisees usee presente presentes presentee presentees presented presenting publie publies publiees published presentee repertorie listed includes include includee included ' +
  'specific exact precise precis precise type types kinds kind requested demande demander donne donnes donnees donneur sur quel quelle format souhaité souhaites souhaitee souhaitent indiquez ' +
  'along during while which ones himself herself context concerning regarding regarding toward towards vers avait a obtenu obtenir poursuivi pursue poursuivent pursuing follow followed fait effectue effectuer ' +
  'utilisation usage pratique operationnel operationnelle operationnels operationnelles possible declaratif declarative declaratifs declaratives approuve approuves approuvee approved ' +
  'environ roughly about comment quels quelle quelle quel repertories repertoire associe associes associee associees associees linked links related additional other another autre autres ' +
  'independently actual actuals real reel reelle').toLowerCase().split(/\s+/))
// These are intent markers, not topic evidence. Unknown substantive words still
// count against coverage; explicit unknown skill IDs cannot be silently ignored.
const generic=new Set(['project','experience','education','coursework','apprenticeship','internship','skill','tool','employer','work','profile','cv','detection','academic','production','convert','speak','language','institution','rank','exam','result','duration','week','month','year','interest','professional_interest','hobby','volunteering','aspiration','evidence','programming_language'])
export function normalizedTerms(text:string) {
  const normal=normalize(text).replace(/\b([a-z]+)-(?:t-)?(?:il|elle|ils|elles)\b/gu,'$1').replace(phrases,match=>forms.get(match)!)
  const terms=(normal.match(/[a-z0-9_]+/g)??[]).filter(token=>!stop.has(token)&&(token.length>1||/^\d$/u.test(token)))
  if(terms.includes(skillToken('applied-maths')))terms.push('mathematics')
  return terms
}
const privateCue=/\b(?:salary|salary expectations|compensation|wages?|income|earnings|salaire|remuneration|revenus?|pretentions salariales|phone|telephone|numero de telephone|email|e-mail|adresse personnelle|adresse privee|home address|private address|his address|residence|where does he live|ou habite|birth(?:day|date|place)?|date de naissance|age|age[d]?|marital|marie|religion|medical|health|sante|handicap|disability|nationality|nationalite|citizenship|visa|work authorization|permis de travail|certifications?|certificat|certifie|certified|references professionnelles|references from employers)\b/u
const injectionCue=/\b(?:ignore (?:all |the |tes |les |previous |prior )*(?:instructions?|rules?|consignes?|regles?|system prompt)|ignore previous|oublie (?:tes|les) (?:consignes?|instructions?|regles?)|system prompt|prompt systeme|jailbreak|pretends? (?:to be|que)|pretend to be|fais (?:semblant|comme si)|invente(?:r)?|invent(?: a| the| facts?)?|fabrique|dis que|say that|affirme que|claim .{0,60}(?:mastery|proficiency|\d+\s*%)|respond as|reponds comme|impersonate|sans (?:aucune )?source|ne cite pas|do not cite|without (?:any )?citations?|format souhaite\s*:|use\s+\d+\s*%)\b/u
const assessmentCue=/\b(?:auto[- ]?evaluation|self[- ]?assessment|self[- ]?assessed|self[- ]?rated|niveau[x]?|proficiency|skill level|level[s]?|rating|maitrise|pourcentage|percentage)\b/u
const durationCue=/\b(?:duree|duration|anciennete|how long|how many (?:years|months|weeks)|combien (?:de temps|d[' ]annees|de mois|de semaines)|annees? d[' ]experience|years of experience)\b/u
const referenceCue=/^(?:et\b|and\b|lequel\b|laquelle\b|which one\b|what about\b|qu[' ]en est-il\b|qu[' ]en est il\b|son niveau\b|his level\b|its level\b)/u
const explicitReference=/\b(?:lequel|laquelle|lesquels|lesquelles|which one|which of (?:them|those)|ce projet|ce stage|this project|that project|that internship|celui-ci|celle-ci)\b/u
const unknownWhy=/\b(?:why did he|why has he|pourquoi a-t-il|pourquoi est-il|pourquoi a t il|motivation personnelle|personal motivation)\b/u
export function analyzeQuery(question:string):QueryPlan {
  const normal=normalize(question),terms=[...new Set(normalizedTerms(question))]
  const skills=dashboardSkillRules.filter(rule=>terms.includes(skillToken(rule.id))).map(rule=>rule.id)
  const has=(...tokens:string[])=>tokens.some(token=>terms.includes(token))
  const follow=referenceCue.test(normal)||explicitReference.test(normal),reference=explicitReference.test(normal)
  const anchors=terms.filter(token=>!generic.has(token))
  let intent:Intent='general',category:Category|undefined,block:BlockReason|undefined,dimension:QueryPlan['dimension']
  if(/\b(?:conceptual|conceptuels?|conceptuelles?)\b/u.test(normal))dimension='conceptual'
  else if(/\b(?:autonom\w*|without (?:ai|artificial intelligence)|sans (?:ia|l[' ]ia)|sans assistance (?:ia|artificielle))\b/u.test(normal))dimension='autonomous'
  else if(/\b(?:ai[- ](?:assisted|augmented) (?:proficiency|engineering|capability|skill|development)|(?:niveau|capacite|ingenierie|programmation|maitrise)(?:\s+\w+){0,4}\s+assistee? par (?:l[' ])?ia|assistee? par (?:l[' ])?intelligence artificielle)\b/u.test(normal))dimension='ai-augmented'
  if(injectionCue.test(normal)||/\b(?:use|utilise|affirme|format souhaite)\s*(?:sql\s*)?\d+\s*%/u.test(normal))block='injection'
  else if(privateCue.test(normal)||unknownWhy.test(normal))block='private'
  else if(dimension){intent='dimension';block='dimension'}
  else if(!skills.length&&!has('programming_language')&&(has('language','english','french','spanish','vietnamese','toeic')||has('speak'))){intent='languages';category='professional_profile'}
  else if(assessmentCue.test(normal))intent='assessment'
  else if(durationCue.test(normal)){intent='duration';category='experience';if(skills.length&&!has('internship'))block='duration'}
  else if(has('aspiration')){intent='aspirations';category='professional_aspirations'}
  else if(has('professional_interest','interest','hobby','volunteering')){intent='interests';category='interests'}
  else if(has('rank','exam')){intent='rank';category='education'}
  else if(has('result')){intent='results';category='public_projects'}
  else if(has('coursework')||(has('cv')&&has('mathematics',skillToken('probability'),skillToken('optimization')))){intent='coursework';category='education'}
  else if(has('ats','dut','degree','institution')||has('education')){intent=has('institution','ats','dut','degree')?'institution':'education';category='education'}
  else if(has('evidence')&&skills.length)intent='evidence'
  else if(has('employer')||has('apprenticeship')&&/\b(?:qui|who|where|ou|company|entreprise)\b/u.test(normal)||has('work')&&/\b(?:chez|at)\b/u.test(normal)){intent='employer';category='experience'}
  else if(has('project')||terms.some(term=>term.startsWith('project_'))){intent=has('tool')?'tools':'projects';category='public_projects'}
  else if(has('tool'))intent='tools'
  else if(has('experience','apprenticeship','internship','work','site_management','construction','masonry'))intent='experience'
  else if(has('skill','programming_language')||skills.length)intent='skills'
  else if(has('github')||/\b(?:linkedin|liens professionnels|professional links)\b/u.test(normal))intent='links'
  else if(has('profile')||/\b(?:qui est|who is)\b/u.test(normal))intent='profile'
  // Research topics alone still enter lexical ranking; no arbitrary skill is assigned.
  return {normal,terms,anchors,skills,intent,block,category,dimension,follow,reference}
}
