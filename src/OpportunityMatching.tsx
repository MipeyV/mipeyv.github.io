import { track } from './analytics'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { Evidence } from './candidateProfile'
import { analyzeOffer, extractRequirements, isReviewable, matchStatuses, priorities, MATCHING_RULES_VERSION } from './matching'
import type { ExperienceConstraint, MatchStatus, Priority, Requirement } from './matching'
import { DICTIONARY_VERSION } from './matchingRules'
import { dashboardSkillRules, dashboardSkillById, domainLabels, domains, DASHBOARD_VERSION } from './dashboardCatalog'
import type { SkillDomain } from './dashboardCatalog'
import { buildSkillsMatrix, compareSkill, dashboardMatchingCatalog, initialSimulation } from './skillsPotential'
import type { PersonalSkill, Simulation } from './skillsPotential'
import type { Language } from './profile'

const messages = {
  fr: {
    title: 'Tableau de bord des compétences', review: 'Détecter les exigences',
    reviewHelp: 'Lancez l’analyse des compétences détectées ou ajustez les exigences avant de comparer.',
    empty: 'Importez ou saisissez une offre pour détecter les exigences.',
    noRecognized: 'Aucune exigence sélectionnée. Vérifiez les extraits ou ajoutez une exigence à partir du texte.',
    skill: 'Compétence', priority: 'Priorité', include: 'Retenir pour l’analyse', unknownSkill: 'Non interprétée',
    sources: 'Extraits de l’offre', manualSource: 'Extrait exact de l’offre', sourceInvalid: 'Sélectionnez une compétence et recopiez un extrait exact de l’offre, sans caractéristique personnelle protégée.',
    add: 'Ajouter une exigence', analyze: 'Lancer l’analyse', reset: 'Redétecter depuis le texte',
    issue: { ambiguous: 'Mention ambiguë ou qualifiée, à vérifier.', unrecognized: 'Extrait non interprété, à vérifier.', conflict: 'Priorités contradictoires, à vérifier.', manual: 'Exigence ajoutée manuellement.', metadata: 'Métadonnée de l’offre, écartée par défaut.' },
    priorities: { required: 'Obligatoire', preferred: 'Souhaitable', unspecified: 'Priorité non précisée' },
    statuses: { DOCUMENTED: 'Documentée', DECLARED: 'Déclarée', TRANSFERABLE: 'Transférable', UNKNOWN: 'Information inconnue' },
    technical: 'Adéquation technique', transfer: 'Transférabilité des compétences', development: 'Potentiel de développement', aspirations: 'Alignement avec les aspirations',
    results: 'Résultats de l’analyse', insufficient: 'Informations insuffisantes',
    reviewed: 'Exigences distinctes retenues (dénominateur total)', excluded: 'Extraits ou exigences écartés du dénominateur', uninterpreted: 'Dont extraits non interprétés ou non confirmés', protected: 'Extraits exclus du périmètre de comparaison (caractéristiques protégées)',
    conflict: 'Priorités contradictoires regroupées sous « priorité non précisée ».',
    reviewCount: 'Sélectionnez les exigences à confirmer. Les extraits non retenus restent disponibles dans cette section.',
    basis: 'Chaque groupe utilise comme dénominateur le nombre de compétences distinctes retenues dans cette priorité. Le niveau, l’ancienneté et les qualifications restent à vérifier.',
    noTransfer: 'Aucune exigence retenue classée « Transférable » par le moteur.',
    developmentIntro: 'Domaines à explorer selon l’offre, avec les bases connexes identifiées lorsqu’elles existent. L’information inconnue appelle une vérification.',
    noFoundation: 'Aucune base connexe identifiée dans les règles actuelles.',
    aspirationIntro: 'Thèmes professionnels en commun avec les intérêts explicitement publiés. Les autres aspects de l’offre restent à discuter.',
    details: 'Correspondances et justifications', evidence: 'Preuves et éléments publics',
    explanation: { DOCUMENTED: 'Le profil public contient des éléments étayant cette compétence. Le niveau demandé reste à vérifier.', DECLARED: 'Cette compétence figure dans la liste publique des compétences déclarées.', TRANSFERABLE: 'La règle relie cette exigence à une capacité publique connexe. Son application dans ce contexte reste à confirmer.', UNKNOWN: 'Le profil public et les règles actuelles fournissent trop peu d’information pour conclure sur cette compétence.' },
    durationHeading: 'Contraintes d’ancienneté', durationStatus: 'Ancienneté demandée : non vérifiée', durationGeneral: 'Expérience professionnelle générale', durationAmbiguous: 'Formulation ou périmètre à vérifier', durationHelp: 'Les durées demandées sont examinées séparément des compétences. Les dates du parcours ne prouvent pas la durée d’utilisation d’une technologie.',
    minimum: 'Au moins', maximum: 'Au plus', more: 'Plus de', less: 'Moins de', range: 'à', year: 'an', years: 'ans', month: 'mois', months: 'mois',
    edit: 'Corriger les exigences', secondary: 'Extraits non interprétés et métadonnées', recognized: 'Exigences reconnues', selected: 'retenues',
    family: 'Synthèse par domaine', offerReference: 'Attendu · référence', currentLevel: 'Niveau relatif', learningPotential: 'Potentiel',
    reference: '100 % réf.', notSpecified: 'Non précisé', notAssessed: 'Non évalué', notEntered: 'Non renseigné', ambiguousLevel: 'Niveau ambigu',
    levelLabels: {notions:'Notions',familiarity:'Familiarité',knowledge:'Connaissance / pratique académique',operational:'Pratique opérationnelle',mastery:'Maîtrise / autonomie',advanced:'Expertise avancée'},
    scale: 'Échelle conventionnelle : 20 notions · 40 pratique académique · 60 utilisation opérationnelle · 80 autonomie · 100 expertise avancée. La familiarité vaut 30. La référence de l’offre est 100 %. Le niveau relatif est calculé par min(100, niveau actuel / niveau demandé × 100) lorsque les deux niveaux sont renseignés.',
    potentialScale: 'Indice de transférabilité : 80 fondements très proches, 50 partiellement transférables, 25 liens indirects. Le lien justifié le plus proche est retenu. Aucun indice sans preuve publique connexe. Cet indice ne prédit ni réussite ni durée d’apprentissage.',
    strength: {close:'Fondements très proches',partial:'Fondements partiellement transférables',indirect:'Fondements indirectement liés'},
    relationKinds: {theoretical:'Fondements théoriques',technical:'Compétences techniques',similar:'Technologies similaires',ecosystem:'Écosystème logiciel',method:'Méthodes transférables',experience:'Expérience professionnelle'},
    detailToggle:'Sources et justifications', matrix:'Référentiel personnel', matrixSearch:'Rechercher une compétence du profil', matrixDescription:'Autoévaluations opérationnelles déclaratives approuvées par Mickaël. Les références publiques et les évaluations sont distinctes.',
    simulation:'Activer la simulation locale', simulationNotice:'Simulation locale active — valeurs hypothétiques, non approuvées, effacées au rechargement. Elles ne constituent pas les niveaux de Mickaël VO.', simulationReset:'Effacer les valeurs simulées', simulated:'Simulé', simulationLevel:'Niveau simulé', assessment:'Autoévaluation approuvée', assessmentNote:'Évaluation opérationnelle déclarative, avec assistance IA possible. Les pourcentages sont indicatifs. Les trois dimensions restent à calibrer individuellement.', conceptual:'Maîtrise conceptuelle', autonomous:'Autonomie', augmented:'Capacité assistée par IA', academy:'Personal Engineering Academy', date:'Date d’évaluation', documentedDuration:'Ancienneté documentée', related:'Compétences connexes', evidenceMatrix:'Références du profil / CV',
    domain:'Domaine', status:'Statut', all:'Tous', sort:'Trier par', sortPriority:'Priorité', sortName:'Nom', sortPotential:'Potentiel décroissant', sortRelative:'Niveau relatif décroissant', shown:'Compétences affichées', noFiltered:'Aucune compétence ne correspond aux filtres.', potentialCount:'avec indice de potentiel', breakdown:'Répartition par priorité', explanationLevel:'Niveau attendu détecté dans le texte',
    version: 'Dictionnaire', rules: 'Règles', note: 'Cette comparaison aide à préparer un échange humain. Elle ne calcule aucun score global ni décision de recrutement.',
  },
  en: {
    title: 'Skills matching dashboard', review: 'Detect requirements',
    reviewHelp: 'Run the comparison of detected skills or review the requirements first.',
    empty: 'Import or enter a job description to detect requirements.',
    noRecognized: 'No requirement selected. Review the excerpts or add a requirement from the text.',
    skill: 'Skill', priority: 'Priority', include: 'Include in analysis', unknownSkill: 'Uninterpreted',
    sources: 'Job description excerpts', manualSource: 'Exact excerpt from the job description', sourceInvalid: 'Select a skill and copy an exact excerpt from the job description, free of protected personal characteristics.',
    add: 'Add a requirement', analyze: 'Run analysis', reset: 'Detect again from text',
    issue: { ambiguous: 'Ambiguous or qualified mention, review needed.', unrecognized: 'Uninterpreted excerpt, review needed.', conflict: 'Conflicting priorities, review needed.', manual: 'Manually added requirement.', metadata: 'Offer metadata, excluded by default.' },
    priorities: { required: 'Required', preferred: 'Preferred', unspecified: 'Priority unspecified' },
    statuses: { DOCUMENTED: 'Documented', DECLARED: 'Declared', TRANSFERABLE: 'Transferable', UNKNOWN: 'Information unknown' },
    technical: 'Technical fit', transfer: 'Skill transferability', development: 'Development potential', aspirations: 'Alignment with aspirations',
    results: 'Analysis results', insufficient: 'Insufficient information',
    reviewed: 'Distinct requirements included (total denominator)', excluded: 'Excerpts or requirements outside the denominator', uninterpreted: 'Of which uninterpreted or unconfirmed excerpts', protected: 'Excerpts excluded from comparison (protected characteristics)',
    conflict: 'Conflicting priorities grouped under “priority unspecified”.',
    reviewCount: 'Select the requirements to confirm. Excluded excerpts remain available in this section.',
    basis: 'Each group uses the number of distinct skills included at that priority as its denominator. Proficiency, seniority and qualifications need review.',
    noTransfer: 'No included requirement classified as “Transferable” by the matching engine.',
    developmentIntro: 'Areas to explore for this opportunity, with related foundations where identified. Unknown information calls for clarification.',
    noFoundation: 'No related foundation identified by the current rules.',
    aspirationIntro: 'Professional themes shared with explicitly published interests. Other aspects of the role remain open for discussion.',
    details: 'Matches and supporting evidence', evidence: 'Public evidence and references',
    explanation: { DOCUMENTED: 'The public profile contains evidence supporting this skill. The required proficiency remains to be verified.', DECLARED: 'This skill appears in the publicly declared skills list.', TRANSFERABLE: 'The rule connects this requirement to a related public capability. Its application in this context needs confirmation.', UNKNOWN: 'The public profile and current rules provide insufficient information to draw a conclusion about this skill.' },
    durationHeading: 'Experience duration requirements', durationStatus: 'Required experience duration: unverified', durationGeneral: 'General professional experience', durationAmbiguous: 'Wording or scope needs review', durationHelp: 'Requested durations are considered separately from skills. Career dates do not establish how long a particular technology was used.',
    minimum: 'At least', maximum: 'At most', more: 'More than', less: 'Less than', range: 'to', year: 'year', years: 'years', month: 'month', months: 'months',
    edit: 'Review requirements', secondary: 'Uninterpreted excerpts and metadata', recognized: 'Recognised requirements', selected: 'included',
    family: 'Summary by domain', offerReference: 'Required · reference', currentLevel: 'Relative level', learningPotential: 'Potential',
    reference: '100% ref.', notSpecified: 'Unspecified', notAssessed: 'Not assessed', notEntered: 'Not provided', ambiguousLevel: 'Ambiguous level',
    levelLabels: {notions:'Basic notions',familiarity:'Familiarity',knowledge:'Knowledge / academic practice',operational:'Operational practice',mastery:'Proficiency / autonomy',advanced:'Advanced expertise'},
    scale: 'Conventional scale: 20 basic notions · 40 academic practice · 60 operational use · 80 professional autonomy · 100 advanced expertise. Familiarity is 30. The job reference is 100%. Relative level uses min(100, current level / requested level × 100) when both levels are known.',
    potentialScale: 'Transferability index: 80 closely related foundations, 50 partly transferable foundations, 25 indirect links. The strongest evidenced relationship is used. No index without relevant public evidence. The index predicts neither success nor learning time.',
    strength: {close:'Closely related foundations',partial:'Partly transferable foundations',indirect:'Indirectly related foundations'},
    relationKinds: {theoretical:'Theoretical foundations',technical:'Related technical skills',similar:'Similar technologies',ecosystem:'Software ecosystem',method:'Transferable methods',experience:'Professional experience'},
    detailToggle:'Sources and explanations', matrix:'Personal skills matrix', matrixSearch:'Search profile skills', matrixDescription:'Operational self-assessments approved by Mickaël. Public references and assessments are distinct.',
    simulation:'Enable local simulation', simulationNotice:'Local simulation active — hypothetical, unapproved values, cleared on reload. These are not Mickaël VO’s assessed levels.', simulationReset:'Clear simulated values', simulated:'Simulated', simulationLevel:'Simulated level', assessment:'Approved self-assessment', assessmentNote:'Declarative operational assessment, with possible AI assistance. Percentages are indicative. The three dimensions require individual calibration.', conceptual:'Conceptual proficiency', autonomous:'Autonomous proficiency', augmented:'AI-assisted proficiency', academy:'Personal Engineering Academy', date:'Assessment date', documentedDuration:'Documented experience', related:'Related skills', evidenceMatrix:'Profile / CV references',
    domain:'Domain', status:'Status', all:'All', sort:'Sort by', sortPriority:'Priority', sortName:'Name', sortPotential:'Potential descending', sortRelative:'Relative level descending', shown:'Skills displayed', noFiltered:'No skills match the filters.', potentialCount:'with a potential index', breakdown:'Breakdown by priority', explanationLevel:'Requested level identified in the text',
    version: 'Dictionary', rules: 'Rules', note: 'This comparison supports a human conversation. It calculates no overall score or hiring decision.',
  },
} as const

const icons: Record<MatchStatus, string> = { DOCUMENTED: '✓', DECLARED: '●', TRANSFERABLE: '↔', UNKNOWN: '?' }
type Copy = typeof messages[Language]
const skillLabel = (id: string | null, language: Language) => id ? dashboardSkillById.get(id)?.label[language] ?? '' : ''

function Excerpts({ sources, label }: { sources: string[]; label: string }) {
  return <div className="matching-excerpts"><strong>{label}</strong><ul>{sources.map((source, i) => <li key={i}><q>{source}</q></li>)}</ul></div>
}
function EvidenceLinks({ evidence, label, descriptions = true }: { evidence: Evidence[]; label: string; descriptions?: boolean }) {
  if (!evidence.length) return null
  return <div className="matching-evidence"><strong>{label}</strong><ul>{evidence.map(source => <li key={source.id}><a href={source.href}>{source.title}</a>{descriptions && <p>{source.description}</p>}</li>)}</ul></div>
}
function Status({ status, copy }: { status: MatchStatus; copy: Copy }) {
  return <span className={'match-status ' + status.toLowerCase()}><span aria-hidden="true">{icons[status]}</span> {copy.statuses[status]}</span>
}
function durationLabel(constraint: ExperienceConstraint, language: Language, copy: Copy) {
  const amount = (months: number) => months % 12 === 0
    ? `${(months / 12).toLocaleString(language)} ${months === 12 ? copy.year : copy.years}`
    : `${months.toLocaleString(language)} ${months === 1 ? copy.month : copy.months}`
  switch (constraint.kind) {
    case 'minimum': return `${constraint.exclusive ? copy.more : copy.minimum} ${amount(constraint.minimumMonths!)}`
    case 'maximum': return `${constraint.exclusive ? copy.less : copy.maximum} ${amount(constraint.maximumMonths!)}`
    case 'range': return `${amount(constraint.minimumMonths!)} ${copy.range} ${amount(constraint.maximumMonths!)}`
    case 'specified': return amount(constraint.specifiedMonths!)
    case 'ambiguous': return copy.durationAmbiguous
  }
}
function DurationNotices({ constraints, language, copy }: { constraints: ExperienceConstraint[]; language: Language; copy: Copy }) {
  if (!constraints.length) return null
  return <section className="matching-notice" aria-label={copy.durationHeading}>
    <h4 className="matching-duration-heading">{copy.durationHeading}</h4>
    <p>{copy.durationHelp}</p>
    <ul className="matching-list">{constraints.map(constraint => <li key={constraint.id}>
      <strong>{copy.durationStatus}</strong>
      <p>{durationLabel(constraint, language, copy)} · {constraint.scope === 'skill' ? constraint.skillIds.map(id => skillLabel(id, language)).join(', ') : constraint.scope === 'general' ? copy.durationGeneral : copy.durationAmbiguous} · {copy.priorities[constraint.priority]}</p>
      <q>{constraint.source}</q>
    </li>)}</ul>
  </section>
}
type SimulationSetter = Dispatch<SetStateAction<Simulation>>
function setLocalValue(setSimulation:SimulationSetter,id:string,value:string) {
  setSimulation(previous=>{
    const values={...previous.values}
    if(value==='')delete values[id]
    else {const number=Number(value);if(!Number.isFinite(number)||number<0||number>100)return previous;values[id]=number}
    return {...previous,values}
  })
}
function LocalLevelInput({id,name,simulation,setSimulation,copy}:{id:string;name:string;simulation:Simulation;setSimulation:SimulationSetter;copy:Copy}) {
  return <label className="local-level-input"><span>{copy.simulationLevel}</span><input aria-label={`${copy.simulationLevel} ${name}`} type="number" min="0" max="100" step="any" value={simulation.values[id]??''} placeholder="—" onChange={event=>setLocalValue(setSimulation,id,event.target.value)} /><span>/ 100</span></label>
}
function Bar({label,value,description,tone}:{label:string;value:number|null;description:string;tone:'expected'|'current'|'potential'}) {
  return <div className={`skill-metric ${tone}`}>
    <span className="metric-label">{label}</span>
    <div className={`metric-track${value===null?' unassessed':''}`} role={value===null?undefined:'meter'} aria-label={`${label} — ${description}`} aria-valuemin={value===null?undefined:0} aria-valuemax={value===null?undefined:100} aria-valuenow={value??undefined}>
      {value!==null&&<span className="metric-fill" style={{width:`${value}%`}} />}
    </div>
    <p className="metric-value">{description}</p>
  </div>
}
function AssessmentDetails({skill,copy}:{skill:PersonalSkill;copy:Copy}) {
  const assessment=skill.assessment
  if(!assessment)return <p className="matching-muted">{copy.assessment} — {copy.notEntered}</p>
  const dimensions = [
    [copy.conceptual,assessment.conceptual_proficiency],
    [copy.autonomous,assessment.autonomous_proficiency],
    [copy.augmented,assessment.ai_augmented_proficiency],
  ] as const
  return <div className="assessment-details">
    <p><strong>{copy.assessment} — {assessment.operational_proficiency}/100</strong></p>
    <p className="matching-muted">{copy.assessmentNote}</p>
    <dl>{dimensions.map(([label,level])=><div key={label}><dt>{label}</dt><dd>{level===undefined?copy.notEntered:`${level}/100`}</dd></div>)}</dl>
    {assessment.academy&&<p>{copy.academy} — {assessment.academy.reference}</p>}
  </div>
}
function MatrixPanel({matrix,language,copy,simulation,setSimulation}:{matrix:PersonalSkill[];language:Language;copy:Copy;simulation:Simulation;setSimulation:SimulationSetter}) {
  const [query,setQuery]=useState('')
  const personal=matrix.filter(skill=>skill.personal)
  const calibrated=personal.filter(skill=>skill.approvedLevel!==null).length
  const panel=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    const openFromCitation=()=>{if(window.location.hash==='#personal-skills-matrix'&&panel.current)panel.current.open=true}
    openFromCitation()
    window.addEventListener('hashchange',openFromCitation)
    return ()=>window.removeEventListener('hashchange',openFromCitation)
  },[])
  const visible=personal.filter(skill=>`${skill.name} ${domainLabels[skill.domain][language]}`.toLocaleLowerCase(language).includes(query.toLocaleLowerCase(language)))
  return <details className="dashboard-disclosure matrix-panel" id="personal-skills-matrix" ref={panel}>
    <summary><strong>{copy.matrix}</strong><span>{calibrated}/{personal.length} {copy.assessment.toLocaleLowerCase(language)}</span></summary>
    <p className="matching-muted">{copy.matrixDescription}</p>
    <p className="matching-muted">{copy.assessmentNote}</p>
    <p className="matching-muted">{copy.scale}</p>
    <label className="matching-field matrix-search">{copy.matrixSearch}<input type="search" value={query} onChange={event=>setQuery(event.target.value)} /></label>
    <div className="matrix-entries">{visible.map(skill=><article key={skill.id} className="matrix-entry">
      <div><strong>{skill.name}</strong><p className="matching-muted">{domainLabels[skill.domain][language]}</p></div>
      <div><span className="metric-label">{copy.assessment}</span><strong>{skill.approvedLevel===null?copy.notEntered:`${skill.approvedLevel}/100`}</strong>{simulation.enabled&&<LocalLevelInput id={skill.id} name={skill.name} simulation={simulation} setSimulation={setSimulation} copy={copy}/>}</div>
      <div className="matching-muted">{copy.date} — {skill.assessmentDate??'—'}<br/>{copy.documentedDuration} — {skill.documentedExperienceMonths===null?'—':`${skill.documentedExperienceMonths} ${copy.months}`}</div>
      <details className="matrix-sources"><summary>{copy.evidenceMatrix}</summary><AssessmentDetails skill={skill} copy={copy}/><ul>{skill.evidence.map(item=><li key={item.id}><a href={item.href}>{item.title}</a></li>)}</ul>{skill.relatedSkillIds.length>0&&<p>{copy.related} — {skill.relatedSkillIds.map(id=>skillLabel(id,language)).join(' · ')}</p>}</details>
    </article>)}</div>
  </details>
}
function MatchDetails({ comparison, language, copy, simulation, setSimulation }: { comparison:ReturnType<typeof compareSkill>; language:Language; copy:Copy;simulation:Simulation;setSimulation:SimulationSetter }) {
  const {match,skill,expected,current,relative,potential,simulated}=comparison
  const percent=(value:number)=>`${value.toLocaleString(language,{maximumFractionDigits:1})} %`
  const expectedText=expected.tier?`${copy.reference} · ${copy.levelLabels[expected.tier]} (${expected.score}/100)`:`${copy.reference} · ${expected.ambiguity?copy.ambiguousLevel:copy.notSpecified}`
  const relativeText=relative===null?(current===null?copy.notEntered:`${simulated?copy.simulated:copy.assessment} ${current}/100 · ${copy.notAssessed}`):`${percent(relative)} · ${simulated?copy.simulated:copy.assessment} ${current}/100`
  const potentialText=potential.index===null?copy.notAssessed:`${potential.index}/100`
  return <article className="match-detail skill-dashboard-row">
    <div className="skill-row-grid">
      <div className="skill-identity"><h4>{skill.name}</h4><p className="matching-muted">{domainLabels[skill.domain][language]}</p><div className="skill-badges"><span className={`priority-badge ${match.requirement.priority}`}>{copy.priorities[match.requirement.priority]}</span><Status status={match.status} copy={copy}/></div>{skill.evidence.some(item=>item.source_id.startsWith('cv:'))&&<p className="matching-muted cv-reference">{language==='fr'?'Référence complémentaire : CV public':'Additional reference: public CV'}</p>}</div>
      <Bar label={copy.offerReference} value={expected.score===null?null:100} description={expectedText} tone="expected"/>
      <div><Bar label={copy.currentLevel} value={relative} description={relativeText} tone="current"/>{simulation.enabled&&<LocalLevelInput id={skill.id} name={skill.name} simulation={simulation} setSimulation={setSimulation} copy={copy}/>}</div>
      <div><Bar label={copy.learningPotential} value={potential.index} description={potentialText} tone="potential"/>{potential.index!==null&&<span className="potential-indicator"><span aria-hidden="true">!</span> {copy.strength[potential.strength!]}</span>}</div>
    </div>
    {match.experienceConstraints?.map(constraint=><p className="matching-issue duration-inline" key={constraint.id}><strong>{copy.durationStatus}</strong> — {durationLabel(constraint,language,copy)}</p>)}
    <details className="skill-explanation"><summary>{copy.detailToggle}</summary>
      <AssessmentDetails skill={skill} copy={copy}/>
      <Excerpts sources={match.requirement.sources} label={copy.sources}/>
      <p>{match.explanation?.[language]??copy.explanation[match.status]}</p>
      {expected.sources.length>0&&<Excerpts sources={expected.sources} label={copy.explanationLevel}/>}
      <EvidenceLinks evidence={match.evidence} label={copy.evidence}/>
      {skill.evidence.filter(item=>item.source_id.startsWith('cv:')).map(item=><p key={item.id}><a href={item.href}>{item.title}</a></p>)}
      {potential.justifications.length>0&&<div className="potential-evidence"><h5>{copy.learningPotential}</h5>{potential.justifications.map(edge=><article key={edge.id}><strong>{skillLabel(edge.from,language)} → {skill.name}</strong><p className="matching-muted">{copy.relationKinds[edge.kind]} · {copy.strength[edge.strength]} ({edge.index}/100)</p><p>{edge.explanation[language]}</p><ul>{edge.evidence.map(item=><li key={item.id}><a href={item.href}>{item.title}</a></li>)}</ul>{edge.context_url&&<a href={edge.context_url}>{language==='fr'?'Documentation technique associée':'Related technical documentation'}</a>}</article>)}</div>}
    </details>
  </article>
}

export default function OpportunityMatching({ text, language, busy, simulation, setSimulation }: { text:string;language:Language;busy:boolean;simulation:Simulation;setSimulation:SimulationSetter }) {
  const copy=messages[language]
  const [rows,setRows]=useState<Requirement[]|null>(null)
  const [protectedExcerpts,setProtectedExcerpts]=useState(0)
  const [experienceConstraints,setExperienceConstraints]=useState<ExperienceConstraint[]>([])
  const [analyzed,setAnalyzed]=useState(false)
  const [reviewOpen,setReviewOpen]=useState(false)
  const [priorityFilter,setPriorityFilter]=useState<Priority|'all'>('all')
  const [domainFilter,setDomainFilter]=useState<SkillDomain|'all'>('all')
  const [statusFilter,setStatusFilter]=useState<MatchStatus|'all'>('all')
  const [sort,setSort]=useState('priority')
  const resultsHeading=useRef<HTMLHeadingElement>(null)
  const results=useMemo(()=>analyzed&&rows?analyzeOffer(text,rows,language,dashboardMatchingCatalog):null,[analyzed,rows,text,language])
  const matrix=useMemo(()=>buildSkillsMatrix(language),[language])
  const comparisons=useMemo(()=>results?.matches.map(match=>compareSkill(match,matrix,language,simulation))??[],[results,matrix,language,simulation])
  useEffect(()=>{
    if (analyzed && resultsHeading.current) {
      resultsHeading.current.focus()
      track('matching_completed')
    }
  },[analyzed])
  const sortedSkills=useMemo(()=>[...dashboardSkillRules].sort((a,b)=>a.label[language].localeCompare(b.label[language],language)),[language])
  const visible=comparisons.filter(item=>(priorityFilter==='all'||item.match.requirement.priority===priorityFilter)&&(domainFilter==='all'||item.skill.domain===domainFilter)&&(statusFilter==='all'||item.match.status===statusFilter)).sort((a,b)=>{
    const rank=(item:typeof a)=>priorities.indexOf(item.match.requirement.priority)
    const name=()=>a.skill.name.localeCompare(b.skill.name,language)
    if(sort==='name')return name()
    if(sort==='potential')return (b.potential.index??-1)-(a.potential.index??-1)||rank(a)-rank(b)||name()
    if(sort==='relative')return (b.relative??-1)-(a.relative??-1)||rank(a)-rank(b)||name()
    return rank(a)-rank(b)||name()
  })
  function detect(open=true) {
    const extraction=extractRequirements(text,dashboardMatchingCatalog)
    setRows(extraction.requirements);setProtectedExcerpts(extraction.protectedExcerpts);setExperienceConstraints(extraction.experienceConstraints)
    setAnalyzed(false);setReviewOpen(open)
  }
  function run() { if(rows===null)detect(false);setAnalyzed(true) }
  function update(id:string,patch:Partial<Requirement>) {setRows(previous=>previous?.map(row=>row.id===id?{...row,...patch}:row)??null);setAnalyzed(false)}
  function add(){setRows(previous=>[...(previous??[]),{id:`manual-${previous?.length??0}`,skillId:null,priority:'unspecified',sources:[''],include:false,issue:'manual'}]);setReviewOpen(true);setAnalyzed(false)}
  const secondary=(row:Requirement)=>row.issue==='unrecognized'||row.issue==='metadata'
  function reviewRow(row:Requirement,i:number) {
    return <div key={row.id} className="matching-row compact-review-row">
      <label className="matching-check"><input type="checkbox" checked={row.include} disabled={!isReviewable(text,row,dashboardMatchingCatalog)} onChange={event=>update(row.id,{include:event.target.checked})}/><span>{copy.include}</span></label>
      <label className="matching-field">{copy.skill}<select aria-label={`${copy.skill} ${i+1}`} value={row.skillId??''} onChange={event=>update(row.id,{skillId:event.target.value||null,include:false})}><option value="">{copy.unknownSkill}</option>{sortedSkills.map(skill=><option key={skill.id} value={skill.id}>{skill.label[language]}</option>)}</select></label>
      <label className="matching-field">{copy.priority}<select aria-label={`${copy.priority} ${i+1}`} value={row.priority} onChange={event=>update(row.id,{priority:event.target.value as Priority})}>{priorities.map(priority=><option key={priority} value={priority}>{copy.priorities[priority]}</option>)}</select></label>
      {row.issue&&<p className="matching-issue compact-issue">{copy.issue[row.issue]}</p>}
      {row.issue==='manual'?<label className="matching-field review-source">{copy.manualSource}<textarea rows={2} value={row.sources[0]} onChange={event=>update(row.id,{sources:[event.target.value],include:false})}/></label>:<details className="review-source"><summary>{copy.sources}</summary><Excerpts sources={row.sources} label={copy.sources}/></details>}
      {row.issue==='manual'&&!isReviewable(text,row,dashboardMatchingCatalog)&&<p className="matching-muted review-source">{copy.sourceInvalid}</p>}
    </div>
  }
  return <section className="matching-panel skills-dashboard" aria-labelledby="matching-title">
    <div className="matching-heading"><div><h3 id="matching-title">{copy.title}</h3><p className="matching-muted">{text.trim()?copy.reviewHelp:copy.empty}</p></div><div className="dashboard-actions"><button type="button" className="btn primary" onClick={run} disabled={busy||!text.trim()}>{copy.analyze}</button><button type="button" className="btn outline" disabled={busy||!text.trim()} onClick={()=>rows?setReviewOpen(!reviewOpen):detect()}>{rows?copy.edit:copy.review}</button></div></div>
    <div className="dashboard-simulation"><label className="matching-check"><input type="checkbox" checked={simulation.enabled} onChange={event=>setSimulation(previous=>event.target.checked?{...previous,enabled:true}:initialSimulation)}/><span>{copy.simulation}</span></label>{simulation.enabled&&<button type="button" className="small-action" onClick={()=>setSimulation({enabled:true,values:{}})}>{copy.simulationReset}</button>}</div>
    {simulation.enabled&&<p className="matching-notice simulation-notice" role="status">{copy.simulationNotice}</p>}
    {rows&&<>
      {protectedExcerpts>0&&<p className="matching-notice">{copy.protected} — {protectedExcerpts}</p>}
      {!results&&<DurationNotices constraints={experienceConstraints} language={language} copy={copy}/>}
      <details className="dashboard-disclosure review-panel" open={reviewOpen} onToggle={event=>setReviewOpen(event.currentTarget.open)}>
        <summary><strong>{copy.edit}</strong><span>{rows.filter(row=>row.include).length} {copy.selected} / {rows.length} · {rows.filter(secondary).length} {copy.secondary.toLocaleLowerCase(language)}</span></summary>
        {!rows.some(row=>row.include)&&<p className="matching-notice">{copy.noRecognized}</p>}
        <fieldset className="matching-review" disabled={busy}>
          <legend className="matching-muted">{copy.reviewCount}</legend>
          {rows.map((row,i)=>!secondary(row)&&reviewRow(row,i))}
          {rows.some(secondary)&&<details className="dashboard-disclosure secondary-review"><summary><strong>{copy.secondary}</strong><span>{rows.filter(secondary).length}</span></summary>{rows.map((row,i)=>secondary(row)&&reviewRow(row,i))}</details>}
          <div className="matching-actions"><button type="button" className="btn outline" onClick={add}>{copy.add}</button><button type="button" className="small-action" onClick={()=>detect()}>{copy.reset}</button></div>
        </fieldset>
      </details>
    </>}
    {results&&<section className="matching-results" aria-labelledby="matching-results-title">
      <div className="dashboard-result-heading"><div><h3 id="matching-results-title" tabIndex={-1} ref={resultsHeading}>{copy.results}</h3><p className="matching-muted">{copy.note}</p></div><span className="dashboard-rules">v{MATCHING_RULES_VERSION}</span></div>
      <div className="dashboard-kpis" role="status"><div><span>{copy.reviewed}</span><strong>{results.matches.length}</strong></div>{matchStatuses.map(status=><div key={status}><Status status={status} copy={copy}/><strong>{results.matches.filter(match=>match.status===status).length}</strong></div>)}</div>
      <p className="matching-muted dashboard-excluded">{copy.excluded} — {results.excluded} · {copy.uninterpreted} — {results.uninterpreted}</p>
      {results.conflicting>0&&<p className="matching-notice">{copy.conflict}</p>}
      <h4 className="dashboard-subtitle">{copy.family}</h4>
      <div className="domain-summary">{domains.filter(domain=>comparisons.some(item=>item.skill.domain===domain)).map(domain=>{
        const items=comparisons.filter(item=>item.skill.domain===domain), required=items.filter(item=>item.match.requirement.priority==='required').length
        return <button type="button" className="domain-summary-card" key={domain} aria-pressed={domainFilter===domain} onClick={()=>setDomainFilter(domainFilter===domain?'all':domain)}><span>{domainLabels[domain][language]}</span><strong>{items.length}</strong><small>{required} {copy.priorities.required.toLocaleLowerCase(language)} · {items.filter(item=>item.potential.index!==null).length} {copy.potentialCount}</small></button>
      })}</div>
      <div className="dashboard-list-heading"><h4>{copy.technical}</h4><span className="matching-muted">{copy.shown} {visible.length}/{comparisons.length}</span></div>
      <div className="dashboard-filters">
        <label className="matching-field">{copy.priority}<select value={priorityFilter} onChange={event=>setPriorityFilter(event.target.value as Priority|'all')}><option value="all">{copy.all}</option>{priorities.map(priority=><option key={priority} value={priority}>{copy.priorities[priority]}</option>)}</select></label>
        <label className="matching-field">{copy.domain}<select value={domainFilter} onChange={event=>setDomainFilter(event.target.value as SkillDomain|'all')}><option value="all">{copy.all}</option>{domains.map(domain=><option key={domain} value={domain}>{domainLabels[domain][language]}</option>)}</select></label>
        <label className="matching-field">{copy.status}<select value={statusFilter} onChange={event=>setStatusFilter(event.target.value as MatchStatus|'all')}><option value="all">{copy.all}</option>{matchStatuses.map(status=><option key={status} value={status}>{copy.statuses[status]}</option>)}</select></label>
        <label className="matching-field">{copy.sort}<select value={sort} onChange={event=>setSort(event.target.value)}><option value="priority">{copy.sortPriority}</option><option value="name">{copy.sortName}</option><option value="potential">{copy.sortPotential}</option><option value="relative">{copy.sortRelative}</option></select></label>
      </div>
      <div className="dashboard-legend"><p>{copy.scale}</p><p>{copy.potentialScale}</p></div>
      <div className="dashboard-rows">{visible.length?visible.map(comparison=><MatchDetails key={comparison.match.requirement.skillId} comparison={comparison} language={language} copy={copy} simulation={simulation} setSimulation={setSimulation}/>):<p className="matching-notice">{comparisons.length?copy.noFiltered:copy.insufficient}</p>}</div>
      <DurationNotices constraints={results.experienceConstraints} language={language} copy={copy}/>
      <details className="dashboard-disclosure"><summary><strong>{copy.breakdown}</strong></summary><p className="matching-muted">{copy.basis}</p><div className="matching-groups">{results.groups.map(group=><div className="matching-group" key={group.priority}><h5>{copy.priorities[group.priority]} <span>(n = {group.total})</span></h5>{group.total?<dl>{matchStatuses.map(status=><div key={status}><dt><Status status={status} copy={copy}/></dt><dd>{group.counts[status]}/{group.total} ({(group.counts[status]/group.total).toLocaleString(language,{style:'percent',maximumFractionDigits:1})})</dd></div>)}</dl>:<p>{copy.insufficient}</p>}</div>)}</div></details>
      <div className="matching-dimensions dashboard-dimensions">
        <article className="matching-dimension"><h4>{copy.transfer}</h4>{results.transferable.length?<p>{results.transferable.map(match=>skillLabel(match.requirement.skillId,language)).join(' · ')}</p>:<p>{results.matches.length?copy.noTransfer:copy.insufficient}</p>}</article>
        <article className="matching-dimension"><h4>{copy.development}</h4><p>{comparisons.filter(item=>item.potential.index!==null).length}/{comparisons.length} {copy.potentialCount}</p><p className="matching-muted">{copy.developmentIntro}</p></article>
        <article className="matching-dimension"><h4>{copy.aspirations}</h4>{results.aspirations.length?<ul className="matching-list">{results.aspirations.map(match=><li key={match.id}><strong>{match.label[language]}</strong><details><summary>{copy.detailToggle}</summary><Excerpts sources={match.sources} label={copy.sources}/><EvidenceLinks evidence={match.evidence} label={copy.evidence}/></details></li>)}</ul>:<p>{copy.insufficient}</p>}</article>
      </div>
    </section>}
    <MatrixPanel matrix={matrix} language={language} copy={copy} simulation={simulation} setSimulation={setSimulation}/>
    <p className="matching-version">{copy.version} {DICTIONARY_VERSION} · {copy.rules} {MATCHING_RULES_VERSION} · Dashboard {DASHBOARD_VERSION}</p>
  </section>
}
