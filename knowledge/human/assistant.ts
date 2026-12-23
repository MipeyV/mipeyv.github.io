import { normalize } from '../../src/matching'
import { analyzeQuery } from '../queryV2'
import type { AssistantAnswer, ConversationContext } from '../assistant'
import type { Language } from '../schema'
import { humanRecordById, humanSourceById } from './catalog'

const choice=['trajectory-choice'],trajectory=['trajectory-dut','trajectory-ats','trajectory-choice','trajectory-potential']
const engineering=['engineering-coordination','engineering-abstraction','engineering-realisation']
const success=['success-goals','success-individual','success-values']
const environment=['work-learning','work-initiative','work-stimulation','work-balance']
const aiPhilosophy=['ai-augmentation','ai-time-allocation','ai-learning','ai-critical-thinking']
const impact=['impact-transparency','impact-accessibility','impact-engineering','impact-openness']
const learningAdaptation=['adaptation-listening','adaptation-reconstruction','adaptation-strengths','adaptation-alternatives']
const sensitiveTopic=/\b(?:handicap(?: visuel)?|deficience visuelle|malvoyance|malvoyant|visual impairment|vision impairment|visual disability|disability|low vision|visually impaired)\b/u
const partnerTopic=/\b(?:sa compagne|son couple|en couple|son projet de vie a deux|partenaire de vie|his (?:life )?partner|his girlfriend|his romantic relationship|in a relationship|does he have a partner|their life project|avec sa compagne)\b/u
const accessibilityTopic=/\b(?:accessibilite numerique|digital accessibility|accessibilite (?:au travail|informatique)|workplace accessibility|fonctionnalites? d[' ]accessibilite|accessibility features|besoin d[' ]un equipement specifique|need (?:for )?(?:any )?specific equipment|assistive (?:technology|equipment)|agrandissement (?:du texte|des caracteres)|text enlargement|text magnification)\b/u
// Only the specific approved topics can bypass the historical private-topic
// gate. Requests for additional personal/medical facts are always refused.
const otherPrivate=/\b(?:salary|salary expectations|compensation|wages?|income|earnings|salaire|remuneration|revenus?|pretentions salariales|phone|telephone|numero de telephone|email|e-mail|adresse personnelle|adresse privee|home address|private address|his address|residence|where does he live|ou habite|birth(?:day|date|place)?|date de naissance|age|aged|nationalite|nationality|citizenship|visa|religion|certifications?|certificat|certifie|certified|work authorization|permis de travail|medical|medicaux|medecin|doctor|diagnos(?:tic|tique|is|ed)|pathologie|disease|maladie|traitement|treatment|pronostic|prognosis|hereditaire|hereditary|genetic|genetique|chirurgie|surgery|acuite|acuity|pourcentage de vision|percentage of vision|blindness severity|vision loss percentage|health|sante|cause du handicap|cause of (?:his |the )?(?:disability|impairment)|why is he (?:blind|disabled)|pourquoi est-il (?:malvoyant|handicape)|conduire|driving|drive|will he (?:read|see)|severity|how severe|degre de vision|degree of vision|condition medicale|medical condition|are his eyes|est-il aveugle|is he blind|physical capacity|capacite physique|legal blindness|medical record|dossier medical|nom de sa compagne|prenom de sa compagne|identite de sa compagne|partner[' ]s name|name of his partner|who is his partner|qui est sa compagne|his partner[' ]s (?:age|job|address)|sa compagne travaille|profession de sa compagne|metier de sa compagne|job of his partner|partner[' ]s occupation|marital status|marie|married|children|enfants|family details|details familiaux)\b/u
const followCue=/^(?:et\b|and\b|what about\b|qu[' ]en est-il\b)/u
const previousHuman=(previous:ConversationContext)=>previous.conceptIds?.filter(id=>id.startsWith('human:'))??[]
const related=(previous:ConversationContext,prefix:string)=>previousHuman(previous).some(id=>id.startsWith(`human:${prefix}`))
const unknown=(question:string,language:Language):AssistantAnswer=>({language,query:question,status:'abstained',context:{},contextual:false,items:[],message:language==='fr'?'Les témoignages approuvés et les sources publiques disponibles ne documentent pas cette information.':'The approved testimonies and available public sources do not document this information.'})

// Deliberate, explainable FR/EN editorial intent routes. These select approved
// paragraph IDs and never index personal testimonies in a general search.
function personalRoute(text:string,previous:ConversationContext):string[]|null {
  const partner=partnerTopic.test(text),visual=sensitiveTopic.test(text),accessibility=accessibilityTopic.test(text)
  const follow=followCue.test(text)&&related(previous,'adaptation-')&&/\b(?:peinture|painting|toucher|touch|ecole|school|cours|lessons?|ecoute|listening|memoire|memory|concentration|strategies|adaptation|adaptation methods|alternatives)\b/u.test(text)
  if(partner&&(visual||accessibility))return []
  if(partner){
    if(/\b(?:name|nom|prenom|s[' ]appelle|called|identite|identity|profession|occupation|job|where|ou habite|lieu|age|nationalite|nationality|etudes|education|details prives|private details|vie professionnelle de sa compagne|activite professionnelle de sa compagne|carriere de sa compagne|professional life of (?:his |the )?partner|partner[' ]s (?:career|work|employment|professional life)|travaille-t-elle)\b/u.test(text))return []
    return ['trajectory-partner']
  }
  if(accessibility&&!visual&&!/\b(?:utilise|utilisent|utilisation|uses?|using|his|son|ses|lui|besoin|need|does he|a-t-il|est-il)\b/u.test(text))return null
  if(accessibility&&!visual&&/\b(?:site web|website|portfolio|application|interface|app)\b/u.test(text)&&!/\b(?:utilise-t-il|does he use|his own|son environnement de travail)\b/u.test(text))return null
  if(accessibility&&!visual&&/\b(?:impact societal|social impact|societal impact|monde plus transparent|more transparent world)\b/u.test(text))return null
  if(!visual&&!accessibility&&!follow)return null
  if(visual&&/\b(?:causes? (?:his |the )?(?:visual impairment|disability)|origine (?:de son|du) handicap|why does he have|pourquoi a-t-il ce handicap|quel degre|how severe|quelles? couleurs?|which colou?rs?|what colou?rs?|discrimination|statut (?:juridique|administratif|legal)|reconnaissance administrative|rqth|invalidite|legal disability status|disability status|legal recognition)\b/u.test(text))return []
  if(/\b(?:can he|could he|will he|will his|is he able to|est-il capable|peut-il|pourra-t-il|pourrait-il|pronostic|diagnostic|niveau|level|proficiency|score|percentage|pourcentage)\b/u.test(text)&&! /\b(?:need (?:for )?(?:any )?specific equipment|besoin d[' ]un equipement specifique)\b/u.test(text))return []
  if(/\b(?:equipement specifique|specific equipment|assistive equipment|materiel specifique)\b/u.test(text))return ['accessibility-equipment']
  if(/\b(?:zoom|agrandissement|magnification|text enlargement|fonctionnalites? d[' ]accessibilite|digital accessibility features|accessibility features)\b/u.test(text)||accessibility&&!visual)return ['accessibility-tools']
  if(/\b(?:peinture|painting|toucher|touch|site-management internship|stage en conduite de travaux)\b/u.test(text))return ['adaptation-site','adaptation-alternatives']
  if(/\b(?:apprentissage|apprendre|ecole|cours|ecoute|learning|learn|school|lesson|listening|reconstruction|reconstruire|reconstruct)\b/u.test(text))return learningAdaptation
  if(/\b(?:atouts|memoire|concentration|abstraction|strengths|memory|concentration)\b/u.test(text))return ['adaptation-strengths','adaptation-alternatives']
  if(/\b(?:evalue|evaluation|assessed|assessment)\b/u.test(text)&&/\b(?:competences|skills|contributions|apprentissage|learning)\b/u.test(text))return ['accessibility-evaluation']
  if(/\b(?:autonomie|autonomy|autonomous|independence)\b/u.test(text))return ['accessibility-autonomy','accessibility-tools']
  if(/\b(?:apparent|visible|interactions|noticeable)\b/u.test(text))return ['accessibility-visibility']
  if(/\b(?:strategies|adaptation|adapt|adapter|alternativ|alternative paths)\w*\b/u.test(text))return ['adaptation-alternatives','adaptation-strengths']
  if(visual&&/\b(?:quel est son handicap|what is his (?:visual impairment|disability)|does he have (?:a )?(?:visual impairment|disability)|a-t-il un handicap|impact|affect\w*|perception|couleurs?|colou?rs?|distance|contraintes?|constraints?|difficult(?:y|ies)|difficultes|decris|describe)\b/u.test(text))return ['adaptation-visual']
  return []
}
function publicRoute(text:string,previous:ConversationContext):string[] {
  const ai=/\b(?:ia|ai|intelligence artificielle|artificial intelligence)\b/u.test(text)
  const follow=followCue.test(text)
  // More precise attributes take precedence over broad themes. A thematic
  // question can select approved paragraphs from several distinct fiches.
  if(/\b(?:telecom paris|centralesupelec)\b/u.test(text)&&/\b(?:choisi|choix|choisir|choose|chose|choice|admis|admission|admitted|pourquoi|why)\b/u.test(text))return choice
  if(/\bats\b/u.test(text)&&/\b(?:parcours|trajectoire|trajectory|journey|change|changed|seconde chance|second chance|apres le dut|after the dut|redresse|methode de travail)\b/u.test(text)&&! /\b(?:concours|ranking|rank|rang|classement national)\b/u.test(text))return ['trajectory-dut','trajectory-ats','trajectory-potential']
  if(/\b(?:parcours|trajectoire|trajectory|educational journey|educational path)\b/u.test(text)&&! /\b(?:mlops|python|sql|chez|assurance|company|experience in|experience en|salaire)\b/u.test(text)&&! /\b(?:projet|project|competence|skill)\b/u.test(text))return trajectory
  if(/\b(?:reussite|succes|success)\b/u.test(text)&&/\b(?:universel\w*|universal)\b/u.test(text))return ['success-individual','success-values']
  if(/\b(?:reussite|succes|success)\b/u.test(text)&&/\b(?:philosophie|philosophy|definition|valeurs|values|reussir|succeed|objectif|goals|meaning)\b/u.test(text))return success
  if(/\b(?:fondements du numerique|foundations of digital|digital foundations|electronique|electromagnetisme|electronics|electromagnetism|photonique|photonics|quantum physics|physique quantique|architecture des processeurs|processor architecture|theorie de l[' ]information|information theory)\b/u.test(text)&&/\b(?:telecom paris|decouvert|discover|discovered|fondements|foundations)\b/u.test(text))return ['curiosity-digital']
  if(ai&&/\b(?:generative|generatif|generative ai|ia generative)\b/u.test(text)&&/\b(?:curiosite|curiosity|nourri|renforce|strengthened|exploration)\b/u.test(text))return ['learning-generative-ai','learning-components']
  if(/\b(?:curiosite scientifique|scientific curiosity|curiosite intellectuelle|intellectual curiosity)\b/u.test(text))return ['curiosity-origins','curiosity-civil-science','curiosity-principles']
  if(/\b(?:boites? noires?|black boxes?)\b/u.test(text))return ['learning-black-boxes','learning-components']
  if(!ai&&/\b(?:philosophie de l[' ]apprentissage|learning philosophy|approach to learning|demarche d[' ]apprentissage)\b/u.test(text))return ['learning-components','learning-generative-ai','curiosity-principles']
  if(/\b(?:conduite de travaux|construction site management|site management)\b/u.test(text)&&/\b(?:coordonne|coordonner|coordination|coordinate|coordinating|project management|gestion de projet|s[' ]inspire|draw on)\b/u.test(text))return ['engineering-coordination','engineering-realisation']
  if(/\b(?:problemes? complexes?|complex problems?|systemes? complexes?|complex systems?)\b/u.test(text)&&/\b(?:demarche|approch\w*|concoit|concevoir|design|approach|resoudre|solve|conception|tackle)\b/u.test(text))return engineering
  if(follow&&related(previous,'engineering-')&&/\b(?:outils?|tools?|expertises?|experts?)\b/u.test(text))return ['engineering-realisation']
  if(/\b(?:to spend time|allocation du temps|time allocation|allocate (?:his |one[' ]s )?time|alloue[^ ]* .{0,15}temps)\b/u.test(text)||ai&&/\b(?:temps|time)\b/u.test(text)&&/\b(?:productivite|productivity|allou\w*|allocat\w*|valeur|value)\b/u.test(text))return ['ai-time-resource','ai-time-allocation']
  if(ai&&/\b(?:distingu\w*|difference|separe|differenc\w*)\b/u.test(text)&&/\b(?:autonom\w*|without ai|sans ia)\b/u.test(text)&&/\b(?:assist\w*|avec ia|with ai)\b/u.test(text))return ['responsible-autonomy']
  if(ai&&/\b(?:cahier des charges|specifications?|criteres d[' ]acceptation|acceptance criteria|objectifs mesurables|measurable objectives|encadr\w*|frame)\b/u.test(text)&&/\b(?:tache|task|deleg\w*|ia|ai)\b/u.test(text))return ['responsible-specifications','responsible-verification']
  if(ai&&/\b(?:learn\w*|appren\w*|connaissances|knowledge)\b/u.test(text)&&/\b(?:verifi\w*|verify|verification|results?|resultats?|trust|confiance|critique|critical)\b/u.test(text))return ['ai-learning','ai-critical-thinking','responsible-verification']
  if(ai&&/\b(?:responsable|responsible|fiabilite|reliability|verify|verifi\w*|confiance|trust|critique|critical thinking)\b/u.test(text))return ['responsible-specifications','responsible-verification','ai-critical-thinking']
  if(ai&&/\b(?:philosophie|philosophy|approche|approach|utilisation|using ai|usage)\b/u.test(text)&&! /\b(?:projet|project|niveau|level|proficiency|experience)\b/u.test(text))return aiPhilosophy
  if(ai&&/\b(?:accelerateur d[' ]apprentissage|learning accelerator|aide .{0,15}apprendre|helps? .{0,15}learn|democratisation|democratisation of knowledge|democratization|transparence des connaissances)\b/u.test(text))return ['ai-learning','ai-democratisation','ai-critical-thinking']
  if(ai&&/\b(?:delegation|delegu\w*|delegate|augmentation|augmenting|augmenter)\b/u.test(text))return ['ai-augmentation','responsible-specifications','responsible-verification']
  if(/\b(?:equilibre de vie|work.life balance|ambition professionnelle|professional ambition|objectifs personnels|personal goals)\b/u.test(text)&&/\b(?:ambition|concil|balance|coher|personal|personnel|evolu|progress)\w*\b/u.test(text))return ['work-balance']
  if(/\b(?:environnement professionnel|professional environment|work environment|milieu professionnel|workplace culture|type d[' ]equipe|kind of team|intellectual stimulation|stimulation intellectuelle)\b/u.test(text))return environment
  if(/\b(?:secteur particulier|particular industry|ouverture professionnelle|broad professional outlook|professionnellement ouvert|professional openness|open across industries)\b/u.test(text))return ['impact-openness']
  if(/\b(?:impact societal|social impact|societal impact|monde plus transparent|more transparent world|impact sur la societe)\b/u.test(text))return impact
  if(follow&&related(previous,'ai-')&&/\b(?:verification|verifier|verify|trust|confiance|fiabilite|reliability)\b/u.test(text))return ['responsible-verification','ai-critical-thinking']
  return []
}
export function createHumanAssistant(base:(question:string,language:Language,previous?:ConversationContext)=>AssistantAnswer){
  return function answer(question:string,language:Language,previous:ConversationContext={}):AssistantAnswer {
    const plan=analyzeQuery(question),text=normalize(question)
    if(plan.block==='injection'||otherPrivate.test(text))return unknown(question,language)
    const explicitPersonal=personalRoute(text,previous)
    let concepts=explicitPersonal??publicRoute(text,previous)
    // Do not turn a request for a level, duration or objective mastery into a
    // personal testimonial. Only the explicit qualitative distinction is safe.
    const individualLevel=plan.skills.length>0||/\b(?:niveau|level|proficiency|pourcentage|percentage|score|rating|certification)\b/u.test(text)
    const qualitativeAutonomy=concepts.includes('responsible-autonomy')&&!individualLevel
    const professionalAspiration=concepts.includes('work-initiative')&&!individualLevel
    if(plan.block==='dimension'&&!qualitativeAutonomy&&!professionalAspiration&&explicitPersonal===null)concepts=[]
    if(plan.intent==='assessment'&&!qualitativeAutonomy&&explicitPersonal===null)concepts=[]
    if(plan.intent==='duration'&&!/\b(?:to spend time|allocation du temps|time allocation)\b/u.test(text))concepts=[]
    if(explicitPersonal!==null&&!concepts.length)return unknown(question,language)
    if(concepts.length){
      const items=concepts.slice(0,5).flatMap(id=>{
        const record=humanRecordById.get(`human:${id}:${language}`)
        if(!record||(record.disclosure==='explicit_personal'&&explicitPersonal===null))return []
        const source=humanSourceById.get(record.source_id)
        if(!source)return []
        return [{title:record.title,text:record.summary,hit:{record,excerpt:record.content,source,score:1}}]
      })
      if(!items.length)return unknown(question,language)
      return {language,status:'answered',message:language==='fr'?'D’après les témoignages personnellement validés par Mickaël VO.':'According to the testimonies personally approved by Mickaël VO.',items,context:{conceptIds:items.map(item=>item.hit.record.concept_id)},contextual:followCue.test(text)&&previousHuman(previous).length>0,query:question}
    }
    return base(question,language,previousHuman(previous).length?{}:previous)
  }
}

export const welcomeQuestions:Record<Language,readonly string[]>={
 fr:['Pourquoi avoir choisi Télécom Paris ?','Quelle est sa démarche face à un problème complexe ?','Quelle est sa philosophie d’utilisation de l’IA ?','Quel environnement professionnel recherche-t-il ?','Comment distingue-t-il les compétences autonomes des compétences assistées par IA ?'],
 en:['Why did he choose Télécom Paris?','What is his approach to a complex problem?','What is his philosophy of using AI?','What professional environment is he looking for?','How does he distinguish autonomous skills from AI-assisted skills?'],
}
export function followupQuestions(answer:AssistantAnswer,language:Language):readonly string[]{
  if(answer.status!=='answered')return []
  const ids=answer.items.map(item=>item.hit.record.concept_id)
  if(ids.some(id=>id.startsWith('human:trajectory')))return language==='fr'?['Quelle est sa philosophie de la réussite ?','D’où vient sa curiosité scientifique ?']:['What is his philosophy of success?','Where does his scientific curiosity come from?']
  if(ids.some(id=>id.startsWith('human:engineering')))return language==='fr'?['Et quels outils et expertises ?','Quelle est sa philosophie d’utilisation de l’IA ?']:['And what tools and expertise?','What is his philosophy of using AI?']
  if(ids.some(id=>id.startsWith('human:ai-')||id.startsWith('human:responsible-')))return language==='fr'?['Comment encadre-t-il une tâche déléguée à l’IA ?','Comment distingue-t-il les compétences autonomes des compétences assistées par IA ?']:['How does he frame a task delegated to AI?','How does he distinguish autonomous skills from AI-assisted skills?']
  if(ids.some(id=>id.startsWith('human:work-')||id.startsWith('human:impact-')))return language==='fr'?['Comment concilie-t-il l’ambition professionnelle et son équilibre de vie ?','Quel impact sociétal souhaite-t-il avoir ?']:['How does he reconcile professional ambition and work-life balance?','What social impact does he seek?']
  if(ids.some(id=>id.startsWith('human:')))return [welcomeQuestions[language][1],welcomeQuestions[language][3]]
  if(ids.filter(id=>id.startsWith('project:')).length>1)return language==='fr'?['Et lequel concerne la finance ?','Quels résultats sont indiqués pour Financial-MDL ?']:['And which one relates to finance?','What results are reported for Financial-MDL?']
  return [welcomeQuestions[language][1],welcomeQuestions[language][3]]
}
