import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { links } from './profile'
import type { Language } from './profile'
import { limits, submitContact } from './contact'
import { track } from './analytics'

const copy = {
  fr: {
    title: 'Me contacter', optional: 'facultatif', name: 'Nom', organization: 'Organisation',
    email: 'Email de réponse', message: 'Message', send: 'Envoyer ma demande', close: 'Fermer',
    notice: 'Pour vous répondre, Mickaël VO reçoit par email les champs envoyés à Form.taxi. Ce service traite aussi votre IP, votre navigateur, l’origine, l’heure et une localisation approximative pour gérer l’envoi et filtrer le spam. Traitement dans l’UE, archive de 30 jours. Évitez les informations sensibles.',
    pending: 'Envoi en cours…', accepted: 'Demande acceptée par Form.taxi. Merci pour votre message.',
    invalid: 'Vérifiez votre adresse email et saisissez un message non vide dans les limites indiquées.',
    uncertain: 'Envoi non confirmé. La demande a pu être reçue. Évitez de la renvoyer immédiatement.',
    unavailable: 'Service indisponible. Envoi non confirmé. Vous pouvez me joindre sur LinkedIn.',
    rejected: 'Form.taxi n’a pas confirmé votre demande. Utilisez LinkedIn si nécessaire.',
    limit: 'Limite d’envoi atteinte. Vous pouvez me contacter sur LinkedIn.',
    alternative: 'Ou me joindre sur LinkedIn', chars: 'caractères maximum',
  },
  en: {
    title: 'Contact me', optional: 'optional', name: 'Name', organization: 'Organisation',
    email: 'Reply email', message: 'Message', send: 'Send my request', close: 'Close',
    notice: 'To respond to you, Mickaël VO receives the fields sent to Form.taxi by email. This service also processes your IP, browser, origin, time and approximate location for delivery and spam filtering. EU processing, 30-day archive. Avoid sensitive information.',
    pending: 'Sending…', accepted: 'Request accepted by Form.taxi. Thank you for your message.',
    invalid: 'Check your email address and enter a non-empty message within the stated limits.',
    uncertain: 'Delivery unconfirmed. Your request may have arrived. Avoid resending immediately.',
    unavailable: 'Service unavailable. Delivery unconfirmed. You can reach me on LinkedIn.',
    rejected: 'Form.taxi did not confirm your request. You can use LinkedIn instead.',
    limit: 'Submission limit reached. You can contact me on LinkedIn.',
    alternative: 'Or contact me on LinkedIn', chars: 'characters maximum',
  },
}
type Status = 'idle' | 'pending' | Awaited<ReturnType<typeof submitContact>>

export function Contact({language, close}: {language: Language; close: () => void}) {
  const t = copy[language]
  const dialog = useRef<HTMLDialogElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const [status, setStatus] = useState<Status>('idle')
  const pending = status === 'pending'
  const accepted = status === 'accepted'
  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  useLayoutEffect(() => {
    if (status !== 'idle' && status !== 'pending') feedback.current?.focus()
  }, [status])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    busy.current = true
    const form = event.currentTarget
    setStatus('pending')
    const result = await submitContact(new FormData(form))
    if (result === 'accepted') {
      form.reset()
      track('contact_request_sent')
    } else busy.current = false
    setStatus(result)
  }
  return <dialog className="reach" ref={dialog} aria-labelledby="reach-title"
    onCancel={e => { e.preventDefault(); if (!busy.current || accepted) close() }}>
    <div className="reach-head">
      <h2 id="reach-title">{t.title}</h2>
      <button className="btn outline" disabled={pending} onClick={close}>{t.close}</button>
    </div>
    {!accepted && <form onSubmit={submit} autoComplete="off" method="post">
      <fieldset disabled={pending}>
        <label>{t.email} *<input name="email" type="email" required maxLength={limits.email} spellCheck={false}/></label>
        <div className="reach-pair">
          <label>{t.name} ({t.optional})<input name="name" maxLength={limits.name}/></label>
          <label>{t.organization} ({t.optional})<input name="organization" maxLength={limits.organization}/></label>
        </div>
        <label>{t.message} * <small>({limits.message} {t.chars})</small>
          <textarea name="message" rows={4} required maxLength={limits.message} spellCheck={false}/>
        </label>
        <p>{t.notice}</p>
        <button className="btn primary" type="submit">{t.send}</button>
      </fieldset>
    </form>}
    <div ref={feedback} tabIndex={-1} role="status" className="reach-feedback">{status !== 'idle' && t[status]}</div>
    {links.linkedIn && <a href={links.linkedIn} rel="noreferrer">{t.alternative} ↗</a>}
  </dialog>
}
