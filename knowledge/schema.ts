export const KNOWLEDGE_VERSION = '1.1.0'
export const SOURCE_REVISION = '487097f01159ff5344b888c5db893ca05f1aa0f3'
export const categories = [
  'professional_profile', 'experience', 'education', 'technical_skills', 'transferable_skills', 'public_projects', 'professional_aspirations', 'interests',
  'personal_background', 'accessibility', 'disability', 'research', 'professional_faq',
] as const
export type Category = typeof categories[number]
export type Language = 'fr' | 'en'
export const sourceKinds = ['portfolio', 'public_cv', 'approved_link'] as const
export const claimTypes = ['statement', 'declared_skill', 'documented_capability', 'transferable_capability', 'reference', 'cv_statement', 'self_assessment'] as const
export type PublicationStatus = 'approved_public'
export type Source = {
  id: string
  url: string
  kind: typeof sourceKinds[number]
  language: Language | 'both'
  provenance: string
  evidence_ids: string[]
  publication_status: PublicationStatus
  version: string
  sha256?: string
}
export type RecordEntry = {
  id: string
  concept_id: string
  language: Language
  category: Category
  title: string
  content: string
  claim_type: typeof claimTypes[number]
  source_id: string
  source_url: string
  source_locator: string
  evidence_ids: string[]
  related_source_ids: string[]
  publication_status: PublicationStatus
  version: string
}
export type SourceCatalog = { version: string; source_revision: string; sources: Source[] }
export type RecordCatalog = { version: string; source_revision: string; records: RecordEntry[] }
export type KnowledgeBase = { sources: SourceCatalog; records: RecordCatalog }

const idPattern = /^[a-z0-9]+(?:[-:][a-z0-9]+)*$/
const versionPattern = /^\d+\.\d+\.\d+$/
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const nonempty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const stringIds = (value: unknown): value is string[] => Array.isArray(value) && value.every(id => typeof id === 'string' && idPattern.test(id)) && new Set(value).size === value.length
const isHttps = (value: unknown) => {
  if (!nonempty(value)) return false
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password }
  catch { return false }
}
function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}
function catalog(value: unknown, collection: 'records' | 'sources') {
  assert(isObject(value), `Invalid ${collection} catalog`)
  assert(nonempty(value.version) && versionPattern.test(value.version), `Invalid ${collection} version`)
  assert(nonempty(value.source_revision) && /^[a-f0-9]{40}$/.test(value.source_revision), `Invalid ${collection} source revision`)
  assert(Array.isArray(value[collection]) && value[collection].length > 0, `Empty ${collection} catalog`)
  return value
}

// Validate public JSON at the boundary, including cross-record references.
// Publication status means the cited source is already approved and public;
// editorial review remains necessary when adding new material.
export function validateKnowledge(sourcesInput: unknown, recordsInput: unknown): void {
  const sources = catalog(sourcesInput, 'sources')
  const records = catalog(recordsInput, 'records')
  assert(sources.version === records.version && sources.source_revision === records.source_revision, 'Catalog version/revision mismatch')
  const bySource = new Map<string, Record<string, unknown>>()
  const evidence = new Set<string>()
  for (const source of sources.sources as unknown[]) {
    assert(isObject(source) && nonempty(source.id) && idPattern.test(source.id), 'Invalid source ID')
    const id = source.id
    assert(!bySource.has(id), `Duplicate source ${id}`)
    assert(isHttps(source.url), `Invalid source URL ${id}`)
    assert(sourceKinds.includes(source.kind as Source['kind']), `Invalid source kind ${id}`)
    assert(['fr','en','both'].includes(source.language as string), `Invalid source language ${id}`)
    assert(nonempty(source.provenance), `Missing provenance ${id}`)
    assert(source.publication_status === 'approved_public' && source.version === sources.version, `Invalid publication status/version ${id}`)
    assert(stringIds(source.evidence_ids), `Invalid evidence IDs ${id}`)
    if (source.kind === 'public_cv') assert(nonempty(source.sha256) && /^[a-f0-9]{64}$/.test(source.sha256), `Missing CV hash ${id}`)
    for (const evidenceId of source.evidence_ids) {
      assert(!evidence.has(evidenceId), `Duplicate evidence source ${evidenceId}`)
      evidence.add(evidenceId)
    }
    bySource.set(id, source)
  }
  const ids = new Set<string>()
  const concepts = new Map<string, { category: unknown; claim: unknown; evidence: string; languages: Set<unknown> }>()
  for (const record of records.records as unknown[]) {
    assert(isObject(record) && nonempty(record.id) && nonempty(record.concept_id) && idPattern.test(record.concept_id), 'Invalid record/concept ID')
    const id = record.id
    assert(['fr','en'].includes(record.language as string) && id === `${record.concept_id}:${record.language}`, `Invalid language or unstable record ID ${id}`)
    assert(!ids.has(id), `Duplicate record ${id}`)
    ids.add(id)
    assert(categories.includes(record.category as Category), `Invalid category ${id}`)
    assert(claimTypes.includes(record.claim_type as RecordEntry['claim_type']), `Invalid claim type ${id}`)
    assert(nonempty(record.title) && nonempty(record.content) && nonempty(record.source_locator), `Empty content or locator ${id}`)
    assert(record.publication_status === 'approved_public' && record.version === records.version, `Invalid publication status/version ${id}`)
    assert(nonempty(record.source_id) && bySource.has(record.source_id), `Missing source reference ${id}`)
    const primary = bySource.get(record.source_id)!
    assert(record.source_url === primary.url, `Source URL mismatch ${id}`)
    assert(primary.language === 'both' || primary.language === record.language, `Wrong source language ${id}`)
    assert(stringIds(record.evidence_ids) && record.evidence_ids.every(ref => evidence.has(ref)), `Unknown/duplicate evidence ID ${id}`)
    assert(stringIds(record.related_source_ids) && record.related_source_ids.every(ref => bySource.has(ref) && ref !== record.source_id), `Unknown/duplicate related source ${id}`)
    assert(record.related_source_ids.every(ref => {const language=bySource.get(ref)!.language;return language==='both'||language===record.language}), `Wrong related source language ${id}`)
    if (record.claim_type === 'documented_capability' || record.claim_type === 'transferable_capability') assert(record.evidence_ids.length > 0, `Missing capability evidence ${id}`)
    if (record.claim_type === 'self_assessment') {
      assert(record.evidence_ids.length === 0 && record.related_source_ids.length === 0 && record.source_id === 'portfolio:assessments', `Invalid self-assessment source/evidence ${id}`)
      assert(record.category === 'technical_skills', `Invalid self-assessment category ${id}`)
    }
    if (record.claim_type === 'cv_statement') assert(primary.kind === 'public_cv', `CV statement lacks CV source ${id}`)
    const signature = [...record.evidence_ids].sort().join('|')
    const pair = concepts.get(record.concept_id) ?? { category:record.category, claim:record.claim_type, evidence:signature, languages:new Set() }
    assert(pair.category === record.category && pair.claim === record.claim_type && pair.evidence === signature, `Inconsistent bilingual concept ${record.concept_id}`)
    pair.languages.add(record.language)
    concepts.set(record.concept_id,pair)
  }
  for (const [concept,pair] of concepts) assert(pair.languages.has('fr') && pair.languages.has('en') && pair.languages.size === 2, `Missing FR/EN pair ${concept}`)
}
