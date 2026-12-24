import { useRef, useState } from 'react'
import type { Language } from '../src/profile'

type Item = { title: string; text: string; quote: string; source_url: string; source_locator: string }
type Message = {
  question: string
  language: Language
  answer: { mode: string; items: Item[]; message: string; suggestions: string[] }
}
export function Chat({ language }: { language: Language }) {
  const fr = language === 'fr'
  const remote = import.meta.env.VITE_P4_VPS === 'true'
  const [allowed, allow] = useState(!remote)
  const [messages, set] = useState<Message[]>([])
  const [draft, write] = useState('')
  const [pending, wait] = useState('')
  const [error, warn] = useState(false)
  const request = useRef<AbortController | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const welcome = fr
    ? [
        'Qui est son employeur en alternance ?',
        'Quels sont ses projets ?',
        'Quels projets publics mentionnent Python ?',
      ]
    : [
        'Who is his apprenticeship employer?',
        'What are his projects?',
        'Which public projects list Python?',
      ]
  const latest = messages.at(-1)
  const options =
    latest?.language === language && latest.answer.suggestions.length ? latest.answer.suggestions : welcome
  function stop() {
    request.current?.abort()
    request.current = null
    wait('')
  }
  async function send(question: string) {
    question = question.trim()
    if (!allowed || !question || request.current) return
    const controller = new AbortController()
    request.current = controller
    warn(false)
    wait(question)
    write('')
    try {
      const history = messages
        .filter((m) => m.language === language)
        .slice(-5)
        .map((m) => m.question)
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, history, language, consent: true }),
        signal: controller.signal,
      })
      if (!r.ok) throw Error()
      const answer = await r.json()
      if (!controller.signal.aborted) {
        set((old) => [...old, { question, language, answer }])
        requestAnimationFrame(() => end.current?.scrollIntoView({ block: 'nearest' }))
      }
    } catch {
      if (!controller.signal.aborted) {
        warn(true)
        write(question)
      }
    } finally {
      if (request.current === controller) stop()
    }
  }
  return (
    <div className="chat">
      <div className="spread">
        <p className="kicker">
          <span className="status-dot" />
          {fr ? 'Assistant documentaire' : 'Document assistant'}
        </p>
        <button
          className="plain"
          onClick={() => {
            stop()
            set([])
            allow(!remote)
            warn(false)
            write('')
          }}
        >
          {fr ? 'Effacer la conversation' : 'Clear conversation'}
        </button>
      </div>
      <h1>{fr ? 'Explorer mon parcours' : 'Explore my background'}</h1>
      <p className="intro">
        {fr
          ? 'Posez une question sur mon parcours, mes compétences ou mes projets. Vous pourrez consulter les sources de chaque réponse.'
          : 'Ask about my background, skills or projects. Each answer links to its sources.'}
      </p>
      {remote && (
        <label className="chat-permission">
          <input type="checkbox" checked={allowed} onChange={(e) => {
            if (!e.target.checked) { stop(); set([]) }
            allow(e.target.checked)
          }} />
          {fr
            ? 'J’autorise l’envoi de ma question et des cinq précédentes au serveur Contabo (UE) pour cette conversation, sans conservation.'
            : 'I agree to send my question and up to five previous questions to the Contabo server (EU) for this conversation, without storage.'}
        </label>
      )}
      <div role="log" aria-label={fr ? 'Conversation' : 'Conversation'}>
        {messages.map(({ question, answer, language: lang }, n) => (
          <article lang={lang} key={n}>
            <p className="bubble">{question}</p>
            <div className="panel reply">
              {answer.items.length > 0 && answer.mode !== 'generated' && (
                <small>
                  {lang === 'fr' ? 'Réponse directe à partir des sources' : 'Direct answer from sources'}
                </small>
              )}
              {!answer.items.length && <p>{answer.message}</p>}
              {answer.items.map((item, i) => (
                <div key={i}>
                  <p>{item.text}</p>
                  <details>
                    <summary>
                      Source {i + 1} · {item.title}
                    </summary>
                    <blockquote>{item.quote}</blockquote>
                    <a href={item.source_url} target="_blank" rel="noreferrer">
                      {item.source_locator} ↗
                    </a>
                  </details>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
      <div ref={end} role="status">
        {pending && (
          <>
            <p className="bubble">{pending}</p>
            <p>{fr ? 'Recherche dans les sources…' : 'Checking sources…'}</p>
          </>
        )}
      </div>
      {error && (
        <p role="alert">
          {fr
            ? 'Réponse indisponible. Réessayez dans quelques instants.'
            : 'Answer unavailable. Please try again shortly.'}
        </p>
      )}
      {!pending && (
        <div className="suggest">
          {options.map((q) => (
            <button key={q} disabled={!allowed} onClick={() => send(q)}>
              {q} <span aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      )}
      <form
        className="panel composer"
        onSubmit={(e) => {
          e.preventDefault()
          void send(draft)
        }}
      >
        <label htmlFor="question">{fr ? 'Votre question' : 'Your question'}</label>
        <textarea
          id="question"
          rows={2}
          maxLength={400}
          autoComplete="off"
          disabled={!!pending}
          placeholder={fr ? 'Qu’a-t-il réalisé en alternance ?' : 'What did he do during his apprenticeship?'}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              void send(draft)
            }
          }}
          value={draft}
          onChange={(e) => write(e.target.value)}
        />
        <div className="spread">
          <small>
            {import.meta.env.VITE_P4_VPS === 'true'
              ? fr
                ? 'Évitez les données sensibles. Effacer retire aussi votre accord.'
                : 'Avoid sensitive data. Clearing the conversation also revokes consent.'
              : fr
                ? 'Questions traitées sur le serveur local, sans enregistrement'
                : 'Questions processed by the local server without storage'}
          </small>
          {pending ? (
            <button
              key="stop"
              type="button"
              className="btn outline"
              onClick={() => {
                write(pending)
                stop()
              }}
            >
              {fr ? 'Interrompre' : 'Stop'}
            </button>
          ) : (
            <button key="send" className="btn primary" disabled={!allowed || !draft.trim()}>
              {fr ? 'Envoyer ↑' : 'Send ↑'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
