import sourceText from './testimonies.md?raw'
import { validateKnowledge } from '../schema'
import type { Category, Language, RecordEntry, Source, RecordCatalog, SourceCatalog } from '../schema'

export const HUMAN_KNOWLEDGE_VERSION='1.2.0'
const revision='f2efd46406d0865e97a5afb3cc8fec9a3315a11c'
export type EditorialKind='autobiographical'|'value'|'conviction'|'aspiration'|'self_description'
export type Disclosure='conversation'|'explicit_personal'
export type HumanRecord=RecordEntry & { editorial_kind:EditorialKind; disclosure:Disclosure; fiche:string; paragraph:number; summary:string }
type Concept = readonly [id:string,kind:EditorialKind,fr:string,en:string,restricted?:true]
type Fiche={number:string; category:Category; concepts:readonly Concept[]}
// Each concept corresponds to exactly one original paragraph in both languages.
// The two summaries are editorial third-person restitution, never an inferred fact.
const fiches:readonly Fiche[]=[
 {number:'01',category:'personal_background',concepts:[
 ['trajectory-dut','autobiographical','Après le lycée, ses admissions souhaitées en prépa n’ont pas abouti. Il a intégré un DUT Génie civil, où il s’est intéressé à la construction malgré un manque de motivation dans le cadre pédagogique.','After high school, he did not obtain the preparatory-class admissions he hoped for. He entered a civil engineering DUT, where he became interested in construction despite a lack of motivation in the educational setting.'],
 ['trajectory-ats','autobiographical','La CPGE ATS lui a offert une seconde chance. Il indique avoir redressé ses résultats, validé son diplôme et repensé sa méthode de travail, passant de l’avant-dernière place de sa promotion de DUT à la deuxième place en prépa.','The ATS preparatory class gave him a second chance. He says he improved his results, completed his diploma and reconsidered his working methods, moving from second-to-last in his DUT cohort to second in the preparatory class.'],
 ['trajectory-choice','autobiographical','Admis à CentraleSupélec et à Télécom Paris, il a choisi Télécom Paris pour les mathématiques appliquées et l’IA, mais aussi pour préserver un environnement personnel favorable à sa réussite.','Admitted to CentraleSupélec and Télécom Paris, he chose Télécom Paris for applied mathematics and AI, as well as to preserve a personal environment conducive to his success.'],
 ['trajectory-partner','autobiographical','Il explique que son parcours s’inscrit également dans un projet de vie construit avec sa compagne, fondé sur le soutien mutuel et l’engagement durable.','He explains that his journey is also part of a life project built with his partner, based on mutual support and long-term commitment.',true],
 ['trajectory-potential','conviction','Son parcours lui a appris que les performances passées ne déterminent pas nécessairement le potentiel futur.','His journey taught him that past performance does not necessarily define future potential.'],
 ]},
 {number:'02',category:'professional_faq',concepts:[
 ['success-goals','value','Pour lui, réussir consiste à atteindre ses propres objectifs sans que leur réalisation ait d’externalités négatives pour les autres.','For him, success means achieving one’s own goals without generating negative externalities for others.'],
 ['success-individual','conviction','Il considère la réussite comme individuelle : chacun avance selon ses aspirations, ses limites et sa tolérance aux contraintes.','He sees success as individual: each person progresses according to their aspirations, limits and tolerance for constraints.'],
 ['success-values','value','Il accorde de l’importance à la cohérence avec ses objectifs et valeurs, et au respect de la liberté des autres.','He values consistency with one’s goals and values, and respect for others’ freedom to pursue theirs.'],
 ]},
 {number:'03',category:'research',concepts:[
 ['curiosity-origins','self_description','Depuis toujours, il cherche à comprendre le fonctionnement des objets et des phénomènes qu’il observe.','For as long as he can remember, he has sought to understand how the objects and phenomena he observes work.'],
 ['curiosity-civil-science','autobiographical','Le génie civil lui a permis de comprendre la construction de la conception à l’exécution, et la prépa d’approfondir les sciences fondamentales.','Civil engineering helped him understand construction from design and administrative procedures to execution; the preparatory class deepened his understanding of fundamental sciences.'],
 ['curiosity-digital','autobiographical','Il indique avoir découvert à Télécom Paris les fondements du numérique, notamment l’électronique, l’électromagnétisme, la physique quantique, la photonique, l’architecture des processeurs et la théorie de l’information.','He says he discovered the foundations of digital technology at Télécom Paris, including electronics, electromagnetism, quantum physics, photonics, processor architecture and information theory.'],
 ['curiosity-principles','value','Il aime relier les principes fondamentaux d’un système à ses applications concrètes, puis transmettre les connaissances acquises.','He enjoys connecting a system’s fundamental principles to practical applications and sharing the knowledge acquired.'],
 ]},
 {number:'04',category:'professional_faq',concepts:[
 ['learning-black-boxes','conviction','Il observe que les utilisateurs appréhendent souvent les technologies comme des boîtes noires.','He observes that users often approach technologies as black boxes.'],
 ['learning-components','value','Il apprécie de comprendre les composants d’une technologie, leurs interactions et les principes qui gouvernent leur fonctionnement.','He enjoys understanding a technology’s components, their interactions and the principles governing how they work.'],
 ['learning-generative-ai','self_description','Selon son témoignage, l’IA générative a renforcé sa curiosité en facilitant l’exploration de nouvelles disciplines et l’approfondissement des connaissances.','According to his testimony, generative AI has strengthened his curiosity by helping him explore new disciplines and deepen his knowledge.'],
 ]},
 {number:'05',category:'professional_faq',concepts:[
 ['engineering-coordination','conviction','Il s’inspire de la conduite de travaux : concevoir et coordonner un projet requiert, selon lui, de comprendre les contraintes, de connaître l’état de l’art et de poser les bonnes questions, même sans exécuter chaque tâche soi-même.','His experience in site management informs his approach: designing and coordinating a project requires understanding constraints, knowing the state of the art and asking the right questions, even without performing every task oneself.'],
 ['engineering-abstraction','self_description','Il explique transposer l’abstraction mathématique à la conception de systèmes complexes, en représentant un système par des dimensions et paramètres sur lesquels agir.','He says he applies mathematical abstraction to designing complex systems, representing a system through dimensions and parameters that can be acted upon.'],
 ['engineering-realisation','value','Il cherche les outils et expertises nécessaires pour passer du concept à la réalisation, en confrontant l’ambition aux possibilités réelles.','He seeks the tools and expertise needed to turn a concept into a concrete result, weighing ambition against actual possibilities.'],
 ]},
 {number:'06',category:'professional_faq',concepts:[
 ['ai-augmentation','conviction','Il considère l’IA comme un moyen d’augmenter les capacités humaines, comparable à la délégation au sein d’une équipe technique.','He regards AI as a tool for augmenting human capabilities, comparable to delegation in a technical team.'],
 ['ai-time-resource','value','L’expression « to spend time » l’inspire : il considère le temps comme une ressource à allouer intelligemment.','The expression “to spend time” inspires him to see time as a resource to allocate intelligently.'],
 ['ai-time-allocation','conviction','Il estime pertinent d’utiliser les outils efficaces afin de consacrer davantage de temps à la compréhension, à la conception et aux activités où la contribution humaine apporte le plus de valeur.','He considers it worthwhile to use efficient tools to devote more time to understanding problems, design and activities where human contribution adds the most value.'],
 ['ai-learning','conviction','Il voit aussi l’IA comme un accélérateur d’apprentissage : elle facilite l’accès aux connaissances et l’exploration de disciplines et de concepts complexes par le dialogue.','He also sees AI as an accelerator of learning, facilitating access to knowledge and exploration of disciplines and complex concepts through dialogue.'],
 ['ai-democratisation','conviction','Selon lui, l’IA contribue à démocratiser et rendre plus transparent le savoir, en facilitant l’accès à des informations et mécanismes complexes.','In his view, AI contributes to democratising knowledge and making it more transparent by improving access to complex information and mechanisms.'],
 ['ai-critical-thinking','value','Il souligne la nécessité de développer son esprit critique, de vérifier les informations et de construire sa propre compréhension.','He emphasises the need to develop critical thinking, verify information and build one’s own understanding.'],
 ]},
 {number:'07',category:'professional_faq',concepts:[
 ['responsible-specifications','value','Avant de déléguer une tâche à l’IA, il juge essentiel de définir un cahier des charges, des objectifs mesurables ou des critères d’acceptation.','Before delegating a task to AI, he considers it essential to define specifications, measurable objectives or acceptance criteria.'],
 ['responsible-understanding','conviction','Il considère que l’IA peut servir à la réalisation technique et à l’approfondissement des connaissances nécessaires pour comprendre la solution.','He believes AI can contribute to technical implementation and deeper knowledge needed to understand the solution.'],
 ['responsible-verification','value','Il souhaite comprendre, mesurer et critiquer le résultat. Selon lui, la confiance doit être proportionnée aux preuves de fiabilité et aux conséquences d’une erreur éventuelle.','He aims to understand, measure and critically assess the result. In his view, trust should be proportionate to evidence of reliability and the consequences of a possible error.'],
 ['responsible-autonomy','aspiration','Il distingue les compétences qu’il maîtrise de manière autonome de celles mobilisées avec assistance IA, et souhaite renforcer progressivement son autonomie.','He distinguishes skills he masters autonomously from those he can mobilise with AI assistance, and aims to strengthen his autonomy progressively.'],
 ]},
 {number:'08',category:'disability',concepts:[
 ['adaptation-visual','autobiographical','Il indique que son handicap visuel affecte sa perception des couleurs et sa capacité à distinguer les éléments à distance. Sa rareté lui a parfois donné le sentiment d’être à part.','He says his visual impairment affects his perception of colours and ability to distinguish things at a distance. Its rarity has sometimes made him feel different.',true],
 ['adaptation-listening','autobiographical','Depuis l’école primaire, il explique suivre principalement les cours par l’écoute et reconstruire mentalement les informations non distinguées à partir des indices disponibles.','Since primary school, he says he has followed lessons mainly through listening and mentally reconstructed information he could not distinguish from the clues available.',true],
 ['adaptation-reconstruction','conviction','Il compare aujourd’hui cette démarche à la reconstruction d’informations partiellement observées ou à la correction d’erreurs en IA.','He now likens that approach to reconstructing partially observed information or correcting errors in AI.',true],
 ['adaptation-strengths','self_description','Selon son témoignage, cette pratique a développé sa mémoire, sa concentration, son écoute active et sa capacité d’abstraction.','According to his testimony, this practice developed his memory, concentration, active listening and capacity for abstraction.',true],
 ['adaptation-site','autobiographical','Lors de son stage en conduite de travaux, il indique avoir utilisé le toucher pour apprécier des caractéristiques de surfaces dans le suivi du lot peinture.','During his site-management internship, he says he used touch to assess certain surface characteristics while monitoring the painting work package.',true],
 ['adaptation-alternatives','self_description','Il explique rechercher des chemins alternatifs lorsqu’une approche conventionnelle est inaccessible. Il reconnaît les obstacles et considère certaines capacités développées pour s’adapter comme des atouts.','He explains that he seeks alternative paths when conventional approaches are inaccessible. He acknowledges the obstacles and considers some abilities developed to adapt to them genuine assets.',true],
 ]},
 {number:'09',category:'accessibility',concepts:[
 ['accessibility-visibility','autobiographical','Il indique que son handicap visuel est peu apparent physiquement, bien qu’il puisse se manifester dans certaines interactions quotidiennes.','He says his visual impairment is not very apparent physically, although it may become noticeable in everyday interactions.',true],
 ['accessibility-autonomy','self_description','Il explique avoir toujours cherché à développer son autonomie et à s’adapter à son environnement.','He explains that he has always sought to develop his autonomy and adapt to his environment.',true],
 ['accessibility-tools','autobiographical','Dans le numérique, il utilise les fonctionnalités standards de zoom et d’agrandissement des caractères pour adapter son environnement de travail.','In digital environments, he uses standard zoom and text-enlargement features to adapt his working environment.',true],
 ['accessibility-equipment','autobiographical','Pour ses activités informatiques, il indique ne pas identifier actuellement de besoin d’équipement spécifique.','For his computing activities, he says that he currently identifies no need for specific equipment.',true],
 ['accessibility-evaluation','aspiration','Il souhaite être évalué sur ses compétences, sa capacité d’apprentissage et la qualité de ses contributions.','He wishes to be assessed on his skills, learning ability and the quality of his contributions.',true],
 ]},
 {number:'10',category:'professional_aspirations',concepts:[
 ['impact-transparency','aspiration','Il aimerait contribuer à un monde plus transparent, où chacun dispose de davantage de moyens pour comprendre les systèmes avec lesquels il interagit.','He would like to help build a more transparent world in which people have more means to understand the systems they interact with.'],
 ['impact-accessibility','value','Son expérience personnelle l’a sensibilisé à l’accessibilité, à la compréhension mutuelle et à la remise en question de fonctionnements établis.','His personal experience has made him aware of accessibility, mutual understanding and questioning established ways of doing things.'],
 ['impact-engineering','conviction','Il voit l’ingénierie comme un moyen d’améliorer les systèmes existants ou d’en imaginer de nouveaux.','He sees engineering as a way to improve existing systems or imagine new ones.'],
 ['impact-openness','aspiration','Il souhaite garder une ouverture professionnelle large afin d’identifier les domaines où sa contribution pourrait être utile.','He wishes to maintain a broad professional outlook to identify areas where he could make a useful contribution.'],
 ]},
 {number:'11',category:'professional_aspirations',concepts:[
 ['work-learning','aspiration','Il recherche un environnement professionnel où apprendre et progresser continuellement, sur les plans technique et humain.','He seeks a professional environment where he can continually learn and progress, technically and personally.'],
 ['work-initiative','aspiration','Il souhaite assez d’autonomie pour prendre des initiatives, expérimenter et proposer de nouvelles approches, tout en pouvant comprendre ses erreurs et progresser.','He would like enough autonomy to take initiatives, experiment and propose new approaches, while being able to understand his mistakes and progress.'],
 ['work-stimulation','aspiration','Il souhaite être stimulé intellectuellement, confronté à des problèmes nouveaux et entouré de personnes auprès desquelles apprendre.','He wants intellectual stimulation, new problems and people from whom he can learn.'],
 ['work-balance','value','Il souhaite que son ambition professionnelle reste cohérente avec ses objectifs personnels, et évoluer en préservant son entourage et son équilibre de vie.','He wants his professional ambition to remain consistent with his personal goals and to develop while preserving those around him and his work-life balance.'],
 ]},
]
const records:HumanRecord[]=[],sources:Source[]=[]
const sections=new Map([...sourceText.matchAll(/<a id="fiche-(\d{2})"><\/a>\n\n## Fiche \d{2} — ([^\n]+)\n\n### Français\n\n([\s\S]*?)\n\n### English\n\n([\s\S]*?)(?=\n\n<a id="fiche-|$)/g)].map(match=>[match[1],{title:match[2],fr:match[3].trim().split('\n\n'),en:match[4].trim().split('\n\n')}]))
for(const fiche of fiches){
  const section=sections.get(fiche.number)
  if(!section||section.fr.length!==fiche.concepts.length||section.en.length!==fiche.concepts.length)throw new Error(`Missing or unsegmented testimony ${fiche.number}`)
  const source:Source={id:`testimony:${fiche.number}`,url:`https://github.com/MipeyV/mipeyv.github.io/blob/main/knowledge/human/testimonies.md#fiche-${fiche.number}`,kind:'approved_link',language:'both',provenance:`Témoignage éditorial approuvé par Mickaël VO — fiche ${fiche.number} — ${section.title}; French original and faithful English translation`,evidence_ids:[],publication_status:'approved_public',version:HUMAN_KNOWLEDGE_VERSION}
  sources.push(source)
  for(const [index,[id,kind,fr,en,restricted]] of fiche.concepts.entries())for(const language of ['fr','en'] as const){
    const concept_id=`human:${id}`,paragraph=index+1
    records.push({id:`${concept_id}:${language}`,concept_id,language,category:fiche.category,title:language==='fr'?`Témoignage ${fiche.number} · ${paragraph}`:`Testimony ${fiche.number} · ${paragraph}`,content:section[language][index],claim_type:'statement',editorial_kind:kind,disclosure:restricted?'explicit_personal':'conversation',summary:language==='fr'?fr:en,fiche:fiche.number,paragraph,source_id:source.id,source_url:source.url,source_locator:language==='fr'?`Fiche ${fiche.number}, paragraphe ${paragraph} (original français)`:`Testimony ${fiche.number}, paragraph ${paragraph} (English translation)`,evidence_ids:[],related_source_ids:[],publication_status:'approved_public',version:HUMAN_KNOWLEDGE_VERSION})
  }
}
export const humanRecords=records
export const humanSources=sources
export const humanCatalog:{records:RecordCatalog;sources:SourceCatalog}={records:{version:HUMAN_KNOWLEDGE_VERSION,source_revision:revision,records},sources:{version:HUMAN_KNOWLEDGE_VERSION,source_revision:revision,sources}}
validateKnowledge(humanCatalog.sources,humanCatalog.records)
export const humanRecordById=new Map(records.map(record=>[record.id,record]))
export const humanSourceById=new Map(sources.map(source=>[source.id,source]))
export const editorialLabels:Record<EditorialKind,Record<Language,string>>={
 autobiographical:{fr:'Fait autobiographique déclaré',en:'Declared autobiographical fact'},value:{fr:'Valeur personnelle',en:'Personal value'},conviction:{fr:'Conviction personnelle',en:'Personal belief'},aspiration:{fr:'Aspiration déclarée',en:'Declared aspiration'},self_description:{fr:'Autoappréciation déclarée',en:'Declared self-description'},
}
