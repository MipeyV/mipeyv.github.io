import { describe, expect, it } from 'vitest'
import { candidateProfile } from './candidateProfile'
import { analyzeOffer, extractRequirements, isReviewable, skillById } from './matchingV1'
import type { Requirement } from './matchingV1'
import { benchmarkScenarios } from './matchingBenchmark'
import { skillRules } from './matchingRules'
import type { Language } from './profile'

const selected = (text: string) => extractRequirements(text).requirements.filter(row => row.include)
const analysis = (text: string, language: Language = 'fr') => analyzeOffer(text, extractRequirements(text).requirements, language)

describe('deterministic requirement extraction', () => {
  it('normalises accents, synonyms and case across the two languages', () => {
    expect(selected('Obligatoire : MODÉLISATION PRÉDICTIVE, apprentissage automatique, sklearn.').map(r => [r.skillId,r.priority])).toEqual(selected('Required: predictive modeling, machine learning, scikit-learn.').map(r => [r.skillId,r.priority]))
  })
  it('deduplicates aliases and preserves exact source excerpts and headings', () => {
    const text = 'Compétences requises : Python, SQL.\npython\nSTRUCTURED QUERY LANGUAGE'
    const rows = selected(text)
    expect(rows.map(r => r.skillId)).toEqual(['python','sql'])
    expect(rows.every(r => r.priority === 'required' && r.sources.every(source => text.includes(source)))).toBe(true)
    expect(rows[1].sources).toContain('STRUCTURED QUERY LANGUAGE')
  })
  it('uses whole terms and longest overlapping aliases', () => {
    const rows = selected('Required: JavaScript, GitHub, Azure DevOps, MLOps, C++, C#, React.js, Pythonic, NoSQL, Node.js.')
    expect(rows.map(row => row.skillId)).toEqual(['javascript','azure-devops','mlops','cpp','csharp','react','nodejs'])
  })
  it('does not confirm negated, alternative, conditional, qualified or contextual mentions', () => {
    const text = 'Python non requis.\nNo SQL required.\nJava or C++.\nDocker and/or Kubernetes.\n3 years of Git.\nTensorFlow isn’t necessary.\nOur stack uses PyTorch.\nIf needed, Kedro.\nPython / SQL.\nReact to changes.'
    const rows = extractRequirements(text).requirements
    expect(rows.filter(row => row.include)).toEqual([])
    expect(rows.filter(row => row.skillId).every(row => row.issue === 'ambiguous')).toBe(true)
    expect(rows.some(row => row.skillId === 'java')).toBe(true)
  })
  it('separates explicit priorities, leaves unspecified qualifications unspecified and flags contradictions', () => {
    const text = 'Required: Python, SQL\nPreferred: SQL, Docker\n\nGit\nJava mandatory, React preferred'
    const rows = extractRequirements(text).requirements
    expect(rows.find(r => r.skillId === 'sql')).toMatchObject({priority:'unspecified',issue:'conflict',include:false})
    expect(rows.filter(r => r.include).map(r => [r.skillId,r.priority])).toEqual([['python','required'],['docker','preferred'],['git','unspecified'],['java','required'],['react','preferred']])
    expect(selected('Required: Python, SQL preferred.').map(r => [r.skillId,r.priority])).toEqual([['python','required'],['sql','preferred']])
    expect(selected('Required: Python.\nReact').map(r => [r.skillId,r.priority])).toEqual([['python','required'],['react','unspecified']])
    expect(selected('Required:\nPython\nSQL').map(r => r.priority)).toEqual(['required','required'])
  })
  it('does not infer requirements from a role title without explicit context', () => {
    expect(selected('Machine Learning Engineer — Java.\nRequired: Python.').map(r => r.skillId)).toEqual(['python'])
  })
  it('keeps wholly and partly uninterpreted fragments for review', () => {
    const text = 'Required: Python with Frobulator, COBOL.'
    const rows = extractRequirements(text).requirements
    expect(rows.find(row => row.skillId === 'python')?.include).toBe(true)
    expect(rows.filter(row => row.issue === 'unrecognized')).toHaveLength(2)
    expect(rows.filter(row => !row.skillId).flatMap(row => row.sources).join(' ')).toContain('COBOL')
  })
  it('excludes protected personal attributes before detection and in confirmed excerpts', () => {
    const text = 'Young applicant with Python.\nNationalité française et SQL.\nRequired: Git.'
    const extraction = extractRequirements(text)
    expect(extraction.protectedExcerpts).toBe(2)
    expect(extraction.requirements.filter(row => row.include).map(row => row.skillId)).toEqual(['git'])
    const correction: Requirement = { id:'manual',skillId:'python',priority:'required',sources:['Young applicant with Python.'],include:true }
    expect(isReviewable(text, correction)).toBe(false)
    expect(analyzeOffer(text,[correction],'en').matches).toHaveLength(0)
  })
})

describe('evidence-based comparison', () => {
  it('resolves all dictionary references to public evidence or explicit capabilities', () => {
    for (const language of ['fr','en'] as const) {
      const profile = candidateProfile(language)
      for (const rule of skillRules) {
        expect(rule.sources?.every(id => profile.evidence.some(e => e.id === id)) ?? true).toBe(true)
        for (const capability of [rule.capability,rule.transfer?.capability,rule.learning?.capability]) {
          if (capability) expect(profile.capabilities.some(c => c.id === capability)).toBe(true)
        }
      }
    }
  })
  it('distinguishes all statuses and provides actual source links, with unknown left open', () => {
    const result = analysis('Required: Python, SQL, unit testing, Docker.\nPreferred: Java.', 'en')
    expect(result.matches.map(match => [match.requirement.skillId,match.status])).toEqual([['python','DOCUMENTED'],['sql','DECLARED'],['unit-testing','TRANSFERABLE'],['docker','UNKNOWN'],['java','UNKNOWN']])
    expect(result.matches.filter(m => m.status !== 'UNKNOWN').every(m => m.evidence.length && m.evidence.every(e => e.href))).toBe(true)
    expect(result.matches.find(m => m.requirement.skillId === 'unit-testing')?.explanation?.en).toBeTruthy()
    expect(result.matches.find(m => m.requirement.skillId === 'docker')).toMatchObject({evidence:[],learning:{evidence:expect.any(Array)}})
    expect(result.groups[0]).toEqual({priority:'required',total:4,counts:{DOCUMENTED:1,DECLARED:1,TRANSFERABLE:1,UNKNOWN:1}})
    expect(result.groups[1]).toEqual({priority:'preferred',total:1,counts:{DOCUMENTED:0,DECLARED:0,TRANSFERABLE:0,UNKNOWN:1}})
    expect(result.development.map(m => m.requirement.skillId)).toEqual(['unit-testing','docker','java'])
  })
  it('allows reviewed corrections with real excerpts and deduplicates skill selections', () => {
    const text = 'Python or SQL.\nSQL preferred.'
    const rows = extractRequirements(text).requirements
    const corrected = rows.map(r => r.skillId === 'python' ? {...r,skillId:'sql',priority:'required' as const,include:true} : r)
    const invalid: Requirement = {id:'fake',skillId:'docker',priority:'required',sources:['absent'],include:true}
    const result = analyzeOffer(text,[...corrected,invalid],'en')
    expect(result.matches).toHaveLength(1)
    expect(result.matches[0].requirement.priority).toBe('unspecified')
    expect(result.conflicting).toBe(1)
    expect(result.excluded).toBeGreaterThan(0)
    expect(result.matches[0].requirement.sources).toContain('SQL preferred.')
  })
  it('only finds explicitly published aspiration themes in affirmative excerpts', () => {
    const result = analysis('Applied research.\nSoftware engineering.\nNo applied AI.\nRequired: Python.', 'en')
    expect(result.aspirations.map(a => a.id)).toEqual(['research','engineering'])
    expect(result.aspirations.every(a => a.evidence.some(e => e.id === 'career-interests' && e.href === '#top'))).toBe(true)
    expect(analysis('Required: Excel.').aspirations).toEqual([])
  })
  it('returns empty denominators for an empty or out-of-dictionary offer, without a global score', () => {
    for (const text of ['', 'Frobulator, COBOL']) {
      const result = analysis(text)
      expect(result.matches).toEqual([])
      expect(result.groups.every(group => group.total === 0)).toBe(true)
      expect(result.aspirations).toEqual([])
      expect(result).not.toHaveProperty('score')
    }
  })
  it('produces identical results for identical inputs and translations retain statuses', () => {
    const text = 'Required: Python, SQL, Docker. Preferred: A/B testing.'
    expect(analysis(text,'en')).toEqual(analysis(text,'en'))
    expect(analysis(text,'en').matches.map(m => m.status)).toEqual(analysis(text,'fr').matches.map(m => m.status))
  })
})

describe('synthetic bilingual benchmark v1', () => {
  it('reports extraction precision/recall, exact statuses, priority, duration and reproducibility', () => {
    let tp=0, fp=0, fn=0, correct=0, priorityCorrect=0, repeated=0
    const times: number[] = []
    const errors: string[] = []
    for (const scenario of benchmarkScenarios) for (const language of ['fr','en'] as const) {
      const text = scenario.text[language]
      const expected = new Map(scenario.expected.map(([id,priority,status]) => [id,{priority,status}]))
      const extraction = extractRequirements(text)
      const result = analyzeOffer(text,extraction.requirements,language)
      const actual = new Map(result.matches.map(match => [match.requirement.skillId!,match]))
      for (const [id, match] of actual) {
        const gold = expected.get(id)
        if (!gold) { fp++; errors.push(`${scenario.role}/${language}: unexpected ${id}`); continue }
        tp++
        if (match.status === gold.status) correct++; else errors.push(`${scenario.role}/${language}: ${id} status ${match.status} vs ${gold.status}`)
        if (match.requirement.priority === gold.priority) priorityCorrect++; else errors.push(`${scenario.role}/${language}: ${id} priority ${match.requirement.priority} vs ${gold.priority}`)
      }
      for (const id of expected.keys()) if (!actual.has(id)) { fn++; errors.push(`${scenario.role}/${language}: missed ${id}`) }
      for (const id of scenario.ambiguous ?? []) expect(extraction.requirements.some(r => r.skillId === id && !r.include)).toBe(true)
      for (let i=0;i<20;i++) {
        const start=performance.now()
        const again=analysis(text,language)
        times.push(performance.now()-start)
        expect(again).toEqual(result)
        repeated++
      }
    }
    times.sort((a,b)=>a-b)
    const metrics = { offers:benchmarkScenarios.length*2, tp, fp, fn, precision:tp/(tp+fp), recall:tp/(tp+fn), statusAccuracy:correct/tp, priorityAccuracy:priorityCorrect/tp, reproducible:repeated, medianMs:times[Math.floor(times.length/2)], p95Ms:times[Math.floor(times.length*.95)], errors }
    console.info('P2.3 benchmark', JSON.stringify(metrics))
    expect(errors).toEqual(['Software Engineer/fr: missed cobol','Software Engineer/en: missed cobol'])
    expect(skillById.has('cobol')).toBe(false)
    expect(metrics.precision).toBe(1)
    expect(metrics.statusAccuracy).toBe(1)
    expect(metrics.priorityAccuracy).toBe(1)
  })
})
