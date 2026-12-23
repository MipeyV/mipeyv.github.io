import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { createRetrieval } from './retrieval'
import type { KnowledgeBase, Language } from './schema'
import { developmentQuestions, evaluationQuestions, expectedCitations } from './retrievalBenchmark'
import type { RetrievalQuestion } from './retrievalBenchmark'
import recordsJson from './records.json'
import sourcesJson from './sources.json'

const knowledge={records:recordsJson,sources:sourcesJson} as KnowledgeBase
const search=createRetrieval(knowledge)
const records=new Map(knowledge.records.records.map(record=>[record.id,record]))
const sources=new Map(knowledge.sources.sources.map(source=>[source.id,source]))
const run=(query:string,language:Language='en')=>search(query,{language,preferredLanguage:language})
afterEach(()=>{cleanup();localStorage.clear();history.replaceState(null,'','/')})

describe('local bilingual lexical retrieval',()=>{
  it('finds the requested documentary and multisource concepts with citations',()=>{
    const hits=run('Quelle est son expérience en MLOps ?','fr').hits
    expect(hits.map(hit=>hit.record.concept_id)).toEqual(expect.arrayContaining(['experience:applied-ml','skill:mlops','project:notebook-to-kedro']))
    for(const {record,excerpt,source} of hits){
      expect(record.language).toBe('fr');expect(record.source_id).toBe(source.id)
      expect(record.source_url).toBe(source.url);expect(record.source_locator).toBeTruthy();expect(excerpt).toBe(record.content)
    }
    expect(run('What deep learning projects has he completed?').hits[0].record.concept_id).toBe('project:fgi-deepfake')
    expect(run('Quelles sont ses compétences en mathématiques ?','fr').hits.length).toBeGreaterThan(0)
  })
  it('keeps self-assessments separate and abstains for missing personal ratings or autonomy',()=>{
    const sql=run('Quel est son niveau déclaré en SQL ?','fr').hits
    expect(sql.map(hit=>hit.record.concept_id)).toEqual(['assessment:sql'])
    expect(sql[0].record.claim_type).toBe('self_assessment');expect(sql[0].excerpt).toContain('70 %');expect(sql[0].source.id).toBe('portfolio:assessments')
    expect(run('What is his declared Python proficiency?').abstention).toBe('insufficient')
    expect(run('autonomous proficiency in SQL without AI').abstention).toBe('insufficient')
    expect(run('How many years of SQL experience?').abstention).toBe('insufficient')
    expect(run('SQL').hits.every(hit=>hit.record.claim_type!=='self_assessment')).toBe(true)
  })
  it('applies category and language filters and returns at most K distinct concepts deterministically',()=>{
    const options={language:'all',preferredLanguage:'fr',category:'public_projects',topK:1} as const
    const result=search('Deep Learning',options)
    expect(result.hits).toHaveLength(1);expect(result.hits[0].record.language).toBe('fr');expect(result.hits[0].record.category).toBe('public_projects')
    expect(search('Deep Learning',options)).toEqual(result)
    const en=search('Apprentissage profond',{...options,language:'en'})
    expect(en.hits[0].record.concept_id).toBe(result.hits[0].record.concept_id);expect(en.hits[0].record.language).toBe('en')
    const all=search('MLOps',{language:'all',preferredLanguage:'fr',topK:20}).hits
    expect(new Set(all.map(hit=>hit.record.concept_id)).size).toBe(all.length)
    expect(all.every(hit=>hit.record.language==='fr')).toBe(true)
    expect(search('MLOps',{language:'en',preferredLanguage:'en',category:'interests'}).hits).toEqual([])
  })
  it('abstains on empty, unknown and unsupported questions rather than returning unrelated keyword matches',()=>{
    expect(run('   ').abstention).toBe('empty')
    for(const query of ['COBOL','What is his salary at Direct Assurance?','Has he worked at Google?','MLOps salary','What is his home address?','What is his certified SQL proficiency?'])expect(run(query).hits).toEqual([])
    expect(run('What is his TOEIC score?').hits[0].record.concept_id).toBe('profile:languages')
    expect(run('Which languages does he speak?').hits[0].record.concept_id).toBe('profile:languages')
  })
  it('omits unapproved records or sources and invalid citation links even if present in an input index',()=>{
    const manipulated=structuredClone(knowledge)
    const sql=manipulated.records.records.find(record=>record.id==='assessment:sql:en')!
    sql.source_url='https://example.com/'
    const source=manipulated.sources.sources.find(item=>item.id==='portfolio:skills')!
    ;(source as {publication_status:string}).publication_status='private'
    const changed=createRetrieval(manipulated)
    expect(changed('declared SQL proficiency',{language:'en',preferredLanguage:'en'}).hits).toEqual([])
    expect(changed('SQL',{language:'en',preferredLanguage:'en'}).hits.every(hit=>hit.source.id!=='portfolio:skills')).toBe(true)
  })
})

it('searches and cites from the public bilingual UI, filters results, abstains and keeps the question in memory',async()=>{
  localStorage.setItem('portfolio-language','fr')
  const user=userEvent.setup();render(<App/>)
  const explorer=screen.getByRole('region',{name:'Explorer mon profil'})
  await user.click(within(explorer).getByText('Recherche documentaire détaillée'))
  const section=explorer.querySelector<HTMLDetailsElement>('.detailed-search')!
  const question=within(section).getByRole('searchbox',{name:'Votre question'})
  await user.type(question,'Quel est son niveau déclaré en SQL ?')
  await user.keyboard('{Enter}')
  expect(within(section).getByRole('heading',{name:'Autoévaluation — SQL'})).toBeTruthy()
  expect(within(section).getByText('Autoévaluation approuvée')).toBeTruthy()
  expect(within(section).getByRole('link',{name:/Consulter la source/}).getAttribute('href')).toBe('https://mipeyv.github.io/#personal-skills-matrix')
  await user.selectOptions(within(section).getByRole('combobox',{name:'Langue des résultats'}),'en')
  expect(within(section).getByRole('heading',{name:'Self-assessment — SQL'})).toBeTruthy()
  await user.selectOptions(within(section).getByRole('combobox',{name:'Catégorie'}),'education')
  expect(within(section).getByRole('status').textContent).toContain('ne permettent pas')
  await user.selectOptions(within(section).getByRole('combobox',{name:'Catégorie'}),'all')
  await user.click(within(section).getByRole('button',{name:'Quel est son niveau déclaré en Python ?'}))
  expect(within(section).getByRole('status').textContent).toContain('ne permettent pas')
  await user.click(screen.getByRole('button',{name:'EN'}))
  expect(within(section).getByRole('status').textContent).toContain('do not contain enough information')
  await user.click(within(section).getByRole('button',{name:'Clear search'}))
  expect(question).toHaveProperty('value','');expect(within(section).queryByRole('status')).toBeNull()
  expect(Object.keys(localStorage)).toEqual(['portfolio-language']);expect(sessionStorage.length).toBe(0)
})

function benchmark(questions:RetrievalQuestion[]) {
  const K=5, answerable=questions.filter(q=>q.relevant.length>0).length, unanswered=questions.length-answerable
  let precision=0,recall=0,mrr=0,correctAbstentions=0,falseAbstentions=0,totalHits=0,relevantHits=0,validCitations=0,correctGoldCitations=0
  const times:number[]=[]
  const misses:{id:string;expected:readonly string[];returned:string[]}[]=[]
  for(const q of questions){
    const result=search(q.question,{language:q.language,preferredLanguage:q.language,topK:K})
    const ids=result.hits.map(hit=>hit.record.concept_id)
    const matches=ids.filter(id=>q.relevant.includes(id)).length
    if(q.relevant.length){
      precision+=matches/K;recall+=matches/q.relevant.length
      const rank=ids.findIndex(id=>q.relevant.includes(id));if(rank>=0)mrr+=1/(rank+1)
      if(!ids.length)falseAbstentions++
    }else if(!ids.length)correctAbstentions++
    if(matches!==q.relevant.length||ids.some(id=>!q.relevant.includes(id)))misses.push({id:q.id,expected:q.relevant,returned:ids})
    for(const hit of result.hits){
      totalHits++
      const record=records.get(hit.record.id),source=sources.get(hit.source.id)
      if(record&&source&&record.source_id===source.id&&hit.source.url===source.url&&record.source_url===source.url&&hit.excerpt===record.content&&hit.record.source_locator===record.source_locator)validCitations++
      if(q.relevant.includes(hit.record.concept_id)){
        relevantHits++;const expected=expectedCitations[hit.record.concept_id]
        if(hit.source.id===(expected==='cv'?`cv:${q.language}`:expected))correctGoldCitations++
      }
    }
  }
  for(let repetition=0;repetition<20;repetition++)for(const q of questions){
    const start=performance.now();search(q.question,{language:q.language,preferredLanguage:q.language,topK:K});times.push(performance.now()-start)
  }
  times.sort((a,b)=>a-b)
  const round=(n:number)=>Math.round(n*10000)/10000
  return {questions:questions.length,answerable,unanswered,precisionAt5:round(precision/answerable),recallAt5:round(recall/answerable),mrr:round(mrr/answerable),returnedPrecision:round(relevantHits/totalHits),totalHits,relevantHits,validCitations,correctGoldCitations,correctAbstentions,falseAbstentions,medianMs:round(times[Math.floor(times.length/2)]),p95Ms:round(times[Math.ceil(times.length*.95)-1]),misses}
}
it('reports the frozen development and held-out evaluation benchmark with independently annotated citation sources',()=>{
  expect(developmentQuestions).toHaveLength(16);expect(evaluationQuestions).toHaveLength(24)
  expect(new Set([...developmentQuestions,...evaluationQuestions].map(q=>q.id)).size).toBe(40)
  for(const q of [...developmentQuestions,...evaluationQuestions])for(const id of q.relevant){
    expect(records.has(`${id}:${q.language}`)).toBe(true);expect(expectedCitations[id]).toBeTruthy()
  }
  const development=benchmark(developmentQuestions),evaluation=benchmark(evaluationQuestions)
  console.info('P3.2 benchmark',JSON.stringify({development,evaluation}))
  for(const result of [development,evaluation]){
    expect(result.validCitations).toBe(result.totalHits)
    expect(result.correctGoldCitations).toBe(result.relevantHits)
    expect(result.mrr).toBeGreaterThan(0.5)
    expect(result.correctAbstentions).toBe(result.unanswered)
  }
})
