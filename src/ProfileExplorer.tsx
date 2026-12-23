import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { createRetrieval } from '../knowledge/retrieval'
import { categories, validateKnowledge } from '../knowledge/schema'
import type { Category, Language, RecordCatalog, SourceCatalog, RecordEntry, Source } from '../knowledge/schema'
import recordsJson from '../knowledge/records.json'
import sourcesJson from '../knowledge/sources.json'

validateKnowledge(sourcesJson, recordsJson)
const search=createRetrieval({records:recordsJson as RecordCatalog,sources:sourcesJson as SourceCatalog})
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
  fr:{title:'Explorer mon profil',intro:'Recherchez dans les informations publiques du portfolio et des CV. Les résultats présentent les passages pertinents et leurs sources.',
    question:'Votre question',placeholder:'Quelle est son expérience en MLOps ?',submit:'Rechercher',clear:'Effacer la recherche',category:'Catégorie',language:'Langue des résultats',all:'Toutes',
    examples:['Quelle est son expérience en MLOps ?', 'Quels projets de Deep Learning a-t-il réalisés ?', 'Quelles sont ses compétences en mathématiques ?', 'Quel est son niveau déclaré en Python ?'],
    status:(count:number)=>`${count} résultat${count===1?'':'s'} documentaire${count===1?'':'s'}`,empty:'Saisissez une question pour rechercher des informations.',abstention:'Les sources publiques disponibles ne permettent pas de répondre suffisamment à cette question. Essayez une reformulation ou une autre catégorie.',
    source:'Consulter la source', locator:'Passage', portfolio:'Portfolio public', cv:'CV public', external:'Lien public',
    privacy:'Recherche lexicale locale dans la base publique. Vos questions restent dans ce navigateur.',
  },
  en:{title:'Explore my profile',intro:'Search the public information from the portfolio and CVs. Results show relevant passages with their sources.',
    question:'Your question',placeholder:'What is his experience in MLOps?',submit:'Search',clear:'Clear search',category:'Category',language:'Result language',all:'All',
    examples:['What is his experience in MLOps?', 'What deep learning projects has he completed?', 'What are his skills in mathematics?', 'What is his declared Python proficiency?'],
    status:(count:number)=>`${count} documentary result${count===1?'':'s'}`,empty:'Enter a question to search for information.',abstention:'The available public sources do not contain enough information to answer this question. Try rephrasing it or selecting a different category.',
    source:'View source', locator:'Passage', portfolio:'Public portfolio', cv:'Public CV', external:'Public link',
    privacy:'Local lexical search of the public catalogue. Your questions stay in this browser.',
  },
} as const

function sourceLabel(source:Source,language:Language) {
  const copy=messages[language]
  return source.kind==='public_cv'?`${copy.cv} (${source.language.toUpperCase()})`:source.kind==='portfolio'?copy.portfolio:copy.external
}

export default function ProfileExplorer({language}:{language:Language}) {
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
      <div className="explorer-panel">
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
      </div>
    </div>
  </section>
}
