import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'
import App from './App'
import { buildSkillsMatrix, compareSkill, dashboardMatchingCatalog, initialSimulation, skillRelations } from './skillsPotential'
import { extractRequirements, analyzeOffer } from './matching'
import records from '../knowledge/records.json'
import sources from '../knowledge/sources.json'

const approved = {
  sql:70,pyspark:70,databricks:80,kedro:85,mlflow:85,mlops:85,'azure-devops':80,'ci-cd':80,'model-monitoring':70,
  'machine-learning':85,'predictive-modelling':90,'model-evaluation':85,'scikit-learn':90,xgboost:85,catboost:85,'deep-learning':80,
  multimodal:80,pytorch:80,tensorflow:60,'computer-vision':80,nlp:65,optuna:80,opencv:60,langchain:80,ollama:75,numpy:80,pandas:85,
}
afterEach(()=>{cleanup();localStorage.clear()})
it('publishes the exact 27 approved values in both languages and keeps all other levels and dimensions unknown',()=>{
  for(const language of ['fr','en'] as const){
    const matrix=buildSkillsMatrix(language),personal=matrix.filter(skill=>skill.personal)
    expect(personal).toHaveLength(42)
    expect(Object.fromEntries(matrix.filter(skill=>skill.approvedLevel!==null).map(skill=>[skill.id,skill.approvedLevel]))).toEqual(approved)
    expect(personal.filter(skill=>skill.approvedLevel===null)).toHaveLength(15)
    for(const skill of matrix.filter(skill=>skill.assessment))expect(skill.assessment).toEqual({operational_proficiency:skill.approvedLevel})
    expect(skillRelations).toHaveLength(29)
  }
})
it('uses the self-assessment for comparison, retains the matching status and lets a local simulation override it',()=>{
  const text='Mastery of SQL',extraction=extractRequirements(text,dashboardMatchingCatalog)
  const match=analyzeOffer(text,extraction.requirements,'en',dashboardMatchingCatalog).matches[0]
  const matrix=buildSkillsMatrix('en')
  expect(compareSkill(match,matrix,'en',initialSimulation)).toMatchObject({current:70,relative:87.5,simulated:false,match:{status:'DECLARED'}})
  expect(compareSkill(match,matrix,'en',{enabled:true,values:{sql:40}})).toMatchObject({current:40,relative:50,simulated:true,skill:{approvedLevel:70}})
  expect(matrix.find(skill=>skill.id==='sql')?.approvedLevel).toBe(70)
})
it('adds exactly 54 independently cited declarations and leaves documentary evidence separate',()=>{
  const declarations=records.records.filter(record=>record.claim_type==='self_assessment')
  expect(declarations).toHaveLength(54)
  for(const [id,value] of Object.entries(approved))for(const language of ['fr','en']){
    const record=declarations.find(item=>item.id===`assessment:${id}:${language}`)!
    expect(record.content).toMatch(new RegExp(`${value}\\s?%`))
    expect(record.evidence_ids).toEqual([]);expect(record.related_source_ids).toEqual([])
    expect(record.source_id).toBe('portfolio:assessments')
    expect(record.source_url).toBe(sources.sources.find(source=>source.id===record.source_id)?.url)
  }
  expect(declarations.some(item=>item.concept_id==='assessment:python')).toBe(false)
})
it('visibly labels the approved relative level and uncalibrated dimensions in both languages',async()=>{
  localStorage.setItem('portfolio-language','en')
  const user=userEvent.setup();render(<App/>)
  await user.type(screen.getByRole('textbox',{name:'Job description'}),'Mastery of SQL')
  await user.click(screen.getByRole('button',{name:'Run analysis'}))
  const row=screen.getByRole('heading',{name:'SQL'}).closest('article')!
  expect(within(row).getByText('87.5 % · Approved self-assessment 70/100')).toBeTruthy()
  await user.click(within(row).getByText('Sources and explanations'))
  expect(within(row).getByText('Conceptual proficiency')).toBeTruthy()
  expect(within(row).getAllByText('Not provided')).toHaveLength(3)
  await user.click(screen.getByRole('button',{name:'FR'}))
  expect(within(row).getByText('87,5 % · Autoévaluation approuvée 70/100')).toBeTruthy()
  await user.click(screen.getByRole('checkbox',{name:'Activer la simulation locale'}))
  await user.type(within(row).getByRole('spinbutton',{name:'Niveau simulé SQL'}),'40')
  expect(within(row).getByText('50 % · Simulé 40/100')).toBeTruthy()
  await user.click(screen.getByRole('button',{name:'Effacer les valeurs simulées'}))
  expect(within(row).getByText('87,5 % · Autoévaluation approuvée 70/100')).toBeTruthy()
  expect(Object.keys(localStorage)).toEqual(['portfolio-language'])
})
