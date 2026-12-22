import { candidateProfile } from '../../src/candidateProfile'
import { analyzeOffer, extractRequirements, isProtectedExcerpt, normalize } from '../../src/matchingV1'
import type { MatchStatus, Requirement } from '../../src/matchingV1'
import { skillRules } from '../../src/matchingRules'
import type { Evidence } from '../../src/candidateProfile'
import type { Language } from '../../src/profile'

export const EXPERIMENT_VERSION = '1.0.0'
export type Method = 'A' | 'B' | 'C'
export type Segment = { excerpt: string; language: Language }
export type Thresholds = { minCosine: number; minMargin: number }
export type Candidate = { concept: string; score: number; margin: number }
export type EvidenceLink = Pick<Evidence, 'id' | 'title' | 'href'>
export type Link = {
  concept: string; status: MatchStatus; evidence: EvidenceLink[]; explanation: string;
  reviewRequired: boolean; cosine?: number; margin?: number
}
export type Prediction = { method: Method; source: string; links: Link[]; abstention?: string; nearest?: Candidate }
export type Prototype = { concept: string; text: string }
export type EmbeddedPrototype = Prototype & { vector: number[] }
export type Encoder = { embed(text: string, type: 'query' | 'passage'): Promise<number[]> }

const explanation = {
  fr: { DOCUMENTED: 'Éléments publics pertinents pour le concept proposé.', DECLARED: 'Concept déclaré dans le profil public.', TRANSFERABLE: 'Capacité publique connexe définie par une relation explicite.', UNKNOWN: 'Information publique insuffisante pour ce concept.' },
  en: { DOCUMENTED: 'Relevant public evidence for the proposed concept.', DECLARED: 'Concept publicly declared in the profile.', TRANSFERABLE: 'Related public capability defined by an explicit relationship.', UNKNOWN: 'Insufficient public information for this concept.' },
}
const reviewExplanation = {
  fr: 'Correspondance sémantique proposée, à confirmer sur l’extrait original. La preuve concerne le concept du profil, pas une équivalence automatiquement établie.',
  en: 'Proposed semantic correspondence, requiring confirmation against the original excerpt. Evidence supports the profile concept; equivalence is unconfirmed.',
}
function sources(evidence: Evidence[]): EvidenceLink[] { return evidence.map(({ id, title, href }) => ({ id, title, href })) }

// Catalogue is derived only from the frozen dictionary and the approved public
// capability index. Prototype text is unlabelled by gold annotations.
export function profilePrototypes(): Prototype[] {
  return skillRules.flatMap(rule => {
    const texts = new Set<string>()
    for (const language of ['fr','en'] as const) {
      const capability = candidateProfile(language).capabilities.find(c => c.id === rule.capability)
      const labels = [...new Set([rule.label[language], ...(capability ? [capability.label] : []), ...rule.aliases])]
      texts.add(labels.join(' · '))
    }
    return [...texts].map(text => ({ concept: rule.id, text }))
  })
}

// The protocol supplies pre-annotated segment boundaries (gold excerpts), not
// gold concept/status labels. This step only prepares a single source segment.
export function prepareSegment(segment: Segment): { query?: string; abstention?: string } {
  const text = segment.excerpt.trim()
  if (!text || text.length > 512 || /[\r\n;]/.test(text)) return { abstention: 'empty-or-multiple-or-overlong-segment' }
  if (isProtectedExcerpt(text)) return { abstention: 'protected-excerpt' }
  const normalized = normalize(text)
  const uncertain = /\b(?:no|not|never|without|neither|nor|pas|sans|aucun\w*|non|ni|or|ou|either|one of|et\/ou|and\/or|possibly|maybe|if|unless|si|selon|equivalent\w*|alternative\w*|similaire\w*|certifi\w*|licen[cs]ed|expert\w*|advanced|avance[es]?|strong background)\b|\d+\s*(?:\+\s*)?(?:years?|ans|annees?|months?|mois)\b|\b\w+n't\b/u
  if (uncertain.test(normalized) || normalized.replace(/\b(?:ci\/cd|a\/b)\b/g,'').includes('/') || text.includes('?')) return { abstention: 'negated-alternative-qualified-or-ambiguous' }
  const query = text.replace(/^(?:obligatoires?|requis(?:es?)?|exig[ée]s?|exigences?|indispensables?|souhaitables?|souhait[ée]s?|comp[ée]tences? souhait[ée]es?|atouts?|required|requirements?|must have|mandatory|preferred|nice to have|nice-to-have|desirable)\s*:\s*/iu,'').trim()
  return query ? { query } : { abstention: 'empty-segment' }
}

export function cosine(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) throw new Error('Invalid embedding dimensions')
  let dot=0, aa=0, bb=0
  for (let i=0;i<a.length;i++) { dot+=a[i]*b[i]; aa+=a[i]*a[i]; bb+=b[i]*b[i] }
  const value = dot / Math.sqrt(aa * bb)
  return Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : -1
}

export function nearestConcept(vector: number[], index: EmbeddedPrototype[]): Candidate | undefined {
  const best = new Map<string, number>()
  for (const item of index) {
    const score = cosine(vector, item.vector)
    best.set(item.concept, Math.max(best.get(item.concept) ?? -1, score))
  }
  const ranked = [...best].sort((a,b) => b[1]-a[1] || (a[0]<b[0] ? -1 : a[0]>b[0] ? 1 : 0))
  if (!ranked.length) return undefined
  return { concept: ranked[0][0], score: ranked[0][1], margin: ranked[0][1]-(ranked[1]?.[1] ?? -1) }
}

export function deterministic(segment: Segment): Prediction {
  const result = analyzeOffer(segment.excerpt, extractRequirements(segment.excerpt).requirements, segment.language)
  const links = result.matches.map(match => ({
    concept: match.requirement.skillId!, status: match.status, evidence: sources(match.evidence),
    explanation: match.explanation?.[segment.language] ?? explanation[segment.language][match.status], reviewRequired: false,
  }))
  return { method: 'A', source: segment.excerpt, links, ...(!links.length ? { abstention:'no-confirmed-baseline-concept' } : {}) }
}

// The embedding never creates evidence or a transferable relationship. It merely
// proposes a canonical concept. Existing qualification rules attach its public
// evidence conditionally, always with an explicit human-review marker.
export function qualify(segment: Segment, candidate: Candidate | undefined, thresholds: Thresholds, guard?: string): Prediction {
  const base: Prediction = { method:'B', source:segment.excerpt, links:[], nearest:candidate }
  if (guard) return { ...base, abstention:guard }
  if (!candidate || candidate.score < thresholds.minCosine || candidate.margin < thresholds.minMargin) return { ...base, abstention:'insufficient-similarity-or-margin' }
  const protection = prepareSegment(segment).abstention
  if (protection) return { ...base, abstention:protection }
  const requirement: Requirement = { id:'proposal', skillId:candidate.concept, priority:'unspecified', sources:[segment.excerpt], include:true }
  const match = analyzeOffer(segment.excerpt,[requirement],segment.language).matches[0]
  if (!match) return { ...base, abstention:'unqualified-concept' }
  const link: Link = {
    concept:candidate.concept, status:match.status, evidence:sources(match.evidence),
    explanation: `${match.explanation?.[segment.language] ?? explanation[segment.language][match.status]} ${reviewExplanation[segment.language]}`,
    reviewRequired:true, cosine:candidate.score, margin:candidate.margin,
  }
  return { ...base, links:[link], ...(link.status === 'UNKNOWN' ? { abstention:'insufficient-public-evidence' } : {}) }
}
export async function buildIndex(encoder: Encoder): Promise<EmbeddedPrototype[]> {
  const index: EmbeddedPrototype[] = []
  for (const prototype of profilePrototypes()) index.push({ ...prototype, vector:await encoder.embed(prototype.text,'passage') })
  return index
}
export async function retrieve(segment: Segment, encoder: Encoder, index: EmbeddedPrototype[]) {
  const prepared = prepareSegment(segment)
  if (!prepared.query) return { guard:prepared.abstention }
  return { candidate: nearestConcept(await encoder.embed(prepared.query,'query'),index) }
}
export async function semantic(segment: Segment, encoder: Encoder, index: EmbeddedPrototype[], thresholds: Thresholds): Promise<Prediction> {
  const ranked = await retrieve(segment,encoder,index)
  return qualify(segment,ranked.candidate,thresholds,ranked.guard)
}
export async function hybrid(segment: Segment, encoder: Encoder, index: EmbeddedPrototype[], thresholds: Thresholds): Promise<Prediction> {
  const guard = prepareSegment(segment).abstention
  if (guard) return {method:'C',source:segment.excerpt,links:[],abstention:guard}
  const exact = deterministic(segment)
  // UNKNOWN is also an intentional result for a recognised concept. Do not
  // reinterpret it as a different, more flattering capability.
  const result = exact.links.length ? exact : await semantic(segment,encoder,index,thresholds)
  return {...result,method:'C'}
}
