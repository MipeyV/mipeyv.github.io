import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { createRetrievalV2 } from '../knowledge/retrievalV2'
import { createProfileAssistantV2 } from '../knowledge/assistantV2'
import { createHumanAssistant, followupQuestions, welcomeQuestions } from '../knowledge/human/assistant'
import { editorialLabels, humanRecordById } from '../knowledge/human/catalog'
import { track } from './analytics'
import { links } from './profile'
import type { AssistantAnswer } from '../knowledge/assistant'
import { categories, validateKnowledge } from '../knowledge/schema'
import type { Category, Language, RecordCatalog, SourceCatalog, RecordEntry, Source } from '../knowledge/schema'
import recordsJson from '../knowledge/records.json'
import sourcesJson from '../knowledge/sources.json'

validateKnowledge(sourcesJson, recordsJson)
const search=createRetrievalV2({records:recordsJson as RecordCatalog,sources:sourcesJson as SourceCatalog})
const answerQuestion=createHumanAssistant(createProfileAssistantV2(search))
const availableCategories=categories.filter(category=>recordsJson.records.some(record=>record.category===category))
const labels: Record<Category,Record<Language,string>>={
  professional_profile:{fr:'Profil professionnel',en:'Professional profile'},
  experience:{fr:'Expérience',en:'Experience'}, education:{fr:'Formation',en:'Education'},
  technical_skills:{fr:'Compétences techniques',en:'Technical skills'}, transferable_skills:{fr:'Compétences transférables',en:'Transferable skills'},
  public_projects:{fr:'Projets publics',en:'Public projects'}, professional_aspirations:{fr:'Aspirations professionnelles',en:'Professional aspirations'},
  interests:{fr:'Centres d’intérêt',en:'Interests'}, personal_background:{fr:'Parcours personnel',en:'Personal background'},
  accessibility:{fr:'Accessibilité',en:'Accessibility'}, disability:{fr:'Handicap',en:'Disability'}, research:{fr:'Recherche',en:'Research'}, professional_faq:{fr:'Questions professionnelles',en:'Professional FAQ'},
}
const claimLabels:Record<RecordEntry['claim_type'],Record<Language,string>>={
  statement:{fr:'Fait documenté',en:'Documented fact'},
  declared_skill:{fr:'Déclaration documentée',en:'Documented declaration'},
  documented_capability:{fr:'Capacité documentée',en:'Documented capability'},
  transferable_capability:{fr:'Capacité transférable',en:'Transferable capability'},
  reference:{fr:'Référence publique',en:'Public reference'},
  cv_statement:{fr:'Information déclarée dans le CV',en:'Statement in public CV'},
  self_assessment:{fr:'Autoévaluation approuvée',en:'Approved self-assessment'},
}
const messages={
  fr:{title:'Explorer mon profil',intro:'Posez vos questions sur Mickaël VO et consultez les sources publiques qui étayent les réponses.',
    question:'Votre question',placeholder:'Quelle est son expérience en MLOps ?',submit:'Rechercher',clear:'Effacer la recherche',category:'Catégorie',language:'Langue des résultats',all:'Toutes',
    examples:['Quelle est son expérience en MLOps ?', 'Quels projets de Deep Learning a-t-il réalisés ?', 'Quelles sont ses compétences en mathématiques ?', 'Quel est son niveau déclaré en Python ?'],
    status:(count:number)=>`${count} résultat${count===1?'':'s'} documentaire${count===1?'':'s'}`,empty:'Saisissez une question pour rechercher des informations.',abstention:'Les sources publiques disponibles ne permettent pas de répondre suffisamment à cette question. Essayez une reformulation ou une autre catégorie.',
    source:'Consulter la source', locator:'Passage', portfolio:'Portfolio public', cv:'CV public', external:'Lien public',
    privacy:'Recherche lexicale locale dans la base publique. Vos questions restent dans ce navigateur.',
    welcomeTitle:'Découvrons-nous autrement',welcomeIntro:'Au-delà de mon CV, découvrez mon parcours, mes compétences, mes motivations et ma manière d’appréhender l’ingénierie. Les réponses s’appuient sur des informations que j’ai personnellement validées.',enter:'Accéder à l’assistant',contact:'Me contacter',welcomePrivacy:'L’assistant fonctionne localement. Vos conversations restent dans ce navigateur.',suggested:'Suggestions de questions',followups:'Questions complémentaires',testimony:'Témoignage du propriétaire',original:'Consulter le témoignage',
    details:'Recherche documentaire détaillée', chat:'Assistant documentaire', chatIntro:'Réponses déterministes à partir des passages publics, avec contexte de la conversation. Historique en mémoire pendant la session.', ask:'Poser une question', send:'Envoyer', reset:'Réinitialiser la conversation', visitor:'Vous', assistant:'Assistant', thinking:'Recherche des éléments publics…', history:'Historique de conversation', expand:'Développer les sources', contextual:'Contexte de la question précédente utilisé', unknown:'Information inconnue', chatExamples:['Quels sont ses projets en IA ?', 'Quelle est son expérience en MLOps ?', 'Quel est son niveau déclaré en SQL ?'],
  },
  en:{title:'Explore my profile',intro:'Ask questions about Mickaël VO and consult the public sources supporting the answers.',
    question:'Your question',placeholder:'What is his experience in MLOps?',submit:'Search',clear:'Clear search',category:'Category',language:'Result language',all:'All',
    examples:['What is his experience in MLOps?', 'What deep learning projects has he completed?', 'What are his skills in mathematics?', 'What is his declared Python proficiency?'],
    status:(count:number)=>`${count} documentary result${count===1?'':'s'}`,empty:'Enter a question to search for information.',abstention:'The available public sources do not contain enough information to answer this question. Try rephrasing it or selecting a different category.',
    source:'View source', locator:'Passage', portfolio:'Public portfolio', cv:'Public CV', external:'Public link',
    privacy:'Local lexical search of the public catalogue. Your questions stay in this browser.',
    welcomeTitle:'Let’s get to know each other differently',welcomeIntro:'Beyond my CV, discover my journey, skills, motivations and approach to engineering. The answers are based on information I have personally approved.',enter:'Access the assistant',contact:'Contact me',welcomePrivacy:'The assistant runs locally. Your conversations stay in this browser.',suggested:'Suggested questions',followups:'Follow-up questions',testimony:'Owner’s testimony',original:'Read the testimony',
    details:'Detailed document search', chat:'Documentary assistant', chatIntro:'Deterministic answers from public passages, using conversational context. History is kept in memory during the session.', ask:'Ask a question', send:'Send', reset:'Reset conversation', visitor:'You', assistant:'Assistant', thinking:'Finding relevant public information…', history:'Conversation history', expand:'Expand sources', contextual:'Context from the previous question used', unknown:'Unknown information', chatExamples:['What are his AI projects?', 'What is his experience in MLOps?', 'What is his declared level in SQL?'],
  },
} as const

function sourceLabel(source:Source,language:Language) {
  const copy=messages[language]
  if(source.id.startsWith('testimony:'))return copy.testimony
  return source.kind==='public_cv'?`${copy.cv} (${source.language.toUpperCase()})`:source.kind==='portfolio'?copy.portfolio:copy.external
}

type Turn={question:string;answer:AssistantAnswer}
type ExplorerProps = { language: Language; openContact?: () => void }
function ConversationalAssistant({language,openContact}:ExplorerProps) {
  const copy=messages[language]
  const [opened,setOpened]=useState(false)
  const [turns,setTurns]=useState<Turn[]>([])
  const [question,setQuestion]=useState('')
  const [pending,setPending]=useState<string|null>(null)
  const timer=useRef<number|null>(null)
  const log=useRef<HTMLDivElement>(null)
  const editor=useRef<HTMLInputElement>(null)
  useEffect(()=>()=>{if(timer.current!==null)window.clearTimeout(timer.current)},[])
  useEffect(()=>{
    const container=log.current
    const latest=container?.lastElementChild
    if(container&&latest)container.scrollTop+=latest.getBoundingClientRect().top-container.getBoundingClientRect().top
  },[turns,pending])
  function ask(value:string) {
    const trimmed=value.trim()
    if(!trimmed||timer.current!==null)return
    if(!opened)track('assistant_open')
    track('assistant_interaction')
    setOpened(true);setPending(trimmed);setQuestion('')
    const previous=turns.at(-1)?.answer.context
    timer.current=window.setTimeout(()=>{
      const answer=answerQuestion(trimmed,language,previous)
      setTurns(items=>[...items,{question:trimmed,answer}])
      setPending(null);timer.current=null
      editor.current?.focus()
    },60)
  }
  function openChat() {
    track('assistant_open')
    setOpened(true);editor.current?.focus()
  }
  function openTestimony(turnIndex:number,itemIndex:number) {
    const passage=document.getElementById(`testimony-passage-${turnIndex}-${itemIndex}`)
    const details=passage?.closest('details')
    if(details)details.open=true
    passage?.focus()
  }
  function reset() {
    if(timer.current!==null)window.clearTimeout(timer.current)
    timer.current=null;setTurns([]);setQuestion('');setPending(null);editor.current?.focus()
  }
  const last=turns.at(-1)?.answer
  const relatedQuestions=last?followupQuestions(last,language).filter(example=>!turns.some(turn=>turn.question===example)):[]
  const examples=opened?[...welcomeQuestions[language],...copy.chatExamples]:[...welcomeQuestions[language],copy.chatExamples[0]]
  return <div className="explorer-panel conversation-panel" aria-labelledby="assistant-title">
    {!opened?<div className="assistant-welcome">
      <h3 id="assistant-title">{copy.welcomeTitle}</h3>
      <p className="assistant-welcome-intro">{copy.welcomeIntro}</p>
      <div className="assistant-welcome-actions">
        <button type="button" className="btn primary" onClick={openChat}>{copy.enter}</button>
        {openContact && <button className="btn outline" onClick={openContact}>{copy.contact}</button>}
        {links.linkedIn && <a className="btn outline" onClick={()=>track('contact_click')} href={links.linkedIn}>{openContact?'LinkedIn':copy.contact} <span aria-hidden="true">↗</span></a>}
      </div>
      <p className="assistant-local-note">{copy.welcomePrivacy}</p>
    </div>:<div className="conversation-heading"><div><h3 id="assistant-title">{copy.chat}</h3><p className="matching-muted">{copy.chatIntro}</p></div><button type="button" className="btn outline" onClick={reset} disabled={!turns.length&&!pending&&!question}>{copy.reset}</button></div>}
    {!turns.length&&!pending&&<div className="assistant-suggestions"><p>{copy.suggested}</p><div className="explorer-examples chat-examples">{examples.map(example=><button type="button" key={example} onClick={()=>ask(example)}>{example}</button>)}</div></div>}
    {opened&&<div className="conversation-log" role="log" aria-label={copy.history} ref={log} tabIndex={0} aria-live="polite">
      {turns.map((turn,index)=><div className="conversation-turn" key={index}>
        <div className="conversation-question"><span>{copy.visitor}</span><p>{turn.question}</p></div>
        <article className="conversation-answer" lang={turn.answer.language}>
          <span className="conversation-speaker">{messages[turn.answer.language].assistant}</span>
          <p>{turn.answer.status==='abstained'&&<strong>{messages[turn.answer.language].unknown} — </strong>}{turn.answer.message}</p>
          {turn.answer.contextual&&<p className="matching-muted">{messages[turn.answer.language].contextual}</p>}
          {turn.answer.items.length>0&&<ul className="conversation-items">{turn.answer.items.map(({title,text,hit},itemIndex)=>{
            const human=humanRecordById.get(hit.record.id)
            return <li key={hit.record.id}>
              <div className="explorer-card-tags"><span className={hit.record.claim_type==='self_assessment'?'explorer-assessment':''}>{human?editorialLabels[human.editorial_kind][turn.answer.language]:claimLabels[hit.record.claim_type][turn.answer.language]}</span></div>
              {!human&&<strong>{title}</strong>}<p>{text}</p>
              {human?<button type="button" className="conversation-citation testimony-citation" aria-controls={`conversation-sources-${index}`} onClick={()=>openTestimony(index,itemIndex)}>[{itemIndex+1}] {messages[turn.answer.language].original} · {human.fiche}.{human.paragraph}</button>:<a className="conversation-citation" href={hit.source.url}>[{itemIndex+1}] {messages[turn.answer.language].source} · {sourceLabel(hit.source,turn.answer.language)}</a>}
            </li>
          })}</ul>}
          {turn.answer.items.length>0&&<details className="conversation-sources" id={`conversation-sources-${index}`}><summary>{messages[turn.answer.language].expand} ({turn.answer.items.length})</summary><ol>{turn.answer.items.map(({hit},itemIndex)=><li key={hit.record.id} id={`testimony-passage-${index}-${itemIndex}`} tabIndex={-1}><strong>{hit.record.title}</strong><blockquote>{hit.excerpt}</blockquote>{humanRecordById.has(hit.record.id)?<p className="matching-muted">{sourceLabel(hit.source,turn.answer.language)}</p>:<a href={hit.source.url}>{messages[turn.answer.language].source} · {sourceLabel(hit.source,turn.answer.language)}</a>}<p className="matching-muted">{messages[turn.answer.language].locator} — {hit.record.source_locator}</p></li>)}</ol></details>}
        </article>
      </div>)}
      {pending&&<div className="conversation-turn"><div className="conversation-question"><span>{copy.visitor}</span><p>{pending}</p></div><p className="conversation-thinking" role="status">{copy.thinking}</p></div>}
    </div>}
    {opened&&!pending&&relatedQuestions.length>0&&<div className="assistant-suggestions followup-suggestions"><p>{copy.followups}</p><div className="explorer-examples">{relatedQuestions.map(example=><button type="button" key={example} onClick={()=>ask(example)}>{example}</button>)}</div></div>}
    <form onSubmit={event=>{event.preventDefault();ask(question)}}>
      <label className="matching-field" htmlFor="assistant-question">{copy.ask}</label>
      <div className="explorer-query"><input ref={editor} id="assistant-question" type="text" value={question} onChange={event=>setQuestion(event.target.value)} maxLength={400} placeholder={copy.placeholder}/><button type="submit" className="btn primary" disabled={!question.trim()||pending!==null}>{copy.send}</button></div>
      <p className="matching-muted explorer-privacy">{copy.privacy}</p>
    </form>
    {opened && openContact && <button className="btn outline" onClick={openContact}>{copy.contact}</button>}
  </div>
}

export default function ProfileExplorer({language,openContact}:ExplorerProps) {
  const copy=messages[language]
  const [query,setQuery]=useState('')
  const [submitted,setSubmitted]=useState<string|null>(null)
  const [category,setCategory]=useState<Category|'all'>('all')
  const [resultLanguage,setResultLanguage]=useState<Language|'all'>('all')
  const result=useMemo(()=>submitted===null?null:search(submitted,{language:resultLanguage,preferredLanguage:language,category:category==='all'?undefined:category,topK:5}),[submitted,resultLanguage,language,category])
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(query.trim())
  }
  function chooseExample(example:string) { setQuery(example);setSubmitted(example) }
  function clear() { setQuery('');setSubmitted(null) }
  return <section className="band profile-explorer" id="explore-profile" aria-labelledby="explorer-title">
    <div className="shell section">
      <div className="section-head"><h2 id="explorer-title">{copy.title}</h2><p>{copy.intro}</p></div>
      <ConversationalAssistant language={language} openContact={openContact}/>
      <details className="explorer-panel detailed-search"><summary>{copy.details}</summary>
        <form onSubmit={submit}>
          <label className="matching-field" htmlFor="profile-question">{copy.question}</label>
          <div className="explorer-query">
            <input id="profile-question" type="search" value={query} onChange={event=>{setQuery(event.target.value);setSubmitted(null)}} maxLength={400} placeholder={copy.placeholder}/>
            <button type="submit" className="btn primary" disabled={!query.trim()}>{copy.submit}</button>
            <button type="button" className="btn outline" onClick={clear} disabled={!query&&!submitted}>{copy.clear}</button>
          </div>
          <p className="matching-muted explorer-privacy">{copy.privacy}</p>
          <div className="explorer-filters">
            <label className="matching-field">{copy.category}<select value={category} onChange={event=>setCategory(event.target.value as Category|'all')}>
              <option value="all">{copy.all}</option>{availableCategories.map(item=><option key={item} value={item}>{labels[item][language]}</option>)}
            </select></label>
            <label className="matching-field">{copy.language}<select value={resultLanguage} onChange={event=>setResultLanguage(event.target.value as Language|'all')}>
              <option value="all">{copy.all}</option><option value="fr" lang="fr">Français</option><option value="en" lang="en">English</option>
            </select></label>
          </div>
        </form>
        <div className="explorer-examples">{copy.examples.map(example=><button type="button" key={example} onClick={()=>chooseExample(example)}>{example}</button>)}</div>
        {result&&<div className="explorer-results">
          <p role="status" className={result.abstention?'matching-notice':'explorer-count'}>{result.abstention?(result.abstention==='empty'?copy.empty:copy.abstention):copy.status(result.hits.length)}</p>
          {result.hits.length>0&&<ol className="explorer-list">{result.hits.map(({record,excerpt,source})=><li key={record.concept_id} className="explorer-card">
            <div className="explorer-card-tags"><span>{labels[record.category][language]}</span><span className={record.claim_type==='self_assessment'?'explorer-assessment':''}>{claimLabels[record.claim_type][language]}</span><span lang={record.language}>{record.language.toUpperCase()}</span></div>
            <h3 lang={record.language}>{record.title}</h3>
            <p className="explorer-excerpt" lang={record.language}>{excerpt}</p>
            <div className="explorer-citation"><a href={record.source_url}>{copy.source} · {sourceLabel(source,language)}</a><p className="matching-muted" lang={record.language}>{copy.locator} — {record.source_locator}</p></div>
          </li>)}</ol>}
        </div>}
      </details>
    </div>
  </section>
}
