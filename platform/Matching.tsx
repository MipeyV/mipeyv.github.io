import { useEffect, useRef, useState } from 'react'
import { OfferImportError, readOffer } from '../src/offerImport'
import { dashboardSkillRules, domainLabels } from '../src/dashboardCatalog'
import { priorities, type Requirement } from '../src/matching'
import type { Language } from '../src/profile'
import { extract, compare } from './match'

type Props = { language: Language }
type Hint = { id: string; skillId: string }

export function Matching({ language }: Props) {
  const fr = language === 'fr'
  const t = (a: string, b: string) => (fr ? a : b)
  const [text, update] = useState('')
  const [step, go] = useState(0)
  const [rows, edit] = useState<Requirement[]>([])
  const [suggestions, hints] = useState<Hint[]>([])
  const [scan, prompt] = useState<File | null>(null)
  const [notice, notify] = useState('')
  const [busy, wait] = useState(false)
  const [deep, markDeep] = useState(false)
  const remote = import.meta.env.VITE_P4_VPS === 'true'
  const [enhanced, available] = useState(!remote)
  useEffect(() => {
    if (!remote) return
    const refresh = () => {
      if (location.hash === '#matching')
        fetch('/api/health', { cache: 'no-store' }).then(r => r.json())
          .then(r => available(r.model === true)).catch(() => available(false))
    }
    refresh()
    window.addEventListener('hashchange', refresh)
    return () => window.removeEventListener('hashchange', refresh)
  }, [remote])
  const operation = useRef<AbortController | null>(null)
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const heading = document.getElementById('matching')
    if (heading && !heading.hidden && step > 0) {
      heading.focus({ preventScroll: true })
      heading.scrollIntoView({ block: 'start' })
    }
  }, [step])
  function stop() {
    operation.current?.abort()
    operation.current = null
    wait(false)
    markDeep(false)
  }
  function clear() {
    stop()
    update('')
    edit([])
    hints([])
    prompt(null)
    notify('')
    go(0)
    if (file.current) file.current.value = ''
  }
  async function work(run: (s: AbortSignal) => Promise<void>) {
    stop()
    notify('')
    const controller = new AbortController()
    operation.current = controller
    wait(true)
    try {
      await run(controller.signal)
    } catch (e) {
      if (controller.signal.aborted) return
      if (e instanceof OfferImportError && (e.code === 'scan' || e.code === 'partial')) {
        prompt(file.current?.files?.[0] ?? null)
      } else
        notify(
          t(
            'Lecture impossible. Vérifiez le format et la taille ou collez le texte.',
            'Could not read the file. Check its format and size or paste the text.',
          ),
        )
    } finally {
      if (controller === operation.current) stop()
    }
  }
  function importFile(selected: File, ocr = false) {
    prompt(null)
    update('')
    void work(async (signal) => {
      const content = ocr
        ? await (await import('./scans')).scan(selected, signal)
        : await readOffer(selected, signal)
      signal.throwIfAborted()
      if (content.length > 30000) throw Error()
      update(content)
      if (ocr)
        notify(
          t(
            'Relisez le texte reconnu et corrigez les erreurs éventuelles.',
            'Check the recognized text and correct any errors.',
          ),
        )
    }).finally(() => {
      if (file.current?.files?.[0] === selected) file.current.value = ''
    })
  }
  function review(ai: boolean) {
    void work(async (signal) => {
      const initial = extract(text)
      edit(initial.requirements)
      hints([])
      if (ai) {
        markDeep(true)
        try {
          const r = await fetch('/api/match', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ language, text, consent: true }),
            signal,
          })
          if (!r.ok) throw Error()
          const { hints: proposals, fallback } = await r.json()
          signal.throwIfAborted()
          if (fallback) throw Error()
          hints(proposals)
        } catch {
          if (signal.aborted) return
          notify(
            t(
              'IA indisponible. Analyse effectuée dans le navigateur.',
              'AI unavailable. Analysis completed in your browser.',
            ),
          )
        }
      }
      if (initial.filtered || initial.protectedExcerpts)
        notify((previous) =>
          [
            previous,
            t(
              'Des passages sensibles ou assimilés à des instructions ont été écartés.',
              'Sensitive passages or suspected instructions were excluded.',
            ),
          ]
            .filter(Boolean)
            .join(' '),
        )
      go(1)
    })
  }
  function change(index: number, patch: Partial<Requirement>) {
    edit((old) => old.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }
  const stages = fr
    ? ['Importer', 'Vérifier', 'Résultats', 'Détail']
    : ['Import', 'Review', 'Results', 'Details']
  const prioritiesText = fr ? ['Requis', 'Souhaité', 'Non précisé'] : ['Required', 'Preferred', 'Unspecified']
  const info = step === 1 ? extract(text) : null
  return (
    <>
      <div className="spread">
        <p className="kicker">
          <span className="status-dot" />
          {t('Offre d’emploi', 'Job description')}
        </p>
        <button className="plain" onClick={clear}>
          {t('Tout effacer', 'Clear all')}
        </button>
      </div>
      <h1>{t('Comparer une offre', 'Compare a job')}</h1>
      <ol className="steps">
        {stages.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined}>
            {i + 1} · {s}
          </li>
        ))}
      </ol>
      <div role="status" lang={language}>
        {busy ? (
          <div className="spread">
            {deep ? t('Recherche de suggestions… 25 s maximum pour l’IA.', 'Looking for suggestions… Up to 25 seconds for AI.') : t('Traitement en cours…', 'Processing…')}
            {deep && <button className="btn outline" onClick={() => review(false)}>
              {t('Continuer sans IA', 'Continue without AI')}
            </button>}
            <button className="plain" onClick={stop}>
              {t('Interrompre', 'Stop')}
            </button>
          </div>
        ) : (
          notice
        )}
      </div>
      {step === 0 && (
        <div className="panel intake">
          <label htmlFor="file">{t('Choisir un fichier PDF ou TXT', 'Choose a PDF or TXT file')}</label>
          <input
            id="file"
            type="file"
            ref={file}
            accept=".txt,.pdf"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) importFile(f)
            }}
          />
          <small>
            {t(
              '10 Mo · 30 pages · 30 000 caractères. Lecture initiale dans ce navigateur.',
              '10 MB · 30 pages · 30,000 characters. Initial parsing in this browser.',
            )}
          </small>
          {import.meta.env.VITE_P4_VPS === 'true' && (
            <p>
              {t(
                'Le fichier et l’analyse standard restent dans le navigateur. Avec votre accord, le VPS Contabo (UE) traite les images pour l’OCR ou le texte pour l’IA, sans les conserver. Retirez les données sensibles.',
                'The file and standard analysis stay in your browser. With your permission, the Contabo VPS (EU) processes page images for OCR or text for AI without storing them. Remove sensitive data.',
              )}
            </p>
          )}
          {scan && (
            <div className="consent">
              <p>
                {t(
                  'Certaines pages sont sans texte. L’OCR enverra uniquement les images de ces pages au serveur du portfolio, sans conservation.',
                  'Some pages have no text. OCR sends only images of those pages to the portfolio server, without storage.',
                )}
              </p>
              <button className="btn primary" onClick={() => importFile(scan, true)}>
                {t('Autoriser l’OCR', 'Allow OCR')}
              </button>
            </div>
          )}
          <label htmlFor="offer">{t('Coller ou modifier le texte', 'Paste or edit the text')}</label>
          <textarea
            id="offer"
            maxLength={30000}
            rows={7}
            autoComplete="off"
            disabled={busy}
            placeholder={t(
              'Missions, compétences attendues, expérience…',
              'Responsibilities, skills, experience…',
            )}
            value={text}
            onChange={(e) => update(e.target.value)}
          />
          <div className="actions">
            <button className="btn primary" disabled={busy || !text.trim()} onClick={() => review(false)}>
              {t('Analyser dans le navigateur', 'Analyze in browser')}
            </button>
          </div>
          {enhanced && <details>
            <summary>{t('Analyse approfondie facultative', 'Optional in-depth analysis')}</summary>
            <p>{t('Comptez environ 20 s. Après 25 s d’inférence ou si le serveur est occupé, l’analyse standard prend le relais.', 'Allow about 20 seconds. Standard analysis takes over after 25 seconds of inference or if the server is busy.')}</p>
            <p>
              {t(
                'Cette option envoie le texte ci-dessus au serveur du portfolio pour suggérer des compétences à confirmer. Aucun enregistrement.',
                'This sends the text above to the portfolio server for skill suggestions you can review. Nothing is saved.',
              )}
            </p>
            <button className="btn outline" disabled={busy || !text.trim()} onClick={() => review(true)}>
              {t('Autoriser et analyser', 'Allow and analyze')}
            </button>
          </details>}
        </div>
      )}
      {step === 1 && (
        <>
          <h2>{t('Vérifier les exigences', 'Review requirements')}</h2>
          <p className="intro">
            {t(
              'Seules les lignes cochées seront comparées. Vérifiez chaque proposition avec son extrait.',
              'Only checked rows will be compared. Check each suggestion against the excerpt.',
            )}
          </p>
          {info?.soft.map((d, i) => (
            <p key={'soft' + i}>
              <strong>{t('Compétence transversale à discuter', 'Interpersonal skill to discuss')} · </strong>
              {d}
            </p>
          ))}
          {info?.duties.map((d, i) => (
            <p key={i}>
              <strong>{t('Mission', 'Responsibility')} · </strong>
              {d}
            </p>
          ))}
          {info?.experienceConstraints.map((d) => (
            <p key={d.id}>
              <strong>{t('Expérience à vérifier', 'Experience to verify')} · </strong>
              {d.source}
            </p>
          ))}
          {!rows.length && (
            <p>
              {t(
                'Aucune compétence reconnue. Vous pouvez préciser le texte.',
                'No recognized skills. You can revise the text.',
              )}
            </p>
          )}
          {rows.map((row, i) => {
            const hint = suggestions.find((s) => s.id === row.id)
            return (
              <div key={row.id} className="panel row">
                <label>
                  <input
                    type="checkbox"
                    disabled={!row.skillId}
                    checked={row.include && !!row.skillId}
                    onChange={(e) => change(i, { include: e.target.checked })}
                  />
                  {row.sources.join(' · ')}
                </label>
                {hint && (
                  <p>
                    {t('Suggestion IA', 'AI suggestion')} ·{' '}
                    <button
                      className="plain"
                      onClick={() => change(i, { skillId: hint.skillId, include: true })}
                    >
                      {t('Retenir', 'Accept')}{' '}
                      {dashboardSkillRules.find((s) => s.id === hint.skillId)?.label[language]}
                    </button>
                  </p>
                )}
                <div className="selectors">
                  <select
                    aria-label={t('Compétence', 'Skill') + ' ' + (i + 1)}
                    value={row.skillId ?? ''}
                    onChange={(e) =>
                      change(i, { skillId: e.target.value || null, include: !!e.target.value })
                    }
                  >
                    <option value="">{t('Non identifié', 'Unidentified')}</option>
                    {dashboardSkillRules.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label[language]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={t('Priorité', 'Priority') + ' ' + (i + 1)}
                    value={row.priority}
                    onChange={(e) => change(i, { priority: e.target.value as Requirement['priority'] })}
                  >
                    {priorities.map((p, j) => (
                      <option value={p} key={p}>
                        {prioritiesText[j]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )
          })}
          <div className="actions">
            <button className="btn outline" onClick={() => go(0)}>
              {t('Modifier le texte', 'Edit text')}
            </button>
            <button className="btn primary" onClick={() => go(2)}>
              {t('Voir les résultats', 'View results')}
            </button>
          </div>
        </>
      )}
      {step >= 2 && <Results language={language} text={text} rows={rows} detailed={step === 3} go={go} />}
    </>
  )
}

function Results({
  language,
  text,
  rows,
  detailed,
  go,
}: Props & { text: string; rows: Requirement[]; detailed: boolean; go: (n: number) => void }) {
  const fr = language === 'fr'
  const t = (a: string, b: string) => (fr ? a : b)
  const result = compare(text, rows, language)
  const names = {
    DOCUMENTED: t('Documenté', 'Documented'),
    TRANSFERABLE: t('Transférable', 'Transferable'),
    DECLARED: t('Déclaré', 'Declared'),
    UNKNOWN: t('Preuves insuffisantes', 'Insufficient evidence'),
  }
  const labels = fr ? ['Attendu', 'Niveau relatif', 'Potentiel'] : ['Expected', 'Relative level', 'Potential']
  return (
    <>
      <div className="spread">
        <h2>
          {detailed ? t('Preuves et calculs', 'Evidence and calculations') : t('Correspondances', 'Matches')}
        </h2>
        <button className="btn primary" onClick={() => go(detailed ? 2 : 3)}>
          {detailed ? t('Synthèse', 'Overview') : t('Approfondir', 'View details')}
        </button>
      </div>
      <p className="intro">
        {t(
          'Référence de l’offre à 100 %. Un tiret indique des données insuffisantes. Le potentiel est un indice de proximité entre compétences.',
          'Job benchmark at 100%. A dash means insufficient data. Potential reflects related skills.',
        )}
      </p>
      {detailed && (
        <details className="legend">
          <summary>{t('Comment lire les indicateurs ?', 'How to read the indicators')}</summary>
          <p>
            {t(
              'Échelle des niveaux demandés. Notions 20, familiarité 30, connaissances 40, opérationnel 60, maîtrise 80, avancé 100.',
              'Expected levels. Basics 20, familiarity 30, knowledge 40, operational 60, mastery 80, advanced 100.',
            )}
          </p>
          <p>
            {t(
              'Niveau relatif = autoévaluation ÷ niveau attendu, plafonné à 100 %.',
              'Relative level = self-assessment ÷ expected level, capped at 100%.',
            )}
          </p>
          <p>
            {t(
              'Potentiel retenu selon le lien le plus fort. Proche 80, partiel 50, indirect 25.',
              'Potential uses the strongest link. Close 80, partial 50, indirect 25.',
            )}
          </p>
        </details>
      )}
      {extract(text).soft.map((d, i) => (
        <p key={i}>
          <strong>{t('À discuter en entretien', 'Discuss in interview')} · </strong>
          {d}
        </p>
      ))}
      {result.aspirations.map((a) => (
        <p key={a.id}>
          <strong>{t('Intérêt déclaré', 'Declared interest')} · </strong>
          <a href={a.evidence[0].href}>{a.label[language]}</a> · {a.sources.join(', ')}
        </p>
      ))}
      {result.experienceConstraints.map((d) => (
        <p key={d.id}>
          {t('Ancienneté à vérifier', 'Duration to verify')} · {d.source}
        </p>
      ))}
      {result.excluded > 0 && (
        <p>
          {t('Exigences écartées ou non résolues', 'Excluded or unresolved requirements')} · {result.excluded}
        </p>
      )}
      {!result.matches.length && (
        <p>
          {t('Aucune comparaison possible avec cette sélection.', 'No skills to compare in this selection.')}
        </p>
      )}
      {result.comparisons.map(({ skill, match, relative, current, expected, potential }) => (
        <article className="panel result" key={skill.id}>
          <div className="spread">
            <h3>{skill.name}</h3>
            <span className="badge">{names[match.status]}</span>
          </div>
          <small>
            {domainLabels[skill.domain][language]} · {match.requirement.sources.join(' · ')}
          </small>
          {relative !== null && relative < 100 && (
            <p>{t('Écart avec le niveau demandé', 'Below requested level')}</p>
          )}
          <div className="measures">
            {[100, relative, potential.index].map((score, i) => (
              <div key={i}>
                <span>{labels[i]}</span>
                <strong>{score === null ? '—' : Math.round(score) + ' %'}</strong>
                <meter aria-label={labels[i]} min={0} max={100} value={score ?? 0} hidden={score === null} />
              </div>
            ))}
          </div>
          {detailed && (
            <div className="proof">
              {current !== null && (
                <a
                  href="https://github.com/MipeyV/mipeyv.github.io/blob/5df0de01022dd9e16654f148e1c581eaf4a6ed13/src/personalAssessments.ts"
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('Barème déclaré', 'Self-assessed levels')} ↗
                </a>
              )}
              <p>
                {t(
                  'Autoévaluation opérationnelle, avec aide IA possible',
                  'Operational self-assessment, possibly AI-assisted',
                )}{' '}
                · {current === null ? '—' : current + '/100'}
              </p>
              <p>
                {t('Niveau attendu selon le vocabulaire de l’offre', 'Expected level from job wording')} ·{' '}
                {expected.score === null ? '—' : expected.score + '/100'}
              </p>
              {match.explanation && <p>{match.explanation[language]}</p>}
              {skill.evidence
                .filter((e) => !match.evidence.some((proof) => proof.id === e.id))
                .map((e) => (
                  <a key={e.id} href={e.href}>
                    {e.title} ↗{' '}
                  </a>
                ))}
              {match.evidence.map((e) => (
                <p key={e.id}>
                  <a href={e.href}>{e.title}</a> · {e.description}
                </p>
              ))}
              {potential.justifications.map((j) => (
                <p key={j.id}>
                  {j.index} % · {j.explanation[language]}{' '}
                  {j.evidence.map((e) => (
                    <a key={e.id} href={e.href}>
                      {e.title} ↗{' '}
                    </a>
                  ))}
                </p>
              ))}
            </div>
          )}
        </article>
      ))}
      <button className="btn outline" onClick={() => go(1)}>
        {t('Revoir les exigences', 'Review requirements')}
      </button>
    </>
  )
}
