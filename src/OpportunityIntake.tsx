import { track } from './analytics'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Language } from './profile'
import { candidateProfile } from './candidateProfile'
import OpportunityMatching from './OpportunityMatching'
import { initialSimulation } from './skillsPotential'
import { MAX_TEXT_LENGTH, OfferImportError, readOffer } from './offerImport'
import type { ImportErrorCode } from './offerImport'

const messages = {
  fr: {
    title: 'Une opportunité à explorer ?',
    intro: 'Comparez une offre d’emploi avec mon parcours, mes compétences et mes aspirations, à partir de preuves publiques.',
    privacy: 'Traitement local : aucun document ni texte importé n’est envoyé à un serveur ou conservé après rechargement.',
    import: 'Importer une offre',
    choose: 'Sélectionner un fichier',
    formats: 'PDF ou TXT (UTF-8) · 10 Mo max. · 30 pages max.',
    input: 'Texte de l’offre',
    placeholder: 'Collez une offre d’emploi ou importez son fichier…',
    clear: 'Effacer',
    loading: 'Lecture du document…',
    imported: 'Document importé. Relisez le texte et corrigez si nécessaire.',
    chars: 'caractères',
    selected: 'Fichier importé :',
    empty: 'Aucun texte pour le moment.',
    basis: 'Base publique de comparaison',
    sources: 'Sources du portfolio',
    interest: 'Aspirations',
    skills: 'Compétences déclarées',
    documented: 'Compétences documentées',
    transferable: 'Compétences transférables',
    details: 'Consulter les éléments du profil',
    errors: {
      type: 'Format non pris en charge. Utilisez un PDF ou un fichier TXT.',
      size: 'Fichier trop volumineux (10 Mo maximum).',
      empty: 'Le document est vide.',
      length: 'Le texte dépasse 100 000 caractères.',
      pages: 'Le PDF dépasse 30 pages.',
      unreadable: 'Impossible de lire ce document. Collez le texte directement ou essayez un autre fichier.',
      scan: 'Ce PDF ne contient pas de texte extractible (scan probable). Collez une version texte.',
      partial: 'Certaines pages sont sans texte extractible. Utilisez une version texte complète pour éviter une analyse incomplète.',
      password: 'Ce PDF est protégé par un mot de passe. Utilisez une copie déverrouillée ou collez le texte.',
    },
  },
  en: {
    title: 'An opportunity to explore?',
    intro: 'Compare a job description with my experience, skills and aspirations using public evidence.',
    privacy: 'Local processing: no imported document or text is sent to a server or retained after refreshing.',
    import: 'Import a job description',
    choose: 'Choose a file',
    formats: 'PDF or TXT (UTF-8) · 10 MB max. · 30 pages max.',
    input: 'Job description',
    placeholder: 'Paste a job description or import a file…',
    clear: 'Clear',
    loading: 'Reading the document…',
    imported: 'Document imported. Review and edit the text if needed.',
    chars: 'characters',
    selected: 'Imported file:',
    empty: 'No text yet.',
    basis: 'Public comparison profile',
    sources: 'Portfolio sources',
    interest: 'Aspirations',
    skills: 'Declared skills',
    documented: 'Documented capabilities',
    transferable: 'Transferable capabilities',
    details: 'Explore the profile evidence',
    errors: {
      type: 'Unsupported format. Use a PDF or TXT file.',
      size: 'File is too large (10 MB maximum).',
      empty: 'The document is empty.',
      length: 'The text exceeds 100,000 characters.',
      pages: 'The PDF exceeds 30 pages.',
      unreadable: 'Unable to read this document. Paste the text directly or try another file.',
      scan: 'This PDF contains no extractable text (likely scanned). Paste a text version.',
      partial: 'Some pages have no extractable text. Use a complete text version to avoid incomplete analysis.',
      password: 'This PDF is password-protected. Use an unlocked copy or paste the text.',
    },
  },
} as const

export default function OpportunityIntake({ language }: { language: Language }) {
  const copy = messages[language]
  const publicProfile = candidateProfile(language)
  const [text, setText] = useState('')
  const [simulation,setSimulation]=useState(initialSimulation)
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ImportErrorCode | null>(null)
  const controller = useRef<AbortController | null>(null)
  const started = useRef(false)
  function startMatching() {
    if (!started.current) track('matching_open')
    started.current = true
  }
  const fileInput = useRef<HTMLInputElement | null>(null)
  useEffect(() => () => controller.current?.abort(), [])

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    startMatching()
    controller.current?.abort()
    const active = new AbortController()
    controller.current = active
    setBusy(true)
    setError(null)
    try {
      const result = await readOffer(file, active.signal)
      if (active.signal.aborted) return
      setText(result)
      setFileName(file.name)
    } catch (failure) {
      if (active.signal.aborted) return
      setError(failure instanceof OfferImportError ? failure.code : 'unreadable')
    } finally {
      if (!active.signal.aborted) setBusy(false)
    }
  }

  function clear() {
    controller.current?.abort()
    controller.current = null
    setBusy(false)
    setText('')
    setSimulation(initialSimulation)
    setFileName('')
    setError(null)
  }

  return (
    <section className="band opportunities" id="opportunities" aria-labelledby="opportunity-title">
      <div className="shell section">
        <div className="opportunity-head">
          <h2 id="opportunity-title">{copy.title}</h2>
          <p>{copy.intro}</p>
        </div>
        <div className="opportunity-grid">
          <div className="offer-panel">
            <div className="offer-upload">
              <strong>{copy.import}</strong>
              <span>{copy.formats}</span>
              <button type="button" className="btn primary offer-picker" onClick={() => { startMatching(); fileInput.current?.click() }} aria-describedby="offer-privacy">{copy.choose}</button>
              <input ref={fileInput} id="offer-file" type="file" accept=".pdf,.txt,application/pdf,text/plain" onChange={importFile} aria-label={copy.choose} hidden />
            </div>
            <p id="offer-privacy" className="offer-privacy">{copy.privacy}</p>
            <div className="offer-label">
              <label htmlFor="offer-text">{copy.input}</label>
              <span aria-live="polite">{text.length.toLocaleString(language === 'fr' ? 'fr-FR' : 'en-US')} {copy.chars}</span>
            </div>
            <textarea id="offer-text" value={text} onChange={event => {
              startMatching()
              if (event.target.value.length > MAX_TEXT_LENGTH) { setError('length'); return }
              setText(event.target.value)
              setError(null)
              setFileName('')
            }} placeholder={copy.placeholder} disabled={busy} rows={8} spellCheck={false} />
            <div className="offer-actions">
              <button type="button" className="btn outline" onClick={clear} disabled={!text && !busy && !error && !fileName}>{copy.clear}</button>
              <p role="status">{busy ? copy.loading : fileName ? copy.imported : !text ? copy.empty : ''}</p>
            </div>
            {fileName && <p className="offer-file">{copy.selected} {fileName}</p>}
            {error && <p role="alert" className="offer-error">{copy.errors[error]}</p>}
          </div>
          <aside className="offer-profile" aria-label={copy.basis}>
            <h3>{copy.basis}</h3>
            <dl className="offer-summary">
              <div><dt>{copy.sources}</dt><dd>{publicProfile.evidence.length}</dd></div>
              <div><dt>{copy.skills}</dt><dd>{publicProfile.declaredSkills.length}</dd></div>
            </dl>
            <details>
              <summary>{copy.details}</summary>
              <h4>{copy.documented}</h4>
              <ul>{publicProfile.capabilities.filter(c => c.relation === 'documented').map(c => <li key={c.id}>{c.label}</li>)}</ul>
              <h4>{copy.transferable}</h4>
              <ul>{publicProfile.capabilities.filter(c => c.relation === 'transferable').map(c => <li key={c.id}>{c.label}</li>)}</ul>
              <h4>{copy.interest}</h4>
              <p>{publicProfile.aspirations.description}</p>
              <h4>{copy.sources}</h4>
              <ul>{publicProfile.evidence.map(source => <li key={source.id}><a href={source.href}>{source.title}</a></li>)}</ul>
            </details>
          </aside>
        </div>
        <OpportunityMatching key={text} text={text} language={language} busy={busy} simulation={simulation} setSimulation={setSimulation} />
      </div>
    </section>
  )
}
