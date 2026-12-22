import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { analyzeOffer, extractRequirements, MATCHING_RULES_VERSION } from './matching'
import { analyzeOffer as analyzeV1, extractRequirements as extractV1 } from './matchingV1'
import { benchmarkScenarios } from './matchingBenchmark'
import type { Language } from './profile'

afterEach(() => { cleanup(); localStorage.clear() })
const analyze = (text: string, language: Language = 'fr') => analyzeOffer(text, extractRequirements(text).requirements, language)

describe('P2.3.1 experience duration', () => {
  it.each([
    ['5 ans d’expérience en Python.', 'specified', {specifiedMonths:60}],
    ['Cinq années d’expérience en Python.', 'specified', {specifiedMonths:60}],
    ['Au moins cinq années de pratique de Python.', 'minimum', {minimumMonths:60}],
    ['At least five years of Python experience.', 'minimum', {minimumMonths:60}],
    ['Required: 3+ years of Python experience.', 'minimum', {minimumMonths:36}],
    ['Between two and four years of Python experience.', 'range', {minimumMonths:24,maximumMonths:48}],
    ['Entre deux et quatre ans d’expérience en Python.', 'range', {minimumMonths:24,maximumMonths:48}],
    ['Required: 2–4 years of Python experience.', 'range', {minimumMonths:24,maximumMonths:48}],
    ['Minimum de 18 mois de pratique de Python.', 'minimum', {minimumMonths:18}],
    ['Required: 5 or more years of Python experience.', 'minimum', {minimumMonths:60}],
  ] as const)('separates skill evidence and duration for %s', (text,kind,bounds) => {
    const extraction=extractRequirements(text)
    expect(extraction.experienceConstraints).toEqual([expect.objectContaining({kind,...bounds,source:expect.any(String),verification:'UNVERIFIED',scope:'skill',skillIds:['python']})])
    expect(extraction.requirements.find(row=>row.skillId==='python')?.include).toBe(true)
    const result=analyze(text)
    expect(result.rulesVersion).toBe('1.0.1')
    expect(result.matches).toHaveLength(1)
    expect(result.matches[0]).toMatchObject({status:'DOCUMENTED',experienceConstraints:[expect.objectContaining({kind,...bounds,verification:'UNVERIFIED'})]})
    expect(result.matches[0].evidence.some(e=>e.id==='financial-mdl')).toBe(true)
    expect(result.groups.reduce((n,group)=>n+group.total,0)).toBe(1)
  })
  it.each(['3+ years of professional experience.','Entre deux et quatre ans d’expérience.'])('keeps general experience outside technical denominators: %s', text => {
    const result=analyze(text)
    expect(result.experienceConstraints).toHaveLength(1)
    expect(result.experienceConstraints[0]).toMatchObject({scope:'general',skillIds:[],verification:'UNVERIFIED'})
    expect(result.matches).toEqual([])
    expect(result.groups.every(group=>group.total===0)).toBe(true)
  })
  it.each(['Required: Python 3.11.','SQL version 2022.','Python, 20 records, 5 users.','Python (2021–2025).','Python 5 years ago.','Contrat de 3 ans en Python.','Python experience, project lasts 5 years.'])('does not interpret unrelated quantities as experience: %s', text=>{
    expect(extractRequirements(text).experienceConstraints).toEqual([])
  })
  it.each(['5 years of Python or Java experience.','Several years of Python experience.','Entre quatre et deux ans d’expérience en Python.','5 years experience with Python and SQL.','No requirement for 5 years of Python experience.'])('flags ambiguous/negative or multi-skill scope: %s',text=>{
    const extraction=extractRequirements(text)
    expect(extraction.experienceConstraints.length).toBeGreaterThan(0)
    expect(extraction.experienceConstraints.every(c=>c.scope==='ambiguous'&&c.verification==='UNVERIFIED')).toBe(true)
    expect(extraction.requirements.filter(row=>row.skillId).every(row=>!row.include)).toBe(true)
  })
  it('does not derive a skill duration from general experience, career dates, or manual correction',()=>{
    const text='Required: Python and 3 years of professional experience.'
    const result=analyze(text,'en')
    expect(result.matches[0].status).toBe('DOCUMENTED')
    expect(result.matches[0].experienceConstraints).toEqual([])
    expect(result.experienceConstraints[0]).toMatchObject({scope:'general',specifiedMonths:36,verification:'UNVERIFIED'})
    const qualified='5 years of Python experience.'
    const rows=extractRequirements(qualified).requirements.map(row=>({...row,skillId:'sql',include:true}))
    expect(analyzeOffer(qualified,rows,'en').matches[0].experienceConstraints).toEqual([])
  })
  it('excludes protected excerpts before duration detection',()=>{
    expect(extractRequirements('Applicants aged 30 years with 5 years of Python experience.').experienceConstraints).toEqual([])
  })
  it('preserves the original P2.3 corpus and non-duration match outcomes without changing historical rules',()=>{
    expect(MATCHING_RULES_VERSION).toBe('1.0.1')
    for (const scenario of benchmarkScenarios) for(const language of ['fr','en'] as const){
      const text=scenario.text[language]
      const previous=analyzeV1(text,extractV1(text).requirements,language)
      const current=analyze(text,language)
      expect(current.experienceConstraints).toEqual([])
      expect(current.matches.map(({experienceConstraints,...match})=>match)).toEqual(previous.matches)
      expect(current.groups).toEqual(previous.groups)
    }
  })
})

it('shows documented Python and unverified duration in both languages and keeps them separate',async()=>{
  localStorage.setItem('portfolio-language','fr')
  const user=userEvent.setup()
  render(<App />)
  await user.type(screen.getByRole('textbox',{name:'Texte de l’offre'}),'Au moins cinq années de pratique de Python.')
  await user.click(screen.getByRole('button',{name:'Détecter les exigences'}))
  expect(screen.getByRole('region',{name:'Contraintes d’ancienneté'})).toBeTruthy()
  await user.click(screen.getByRole('button',{name:'Lancer l’analyse'}))
  const detail=screen.getByRole('region',{name:'Résultats de l’analyse'}).querySelector('.match-detail') as HTMLElement
  expect(within(detail).getByText(/Documentée/)).toBeTruthy()
  expect(within(detail).getByText('Ancienneté demandée : non vérifiée')).toBeTruthy()
  await user.click(screen.getByRole('button',{name:'EN'}))
  const enDetail=screen.getByRole('region',{name:'Analysis results'}).querySelector('.match-detail') as HTMLElement
  expect(within(enDetail).getByText(/Documented/)).toBeTruthy()
  expect(within(enDetail).getByText('Required experience duration: unverified')).toBeTruthy()
  await user.click(screen.getByRole('button',{name:'Clear'}))
  expect(screen.queryByRole('region',{name:'Experience duration requirements'})).toBeNull()
})
