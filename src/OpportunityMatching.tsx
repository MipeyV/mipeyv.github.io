import { useEffect, useMemo, useRef, useState } from 'react'
import type { Evidence } from './candidateProfile'
import { analyzeOffer, extractRequirements, isReviewable, matchStatuses, priorities, skillById, MATCHING_RULES_VERSION } from './matching'
import type { ExperienceConstraint, Match, MatchStatus, Priority, Requirement } from './matching'
import { DICTIONARY_VERSION, skillRules } from './matchingRules'
import type { Language } from './profile'

const messages = {
  fr: {
    title: 'Vérifier et comparer les exigences', review: 'Détecter les exigences',
    reviewHelp: 'Les expressions reconnues sont proposées à partir du texte. Vérifiez les extraits, ajustez la compétence et la priorité, puis cochez les exigences à retenir.',
    empty: 'Importez ou saisissez une offre pour détecter les exigences.',
    noRecognized: 'Aucune exigence sélectionnée. Vérifiez les extraits ou ajoutez une exigence à partir du texte.',
    skill: 'Compétence', priority: 'Priorité', include: 'Retenir pour l’analyse', unknownSkill: 'Non interprétée',
    sources: 'Extraits de l’offre', manualSource: 'Extrait exact de l’offre', sourceInvalid: 'Sélectionnez une compétence et recopiez un extrait exact de l’offre, sans caractéristique personnelle protégée.',
    add: 'Ajouter une exigence', analyze: 'Lancer l’analyse', reset: 'Redétecter depuis le texte',
    issue: { ambiguous: 'Mention ambiguë ou qualifiée, à vérifier.', unrecognized: 'Extrait non interprété, à vérifier.', conflict: 'Priorités contradictoires, à vérifier.', manual: 'Exigence ajoutée manuellement.' },
    priorities: { required: 'Obligatoire', preferred: 'Souhaitable', unspecified: 'Priorité non précisée' },
    statuses: { DOCUMENTED: 'Documentée', DECLARED: 'Déclarée', TRANSFERABLE: 'Transférable', UNKNOWN: 'Information inconnue' },
    technical: 'Adéquation technique', transfer: 'Transférabilité des compétences', development: 'Potentiel de développement', aspirations: 'Alignement avec les aspirations',
    results: 'Résultats de l’analyse', insufficient: 'Informations insuffisantes',
    reviewed: 'Exigences distinctes retenues (dénominateur total)', excluded: 'Extraits ou exigences écartés du dénominateur', uninterpreted: 'Dont extraits non interprétés ou non confirmés', protected: 'Extraits exclus du périmètre de comparaison (caractéristiques protégées)',
    conflict: 'Priorités contradictoires regroupées sous « priorité non précisée ».',
    reviewCount: 'Sélectionnez les exigences à confirmer. Les extraits non retenus restent disponibles ci-dessus.',
    basis: 'Chaque groupe utilise comme dénominateur le nombre de compétences distinctes retenues dans cette priorité. Le niveau, l’ancienneté et les qualifications restent à vérifier.',
    noTransfer: 'Aucune relation transférable explicite identifiée parmi les exigences retenues.',
    developmentIntro: 'Domaines à explorer selon l’offre, avec les bases connexes identifiées lorsqu’elles existent. L’information inconnue appelle une vérification.',
    noFoundation: 'Aucune base connexe identifiée dans les règles actuelles.',
    aspirationIntro: 'Thèmes professionnels en commun avec les intérêts explicitement publiés. Les autres aspects de l’offre restent à discuter.',
    details: 'Correspondances et justifications', evidence: 'Preuves et éléments publics',
    explanation: { DOCUMENTED: 'Le profil public contient des éléments étayant cette compétence. Le niveau demandé reste à vérifier.', DECLARED: 'Cette compétence figure dans la liste publique des compétences déclarées.', TRANSFERABLE: 'La règle relie cette exigence à une capacité publique connexe. Son application dans ce contexte reste à confirmer.', UNKNOWN: 'Le profil public et les règles actuelles fournissent trop peu d’information pour conclure sur cette compétence.' },
    durationHeading: 'Contraintes d’ancienneté', durationStatus: 'Ancienneté demandée : non vérifiée', durationGeneral: 'Expérience professionnelle générale', durationAmbiguous: 'Formulation ou périmètre à vérifier', durationHelp: 'Les durées demandées sont examinées séparément des compétences. Les dates du parcours ne prouvent pas la durée d’utilisation d’une technologie.',
    minimum: 'Au moins', maximum: 'Au plus', more: 'Plus de', less: 'Moins de', range: 'à', year: 'an', years: 'ans', month: 'mois', months: 'mois',
    version: 'Dictionnaire', rules: 'Règles', note: 'Cette comparaison aide à préparer un échange humain. Elle ne calcule aucun score global ni décision de recrutement.',
  },
  en: {
    title: 'Review and compare requirements', review: 'Detect requirements',
    reviewHelp: 'Recognised expressions are suggested from the text. Review the excerpts, adjust the skill and priority, then select the requirements to include.',
    empty: 'Import or enter a job description to detect requirements.',
    noRecognized: 'No requirement selected. Review the excerpts or add a requirement from the text.',
    skill: 'Skill', priority: 'Priority', include: 'Include in analysis', unknownSkill: 'Uninterpreted',
    sources: 'Job description excerpts', manualSource: 'Exact excerpt from the job description', sourceInvalid: 'Select a skill and copy an exact excerpt from the job description, free of protected personal characteristics.',
    add: 'Add a requirement', analyze: 'Run analysis', reset: 'Detect again from text',
    issue: { ambiguous: 'Ambiguous or qualified mention, review needed.', unrecognized: 'Uninterpreted excerpt, review needed.', conflict: 'Conflicting priorities, review needed.', manual: 'Manually added requirement.' },
    priorities: { required: 'Required', preferred: 'Preferred', unspecified: 'Priority unspecified' },
    statuses: { DOCUMENTED: 'Documented', DECLARED: 'Declared', TRANSFERABLE: 'Transferable', UNKNOWN: 'Information unknown' },
    technical: 'Technical fit', transfer: 'Skill transferability', development: 'Development potential', aspirations: 'Alignment with aspirations',
    results: 'Analysis results', insufficient: 'Insufficient information',
    reviewed: 'Distinct requirements included (total denominator)', excluded: 'Excerpts or requirements outside the denominator', uninterpreted: 'Of which uninterpreted or unconfirmed excerpts', protected: 'Excerpts excluded from comparison (protected characteristics)',
    conflict: 'Conflicting priorities grouped under “priority unspecified”.',
    reviewCount: 'Select the requirements to confirm. Excluded excerpts remain available above.',
    basis: 'Each group uses the number of distinct skills included at that priority as its denominator. Proficiency, seniority and qualifications need review.',
    noTransfer: 'No explicit transferable relationship identified among the included requirements.',
    developmentIntro: 'Areas to explore for this opportunity, with related foundations where identified. Unknown information calls for clarification.',
    noFoundation: 'No related foundation identified by the current rules.',
    aspirationIntro: 'Professional themes shared with explicitly published interests. Other aspects of the role remain open for discussion.',
    details: 'Matches and supporting evidence', evidence: 'Public evidence and references',
    explanation: { DOCUMENTED: 'The public profile contains evidence supporting this skill. The required proficiency remains to be verified.', DECLARED: 'This skill appears in the publicly declared skills list.', TRANSFERABLE: 'The rule connects this requirement to a related public capability. Its application in this context needs confirmation.', UNKNOWN: 'The public profile and current rules provide insufficient information to draw a conclusion about this skill.' },
    durationHeading: 'Experience duration requirements', durationStatus: 'Required experience duration: unverified', durationGeneral: 'General professional experience', durationAmbiguous: 'Wording or scope needs review', durationHelp: 'Requested durations are considered separately from skills. Career dates do not establish how long a particular technology was used.',
    minimum: 'At least', maximum: 'At most', more: 'More than', less: 'Less than', range: 'to', year: 'year', years: 'years', month: 'month', months: 'months',
    version: 'Dictionary', rules: 'Rules', note: 'This comparison supports a human conversation. It calculates no overall score or hiring decision.',
  },
} as const

const icons: Record<MatchStatus, string> = { DOCUMENTED: '✓', DECLARED: '●', TRANSFERABLE: '↔', UNKNOWN: '?' }
type Copy = typeof messages[Language]
const skillLabel = (id: string | null, language: Language) => id ? skillById.get(id)?.label[language] ?? '' : ''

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
function MatchDetails({ match, language, copy }: { match: Match; language: Language; copy: Copy }) {
  return <article className="match-detail">
    <div className="match-detail-heading"><h4>{skillLabel(match.requirement.skillId, language)}</h4><Status status={match.status} copy={copy} /></div>
    <p className="matching-muted">{copy.priorities[match.requirement.priority]}</p>
    <Excerpts sources={match.requirement.sources} label={copy.sources} />
    <p>{match.explanation?.[language] ?? copy.explanation[match.status]}</p>
    {match.experienceConstraints?.map(constraint => <p className="matching-issue" key={constraint.id}><strong>{copy.durationStatus}</strong> — {durationLabel(constraint, language, copy)}</p>)}
    {match.status === 'TRANSFERABLE' && <p className="matching-muted">{copy.explanation.TRANSFERABLE}</p>}
    <EvidenceLinks evidence={match.evidence} label={copy.evidence} />
  </article>
}

export default function OpportunityMatching({ text, language, busy }: { text: string; language: Language; busy: boolean }) {
  const copy = messages[language]
  const [rows, setRows] = useState<Requirement[] | null>(null)
  const [protectedExcerpts, setProtectedExcerpts] = useState(0)
  const [experienceConstraints, setExperienceConstraints] = useState<ExperienceConstraint[]>([])
  const [analyzed, setAnalyzed] = useState(false)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const results = useMemo(() => analyzed && rows ? analyzeOffer(text, rows, language) : null, [analyzed, rows, text, language])
  useEffect(() => { if (analyzed) resultsHeading.current?.focus() }, [analyzed])
  const sortedSkills = useMemo(() => [...skillRules].sort((a, b) => a.label[language].localeCompare(b.label[language], language)), [language])

  function detect() {
    const extraction = extractRequirements(text)
    setRows(extraction.requirements)
    setProtectedExcerpts(extraction.protectedExcerpts)
    setExperienceConstraints(extraction.experienceConstraints)
    setAnalyzed(false)
  }
  function update(id: string, patch: Partial<Requirement>) {
    setRows(previous => previous?.map(row => row.id === id ? { ...row, ...patch } : row) ?? null)
    setAnalyzed(false)
  }
  function add() {
    setRows(previous => [...(previous ?? []), { id: `manual-${previous?.length ?? 0}`, skillId: null, priority: 'unspecified', sources: [''], include: false, issue: 'manual' }])
    setAnalyzed(false)
  }

  return <section className="matching-panel" aria-labelledby="matching-title">
    <div className="matching-heading"><div><h3 id="matching-title">{copy.title}</h3><p className="matching-muted">{rows ? copy.reviewHelp : text.trim() ? copy.reviewHelp : copy.empty}</p></div>
      <button type="button" className="btn primary" onClick={detect} disabled={busy || !text.trim()}>{rows ? copy.reset : copy.review}</button></div>
    {rows && <>
      {!rows.some(row => row.include) && <p role="status" className="matching-notice">{copy.noRecognized}</p>}
      {protectedExcerpts > 0 && <p className="matching-notice">{copy.protected} — {protectedExcerpts}</p>}
      {!results && <DurationNotices constraints={experienceConstraints} language={language} copy={copy} />}
      <fieldset className="matching-review" disabled={busy}>
        <legend className="matching-muted">{copy.reviewCount}</legend>
        {rows.map((row, i) => <div className="matching-row" key={row.id}>
          {row.issue && <p className="matching-issue">{copy.issue[row.issue]}</p>}
          {row.issue === 'manual' ? <label className="matching-field">{copy.manualSource}<textarea rows={2} value={row.sources[0]} onChange={event => update(row.id, { sources: [event.target.value], include: false })} /></label> : <Excerpts sources={row.sources} label={copy.sources} />}
          <div className="matching-fields">
            <label className="matching-field">{copy.skill}<select aria-label={`${copy.skill} ${i + 1}`} value={row.skillId ?? ''} onChange={event => update(row.id, { skillId: event.target.value || null, include: false })}>
              <option value="">{copy.unknownSkill}</option>{sortedSkills.map(skill => <option key={skill.id} value={skill.id}>{skill.label[language]}</option>)}
            </select></label>
            <label className="matching-field">{copy.priority}<select aria-label={`${copy.priority} ${i + 1}`} value={row.priority} onChange={event => update(row.id, { priority: event.target.value as Priority })}>{priorities.map(priority => <option key={priority} value={priority}>{copy.priorities[priority]}</option>)}</select></label>
          </div>
          <label className="matching-check"><input type="checkbox" checked={row.include} disabled={!isReviewable(text, row)} onChange={event => update(row.id, { include: event.target.checked })} />{copy.include}</label>
          {row.issue === 'manual' && !isReviewable(text, row) && <p className="matching-muted">{copy.sourceInvalid}</p>}
        </div>)}
        <div className="matching-actions"><button type="button" className="btn outline" onClick={add}>{copy.add}</button><button type="button" className="btn primary" onClick={() => setAnalyzed(true)}>{copy.analyze}</button></div>
      </fieldset>
    </>}
    {results && <section className="matching-results" aria-labelledby="matching-results-title">
      <h3 id="matching-results-title" tabIndex={-1} ref={resultsHeading}>{copy.results}</h3>
      <p className="matching-muted">{copy.note}</p>
      <DurationNotices constraints={results.experienceConstraints} language={language} copy={copy} />
      <div className="matching-counts" role="status"><span>{copy.reviewed} — <strong>{results.matches.length}</strong></span><span>{copy.excluded} — <strong>{results.excluded}</strong></span><span>{copy.uninterpreted} — <strong>{results.uninterpreted}</strong></span>{results.protectedExcerpts > 0 && <span>{copy.protected} — <strong>{results.protectedExcerpts}</strong></span>}</div>
      {results.conflicting > 0 && <p className="matching-notice">{copy.conflict}</p>}
      <div className="matching-dimensions">
        <article className="matching-dimension technical">
          <h4>{copy.technical}</h4><p className="matching-muted">{copy.basis}</p>
          <div className="matching-groups">{results.groups.map(group => <div className="matching-group" key={group.priority}>
            <h5>{copy.priorities[group.priority]} <span>(n = {group.total})</span></h5>
            {group.total ? <dl>{matchStatuses.map(status => <div key={status}><dt><Status status={status} copy={copy} /></dt><dd>{group.counts[status]}/{group.total} ({(group.counts[status] / group.total).toLocaleString(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'percent', maximumFractionDigits: 1 })})</dd></div>)}</dl> : <p>{copy.insufficient}</p>}
          </div>)}</div>
        </article>
        <article className="matching-dimension"><h4>{copy.transfer}</h4>
          {results.transferable.length ? <ul className="matching-list">{results.transferable.map(match => <li key={match.requirement.id}><strong>{skillLabel(match.requirement.skillId, language)}</strong><p>{match.explanation?.[language]}</p><EvidenceLinks evidence={match.evidence} label={copy.evidence} descriptions={false} /></li>)}</ul> : <p>{results.matches.length ? copy.noTransfer : copy.insufficient}</p>}
        </article>
        <article className="matching-dimension"><h4>{copy.development}</h4><p className="matching-muted">{copy.developmentIntro}</p>
          {results.development.length ? <ul className="matching-list">{results.development.map(match => <li key={match.requirement.id}><strong>{skillLabel(match.requirement.skillId, language)}</strong>{match.learning ? <><p>{match.learning.explanation[language]}</p><EvidenceLinks evidence={match.learning.evidence} label={copy.evidence} descriptions={false} /></> : <p>{copy.noFoundation}</p>}</li>)}</ul> : <p>{copy.insufficient}</p>}
        </article>
        <article className="matching-dimension"><h4>{copy.aspirations}</h4><p className="matching-muted">{copy.aspirationIntro}</p>
          {results.aspirations.length ? <ul className="matching-list">{results.aspirations.map(match => <li key={match.id}><strong>{match.label[language]}</strong><Excerpts sources={match.sources} label={copy.sources} /><EvidenceLinks evidence={match.evidence} label={copy.evidence} /></li>)}</ul> : <p>{copy.insufficient}</p>}
        </article>
      </div>
      {results.matches.length > 0 && <div className="matching-details"><h4>{copy.details}</h4>{results.matches.map(match => <MatchDetails key={match.requirement.id} match={match} language={language} copy={copy} />)}</div>}
    </section>}
    <p className="matching-version">{copy.version} {DICTIONARY_VERSION} · {copy.rules} {MATCHING_RULES_VERSION}</p>
  </section>
}
