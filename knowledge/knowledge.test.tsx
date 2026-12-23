import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { candidateProfile } from '../src/candidateProfile'
import { links, profile } from '../src/profile'
import { buildKnowledge } from './build'
import { cvHashes } from './cvSupplement'
import { validateKnowledge, KNOWLEDGE_VERSION, SOURCE_REVISION } from './schema'
import recordsJson from './records.json'
import sourcesJson from './sources.json'

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value))
const expectedCategories = ['education','experience','interests','professional_aspirations','professional_profile','public_projects','technical_skills','transferable_skills']
const records = recordsJson.records
const sources = sourcesJson.sources
afterEach(() => { cleanup(); localStorage.clear() })

describe('P3.1 approved public knowledge', () => {
  it('regenerates both JSON catalogs byte-for-byte, with a pinned source revision', () => {
    const generated = buildKnowledge()
    expect(generated.records).toEqual(recordsJson)
    expect(generated.sources).toEqual(sourcesJson)
    expect(buildKnowledge()).toEqual(generated)
    expect(JSON.stringify(generated.records,null,2)+'\n').toBe(readFileSync('knowledge/records.json','utf8'))
    expect(JSON.stringify(generated.sources,null,2)+'\n').toBe(readFileSync('knowledge/sources.json','utf8'))
    expect(recordsJson.version).toBe(KNOWLEDGE_VERSION)
    expect(sourcesJson.source_revision).toBe(SOURCE_REVISION)
  })
  it('validates all schema fields and paired languages with unique stable identifiers',()=>{
    expect(()=>validateKnowledge(sourcesJson, recordsJson)).not.toThrow()
    expect(records).toHaveLength(116)
    expect(sources).toHaveLength(22)
    expect(new Set(records.map(r=>r.id)).size).toBe(116)
    expect(new Set(records.map(r=>r.concept_id)).size).toBe(58)
    for (const language of ['fr','en'] as const) {
      const entries=records.filter(r=>r.language===language)
      expect(entries).toHaveLength(58)
      expect([...new Set(entries.map(r=>r.category))].sort()).toEqual(expectedCategories)
      expect(entries.every(r=>r.id===`${r.concept_id}:${language}`&&r.publication_status==='approved_public')).toBe(true)
    }
  })
  it('ties the evidence registry exactly to the existing public profile and covers every experience, education and linked project',()=>{
    const registry=sources.flatMap(source=>source.evidence_ids).sort()
    for(const language of ['fr','en'] as const){
      const candidate=candidateProfile(language), copy=profile[language]
      expect(registry).toEqual(candidate.evidence.map(e=>e.id).sort())
      for(const [category,entries] of [['experience',copy.experience],['education',copy.education]] as const)for(const entry of entries){
        const r=records.find(r=>r.id===`${category}:${entry.id}:${language}`)!
        expect(r.title).toBe(entry.title)
        expect(r.content).toBe([entry.organization,entry.date,entry.description].join('\n'))
        expect(r.evidence_ids).toEqual([entry.id])
      }
      for(const project of copy.projects){
        const r=records.find(r=>r.id===`project:${project.id}:${language}`)!
        expect(r.content).toContain(project.description)
        expect(r.related_source_ids).toContain(`repo:${project.id}`)
        expect(sources.find(s=>s.id===`repo:${project.id}`)?.url).toBe(project.url)
      }
      for(const capability of candidate.capabilities.filter(c=>c.relation==='transferable')){
        const r=records.find(r=>r.id===`transferable:${capability.id}:${language}`)!
        expect(r.claim_type).toBe('transferable_capability')
        expect(r.evidence_ids).toEqual([...capability.sourceIds].sort())
      }
    }
  })
  it('uses only validated link URLs and references existing public page anchors in both languages',()=>{
    expect(sources.filter(s=>s.kind==='approved_link').map(s=>s.url).sort()).toEqual([links.github,links.linkedIn!,...profile.fr.projects.map(p=>p.url)].sort())
    for(const language of ['fr','en'] as const){
      localStorage.setItem('portfolio-language',language)
      const app=render(<App />)
      for(const source of sources.filter(s=>s.kind==='portfolio')){
        const url=new URL(source.url)
        expect(url.origin).toBe('https://mipeyv.github.io')
        expect(app.container.querySelector(url.hash)).not.toBeNull()
      }
      app.unmount()
    }
  })
  it('pins the two public CVs and labels supplementary CV skills as declarations, not new matching evidence',()=>{
    for(const language of ['fr','en'] as const){
      const path=links.cv[language]!
      const hash=createHash('sha256').update(readFileSync(`public${path}`)).digest('hex')
      expect(hash).toBe(cvHashes[language])
      const source=sources.find(s=>s.id===`cv:${language}`)!
      expect(source.sha256).toBe(hash)
      expect(source.url).toBe('https://mipeyv.github.io'+path+'#page=1')
      const java=records.find(r=>r.id===`skill:java:${language}`)!
      expect(java).toMatchObject({source_id:source.id,claim_type:'declared_skill',evidence_ids:[]})
      const prim=records.find(r=>r.id===`project:prim:${language}`)!
      expect(prim).toMatchObject({source_id:source.id,claim_type:'cv_statement',evidence_ids:[]})
    }
  })
  it('limits the initial snapshot to approved public content and excludes private contacts and reserved categories',()=>{
    expect(records.every(r=>expectedCategories.includes(r.category)&&r.publication_status==='approved_public')).toBe(true)
    expect(sources.every(s=>s.publication_status==='approved_public')).toBe(true)
    const text=JSON.stringify(records)+JSON.stringify(sources)
    expect(text).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY|gh[pousr]_[A-Za-z0-9_]{20,}|\b(?:handicap|disability|medical condition)\b/i)
    expect(text).not.toMatch(/\.bundle|file:\/\/|\/home\/|C:\\\\Users/)
  })
})

describe('P3.1 integrity validation rejects malformed or unapproved data',()=>{
  it('rejects duplicate IDs, missing translations and inconsistent bilingual concepts',()=>{
    const duplicate=clone(recordsJson);duplicate.records.push(duplicate.records[0]);expect(()=>validateKnowledge(sourcesJson,duplicate)).toThrow(/Duplicate record/)
    const missing=clone(recordsJson);missing.records.pop();expect(()=>validateKnowledge(sourcesJson,missing)).toThrow(/Missing FR\/EN pair/)
    const mismatch=clone(recordsJson);mismatch.records[0].category='research';expect(()=>validateKnowledge(sourcesJson,mismatch)).toThrow(/Inconsistent bilingual concept/)
  })
  it('rejects orphan source, evidence, locator and incorrect source URL/language references',()=>{
    const orphan=clone(recordsJson);orphan.records[0].source_id='missing';expect(()=>validateKnowledge(sourcesJson,orphan)).toThrow(/Missing source reference/)
    const evid=clone(recordsJson);evid.records[0].evidence_ids=['missing'];expect(()=>validateKnowledge(sourcesJson,evid)).toThrow(/Unknown\/duplicate evidence ID/)
    const related=clone(recordsJson);related.records[0].related_source_ids=['missing'];expect(()=>validateKnowledge(sourcesJson,related)).toThrow(/Unknown\/duplicate related source/)
    const url=clone(recordsJson);url.records[0].source_url='https://example.com/';expect(()=>validateKnowledge(sourcesJson,url)).toThrow(/Source URL mismatch/)
    const noLocator=clone(recordsJson);noLocator.records[0].source_locator='';expect(()=>validateKnowledge(sourcesJson,noLocator)).toThrow(/Empty content or locator/)
    const wrongLang=clone(recordsJson);const item=wrongLang.records.find(r=>r.source_id==='cv:fr')!;item.source_id='cv:en';item.source_url=sources.find(s=>s.id==='cv:en')!.url;expect(()=>validateKnowledge(sourcesJson,wrongLang)).toThrow(/Wrong source language/)
  })
  it('rejects unapproved records or sources, malformed versions and missing proof for a capability',()=>{
    const unpublished=clone(recordsJson);unpublished.records[0].publication_status='private';expect(()=>validateKnowledge(sourcesJson,unpublished)).toThrow(/publication status/)
    const notPublic=clone(sourcesJson);notPublic.sources[0].publication_status='draft';expect(()=>validateKnowledge(notPublic,recordsJson)).toThrow(/publication status/)
    const invalidVersion=clone(recordsJson);invalidVersion.version='next';expect(()=>validateKnowledge(sourcesJson,invalidVersion)).toThrow(/version/)
    const noEvidence=clone(recordsJson);noEvidence.records.find(r=>r.claim_type==='documented_capability')!.evidence_ids=[];expect(()=>validateKnowledge(sourcesJson,noEvidence)).toThrow(/Missing capability evidence/)
    const doubleSource=clone(sourcesJson);doubleSource.sources.push(doubleSource.sources[0]);expect(()=>validateKnowledge(doubleSource,recordsJson)).toThrow(/Duplicate source/)
  })
})
