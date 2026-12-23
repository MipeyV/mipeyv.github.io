import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { normalize, analyzeOffer, extractRequirements } from './matching'
import { levelMentions, relativeLevel } from './proficiencyLevels'
import { buildSkillsMatrix, compareSkill, dashboardMatchingCatalog, expectedLevel, initialSimulation, learningPotential, skillRelations } from './skillsPotential'
import { candidateProfile } from './candidateProfile'
import type { Language } from './profile'
import sources from '../knowledge/sources.json'
import records from '../knowledge/records.json'

const offers = {
  fr: `Data Scientist / ML Engineer
Compétences obligatoires :
Maîtrise de Python
Connaissance de SQL
Expérience opérationnelle en PySpark
Au moins cinq années de pratique de Python.
Compétences appréciées
Familiarité avec Microsoft Fabric
Notions de Docker
Optimisation stochastique
Kubernetes
Rémunération : 50 000 €
Localisation : Paris
Entreprise : Apache Spark`,
  en: `Data Scientist / ML Engineer
Required skills:
Mastery of Python
Knowledge of SQL
Operational experience with PySpark
At least five years of Python experience.
Nice-to-have skills:
Familiarity with Microsoft Fabric
Basic knowledge of Docker
Stochastic optimization
Kubernetes
Salary: $50,000
Location: Paris
Company: Apache Spark`,
}
function analyze(text: string, language:Language='en') {
  const extraction=extractRequirements(text,dashboardMatchingCatalog)
  return {extraction,results:analyzeOffer(text,extraction.requirements,language,dashboardMatchingCatalog)}
}
afterEach(()=>{cleanup();localStorage.clear()})

describe('Explicit proficiency and relative level',()=>{
  it.each([
    ['Notions de Docker','notions'],['Familiarity with SQL','familiarity'],['Connaissance de Python','knowledge'],
    ['Operational experience with PySpark','operational'],['Maîtrise de Python','mastery'],['Expertise avancée en Python','advanced'],
    ['Basic knowledge of Python','notions'],['Advanced proficiency in Python','advanced'],
  ])('recognizes %s as %s',(text,tier)=>expect(levelMentions(normalize(text)).map(item=>item.level)).toEqual([tier]))
  it('only calculates a bounded relative level from two valid values',()=>{
    expect(relativeLevel(60,80)).toBe(75)
    expect(relativeLevel(76.5,60)).toBe(100)
    expect(relativeLevel(0,40)).toBe(0)
    for(const [a,b] of [[null,40],[60,null],[60,0],[-1,80],[101,80],[60,101],[NaN,80]])expect(relativeLevel(a,b)).toBeNull()
  })
  it('abstains for missing, contradictory or ambiguous levels and keeps duration separate',()=>{
    for(const text of ['Python','At least 5 years of Python experience.','Knowledge of Python\nMastery of Python']){
      const match=analyze(text).results.matches.find(item=>item.requirement.skillId==='python')!
      expect(match).toBeTruthy();expect(expectedLevel(match).score).toBeNull()
    }
    const text='Mastery of Python or SQL'
    const extraction=extractRequirements(text,dashboardMatchingCatalog)
    expect(extraction.requirements.every(row=>!row.include)).toBe(true)
    const results=analyzeOffer(text,extraction.requirements.filter(row=>row.skillId==='python').map(row=>({...row,include:true})),'en',dashboardMatchingCatalog)
    expect(expectedLevel(results.matches[0]).score).toBeNull()
    expect(analyze('At least 5 years of Python experience.').results.experienceConstraints[0].minimumMonths).toBe(60)
  })
  it.each(['fr','en'] as const)('extracts the fictional Data Scientist / ML Engineer offer in %s',language=>{
    const {extraction,results}=analyze(offers[language],language)
    const mapped=Object.fromEntries(results.matches.map(match=>[match.requirement.skillId,[match.requirement.priority,expectedLevel(match).score]]))
    expect(mapped).toEqual({python:['required',80],sql:['required',40],pyspark:['required',60],fabric:['preferred',30],docker:['preferred',20],'stochastic-optimization':['preferred',null],kubernetes:['preferred',null]})
    expect(extraction.requirements.filter(row=>row.issue==='metadata')).toHaveLength(3)
    expect(results.experienceConstraints).toEqual([expect.objectContaining({minimumMonths:60,verification:'UNVERIFIED',skillIds:['python']})])
    expect(results.matches.find(match=>match.requirement.skillId==='docker')?.status).toBe('UNKNOWN')
  })
  it.each(['Compétences appréciées : Docker','Preferred skills: Docker','Desired skills: Docker','Nice-to-have skills: Docker','Appreciated skills: Docker'])('recognizes preferred header %s',text=>expect(analyze(text).results.matches[0].requirement.priority).toBe('preferred'))
})

describe('Personal matrix and source-backed transferability',()=>{
  it('keeps uncalibrated personal values and technology durations empty with bilingual public sources',()=>{
    const fr=buildSkillsMatrix('fr'), en=buildSkillsMatrix('en')
    expect(fr.map(skill=>skill.id)).toEqual(en.map(skill=>skill.id))
    expect(fr.filter(skill=>skill.personal).map(skill=>skill.id)).toEqual(en.filter(skill=>skill.personal).map(skill=>skill.id))
    for(const matrix of [fr,en])for(const skill of matrix){
      expect(skill.approvedLevel).toBe(skill.assessment?.operational_proficiency??null);expect(skill.assessmentDate).toBeNull();expect(skill.documentedExperienceMonths).toBeNull()
      expect(skill.assessment?.conceptual_proficiency).toBeUndefined();expect(skill.assessment?.autonomous_proficiency).toBeUndefined();expect(skill.assessment?.ai_augmented_proficiency).toBeUndefined()
      for(const proof of skill.evidence){
        expect(sources.sources.some(source=>source.id===proof.source_id)).toBe(true)
        if(proof.knowledge_concept_id)expect(records.records.some(record=>record.concept_id===proof.knowledge_concept_id)).toBe(true)
      }
    }
    expect(fr.find(skill=>skill.id==='java')?.evidence[0].source_id).toBe('cv:fr')
  })
  it('validates every directed relation against real public evidence and matrix concepts',()=>{
    const matrix=buildSkillsMatrix('en'), evidence=candidateProfile('en').evidence
    expect(new Set(skillRelations.map(edge=>edge.id)).size).toBe(skillRelations.length)
    for(const edge of skillRelations){
      expect(matrix.find(skill=>skill.id===edge.from)?.personal).toBe(true)
      expect(matrix.some(skill=>skill.id===edge.to)).toBe(true)
      expect(edge.evidence_ids.length).toBeGreaterThan(0)
      expect(edge.evidence_ids.every(id=>evidence.some(item=>item.id===id))).toBe(true)
      expect(edge.explanation.fr.length).toBeGreaterThan(10);expect(edge.explanation.en.length).toBeGreaterThan(10)
      expect(learningPotential(edge.to,'en',matrix).justifications.some(item=>item.id===edge.id)).toBe(true)
    }
  })
  it('uses the strongest explicit relation, abstains without evidence, and keeps status and simulation separate',()=>{
    const matrix=buildSkillsMatrix('en')
    for(const [id,index] of [['spark',80],['fabric',50],['stochastic-optimization',80],['nlp',25],['electrical-maintenance',null]] as const)expect(learningPotential(id,'en',matrix).index).toBe(index)
    expect(learningPotential('fabric','en',matrix.map(skill=>skill.id==='databricks'||skill.id==='pyspark'?{...skill,personal:false}:skill)).index).toBeNull()
    const match=analyze('Mastery of Docker').results.matches[0]
    const comparison=compareSkill(match,matrix,'en',{enabled:true,values:{docker:60}})
    expect(comparison).toMatchObject({relative:75,simulated:true,current:60,potential:{index:50},match:{status:'UNKNOWN'},skill:{approvedLevel:null}})
    expect(compareSkill(match,matrix,'en',initialSimulation).relative).toBeNull()
  })
})

it('runs the dashboard directly, filters and sorts, shows sources on demand and simulates locally in both languages',async()=>{
  localStorage.setItem('portfolio-language','en')
  const user=userEvent.setup()
  render(<App/> )
  await user.click(screen.getByRole('textbox',{name:'Job description'}))
  await user.paste(offers.en)
  await user.click(screen.getByRole('button',{name:'Run analysis'}))
  const results=screen.getByRole('region',{name:'Analysis results'})
  const rows=()=>results.querySelectorAll('.skill-dashboard-row')
  expect(rows()).toHaveLength(7)
  expect(document.querySelector('.review-panel')).not.toHaveProperty('open',true)
  expect(document.querySelector('.secondary-review')).not.toHaveProperty('open',true)
  const python=within(results).getByRole('heading',{name:'Python'}).closest('article')!
  expect(within(python).getByText('Not provided')).toBeTruthy()
  expect(within(python).getByRole('meter',{name:/Required · reference/})).toHaveProperty('ariaValueNow','100')
  expect(python.querySelector('details')).not.toHaveProperty('open',true)
  await user.click(within(python).getByText('Sources and explanations'))
  expect(within(python).getAllByText('Mastery of Python').length).toBeGreaterThan(0)
  await user.click(screen.getByRole('checkbox',{name:'Enable local simulation'}))
  await user.type(within(python).getByRole('spinbutton',{name:'Simulated level Python'}),'60')
  expect(within(python).getByText('75 % · Simulated 60/100')).toBeTruthy()
  await user.selectOptions(within(results).getByRole('combobox',{name:'Priority'}),'preferred')
  expect(rows()).toHaveLength(4)
  await user.selectOptions(within(results).getByRole('combobox',{name:'Domain'}),'data-platforms')
  expect(rows()).toHaveLength(3)
  await user.selectOptions(within(results).getByRole('combobox',{name:'Status'}),'UNKNOWN')
  expect(rows()).toHaveLength(3)
  await user.selectOptions(within(results).getByRole('combobox',{name:'Sort by'}),'potential')
  expect(rows()[0].querySelector('h4')?.textContent).toBe('Docker')
  await user.selectOptions(within(results).getByRole('combobox',{name:'Priority'}),'all')
  await user.selectOptions(within(results).getByRole('combobox',{name:'Domain'}),'all')
  await user.selectOptions(within(results).getByRole('combobox',{name:'Status'}),'all')
  await user.click(screen.getByRole('button',{name:'FR'}))
  expect(screen.getByText('75 % · Simulé 60/100')).toBeTruthy()
  expect(Object.keys(localStorage)).toEqual(['portfolio-language'])
  await user.click(screen.getByRole('button',{name:'Effacer les valeurs simulées'}))
  expect(screen.queryByText('75 % · Simulé 60/100')).toBeNull()
  await user.click(screen.getByRole('button',{name:'Effacer'}))
  expect(screen.getByRole('checkbox',{name:'Activer la simulation locale'})).toHaveProperty('checked',false)
  expect(screen.queryByRole('region',{name:'Résultats de l’analyse'})).toBeNull()
})
