import { useState } from 'react'
import { counter } from './analytics'
import { contactEnabled } from './contact'
import type { Language } from './profile'

export function AudienceChoice({language}: {language: Language}) {
  const [choice, setChoice] = useState<boolean | null>(null)
  if (!counter.configured) return null
  const fr = language === 'fr'
  function decide(allow: boolean) {
    counter.choose(allow)
    setChoice(allow)
  }
  return <aside className="shell audience" aria-label={fr ? 'Mesure d’audience' : 'Audience measurement'}>
    <div>
      <strong>{fr ? 'Statistiques facultatives' : 'Optional statistics'}</strong>
      <p>{fr
        ? 'GoatCounter peut compter les pages vues et les actions, sans texte saisi ni suivi de session. Votre IP est visible lors de la transmission. Ce choix vaut pour cette page jusqu’au rechargement.'
        : 'GoatCounter can count page views and actions without typed content or session tracking. Your IP is visible during transmission. This choice lasts until you reload.'}
        {' '}<a href="#privacy">{fr ? 'Confidentialité' : 'Privacy'}</a></p>
    </div>
    <div className="actions">
      {choice !== null && <span role="status">{choice ? (fr ? 'Activées' : 'Enabled') : (fr ? 'Refusées' : 'Declined')}</span>}
      {choice !== true && <button className="btn outline" onClick={()=>decide(true)}>{fr ? 'Accepter' : 'Accept'}</button>}
      {choice !== false && <button className="btn outline" onClick={()=>decide(false)}>{choice
        ? (fr ? 'Retirer mon accord' : 'Withdraw consent') : (fr ? 'Refuser' : 'Decline')}</button>}
    </div>
  </aside>
}

export function Privacy({language}: {language: Language}) {
  const fr = language === 'fr'
  return <section id="privacy" className="shell privacy" aria-labelledby="privacy-title">
    <h2 id="privacy-title">{fr ? 'Confidentialité' : 'Privacy'}</h2>
    <p>{fr
      ? 'Vos questions, conversations, offres et résultats restent dans ce navigateur. Seule la langue choisie est enregistrée par le site. L’hébergeur et les services que vous contactez voient votre adresse IP.'
      : 'Your questions, conversations, offers and results stay in this browser. The site saves only your language preference. The host and services you contact can see your IP address.'}</p>
    <p>{contactEnabled ? (fr
      ? 'Sur envoi volontaire, Form.taxi transmet votre message à Mickaël VO pour répondre à votre demande (intérêt légitime). Hébergement allemand, email via Mailjet dans l’UE. Archive de 30 jours, copie email supprimée sous 30 jours après clôture.'
      : 'On submission, Form.taxi forwards your message to Mickaël VO to reply to your request (legitimate interest). German hosting, email via Mailjet in the EU. Archive for 30 days, email deleted within 30 days of closure.')
      : (fr ? 'Le contact passe par LinkedIn, soumis à ses propres règles de confidentialité.' : 'Contact is via LinkedIn, subject to its own privacy policy.')}</p>
    <p>{counter.configured ? (fr
      ? 'Avec votre accord révocable en haut de page, GoatCounter compte les visites de page et actions sur les CV, projets, assistant, comparaison et contact. Statistiques agrégées en Allemagne et Finlande, sans lien avec les messages. Refuser ne limite aucune fonctionnalité.'
      : 'With consent, revocable at the top, GoatCounter counts page views and actions on CVs, projects, assistant, matching and contact. Aggregates in Germany and Finland, separate from messages. Declining does not limit any feature.')
      : (fr ? 'La mesure d’audience est désactivée.' : 'Audience measurement is disabled.')}</p>
    {(contactEnabled || counter.configured) && <p>{fr
      ? 'Pour exercer vos droits (accès, rectification, opposition, effacement ou limitation), contactez Mickaël VO via la section Contact. Réclamation possible auprès de la CNIL.'
      : 'For access, correction, objection, erasure or restriction, reach Mickaël VO via Contact. You may lodge a complaint with the French data protection authority (CNIL).'}</p>}
  </section>
}
