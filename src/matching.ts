import { candidateProfile } from './candidateProfile'
import type { Evidence } from './candidateProfile'
import { aspirationRules, DICTIONARY_VERSION, skillRules } from './matchingRules'
import type { Bilingual, SkillRule } from './matchingRules'
import type { Language } from './profile'
import { detectDurations, isGeneralExperience, withoutDurations } from './experienceDuration'
import type { DurationKind } from './experienceDuration'
import { withoutLevelQualifiers } from './proficiencyLevels'

export const MATCHING_RULES_VERSION = '1.0.1'

export type Priority = 'required' | 'preferred' | 'unspecified'
export type MatchStatus = 'DOCUMENTED' | 'DECLARED' | 'TRANSFERABLE' | 'UNKNOWN'
export type ReviewIssue = 'ambiguous' | 'unrecognized' | 'conflict' | 'manual' | 'metadata'
export type Requirement = {
  id: string
  skillId: string | null
  priority: Priority
  sources: string[]
  include: boolean
  issue?: ReviewIssue
}
export type ExperienceConstraint = {
  id: string
  source: string
  priority: Priority
  scope: 'skill' | 'general' | 'ambiguous'
  skillIds: string[]
  kind: DurationKind
  minimumMonths?: number
  maximumMonths?: number
  specifiedMonths?: number
  exclusive?: boolean
  verification: 'UNVERIFIED'
}
export type Extraction = { requirements: Requirement[]; protectedExcerpts: number; experienceConstraints: ExperienceConstraint[] }
export type Match = {
  requirement: Requirement
  status: MatchStatus
  evidence: Evidence[]
  explanation?: Bilingual
  learning?: { evidence: Evidence[]; explanation: Bilingual }
  experienceConstraints?: ExperienceConstraint[]
}
export const priorities = ['required', 'preferred', 'unspecified'] as const
export const matchStatuses = ['DOCUMENTED', 'DECLARED', 'TRANSFERABLE', 'UNKNOWN'] as const
export const skillById = new Map(skillRules.map(rule => [rule.id, rule]))

// Normalisation is used for detection only. The original excerpts are retained.
export function normalize(text: string): string {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ').trim()
}

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function aliasPattern(alias: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegex(normalize(alias))}(?![\\p{L}\\p{N}_])`, 'gu')
}
function aliases(rule: SkillRule) {
  return [...new Set([rule.label.fr, rule.label.en, ...rule.aliases].map(normalize))]
}
export function createMatchingCatalog(rules: readonly SkillRule[], dashboard = false) {
  return { byId: new Map(rules.map(rule=>[rule.id,rule])), patterns: rules.flatMap(rule=>aliases(rule).map(alias=>({id:rule.id,pattern:aliasPattern(alias)}))), dashboard }
}
export type MatchingCatalog = ReturnType<typeof createMatchingCatalog>
const baseCatalog=createMatchingCatalog(skillRules)

export function recognizedSkills(text: string, catalog: MatchingCatalog = baseCatalog): { ids: string[]; residual: string } {
  const normalized = normalize(text)
  const hits = catalog.patterns.flatMap(({ id, pattern }) => [...normalized.matchAll(pattern)].map(match => ({
    id, start: match.index, end: match.index + match[0].length,
  })))
  // Longest overlapping phrase wins (Azure DevOps vs Azure, multimodal vs deep learning).
  hits.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start)
  const kept: typeof hits = []
  for (const hit of hits) {
    if (!kept.some(other => hit.start < other.end && hit.end > other.start)) kept.push(hit)
  }
  kept.sort((a, b) => a.start - b.start)
  let residual = normalized
  for (const hit of [...kept].reverse()) residual = residual.slice(0, hit.start) + ' ' + residual.slice(hit.end)
  return { ids: [...new Set(kept.map(hit => hit.id))], residual }
}

// Any excerpt mentioning protected personal attributes is out of the comparison scope.
// This is an exclusion rule, never an attribute extraction rule.
const protectedPattern = /\b(?:age|aged|young|jeune|gender|genre|sexe|sex|homme|femme|male|female|woman|women|transgender|race|ethnic\w*|ethni\w*|religio\w*|handicap\w*|disabil\w*|disabled|medical condition|etat de sante|health condition|health status|grossesse|pregnan\w*|marital status|etat civil|situation familiale|family status|orientation sexuelle|sexual orientation|nationalite|nationality|citizenship|native speaker|langue maternelle|origine nationale)\b/u
export const isProtectedExcerpt = (text: string) => protectedPattern.test(normalize(text))

const requiredCue = /\b(?:required|requirements?|mandatory|essential|must(?: have)?|prerequisites?|minimum|obligatoires?|exige[es]?|exigences?|requis(?:es?)?|indispensables?|prerequis|necessaires?)\b/u
const preferredCue = /\b(?:preferred|desired|desirable|nice to have|nice-to-have|a plus|bonus|advantage|souhait(?:e[es]?|ables?)|apprecie[es]?|atouts?|un plus|facultati\w*|optional)\b/u
const ambiguityCue = /\b(?:not|no|never|without|neither|nor|pas|sans|aucun\w*|non|ni|or|ou|either|and\/or|et\/ou|maybe|perhaps|possibly|potentially|if|unless|alternatively|one of|at least one|au moins un|l'un de|such as|for example|par exemple|equivalent|equivalente?s?|similaire?s?|similar|peut-etre|eventuellement|si|selon|alternatives?|ideally|idealement|expert\w*|advanced|avance[es]?|beginner|debutant|fluency|fluent|certifi\w*|certificat\w*|familiarity with|exposure to|notions? de)\b|\d+\s*(?:\+\s*)?(?:years?|ans|annees?|months?|mois)\b/u
const contextCue = /\b(?:we use|our stack|our platform|we offer|nous utilisons|notre stack|notre plateforme|nous proposons|react (?:to|quickly|appropriately|rapidly|swiftly|well|effectively|promptly)|excel (?:at|in|under)|\d+\s*ml)\b/u
const roleMention = /\b(?:machine learning engineer|ml engineer|data scientist|applied scientist|software engineer|data engineer|business analyst|ingenieur(?:e)? (?:ml|machine learning|data|logiciel|ia)|developpeur(?:se)?(?: logiciel)?|analyste (?:business|data|de donnees))\b/u
const sectionHeading = /^(?:responsibilities|duties|about us|benefits|company|job description|missions|responsabilites|avantages|a propos|entreprise|description du poste|skills|competences|qualifications|profil(?: recherche)?)\s*:?$/u
const headerRequired = /^(?:required(?: skills| qualifications)?|requirements|mandatory(?: skills)?|must have|essential(?: skills)?|prerequisites|exigences(?: obligatoires)?|competences (?:requises|obligatoires)|obligatoire(?:s)?|prerequis|indispensables?)$/u
const headerPreferred = /^(?:preferred(?: skills| qualifications)?|desirable(?: skills)?|nice to have|nice-to-have|bonus|souhaitable(?:s)?|competences (?:souhaitees|appreciees|desirables|optionnelles)|preferred qualifications|desired skills|desired qualifications|appreciated skills|nice to have skills|nice-to-have skills|additional skills|bonus skills|atout(?:s)?|facultatif(?:s)?)$/u

function priorityOf(text: string): Priority {
  const normalized = normalize(text)
  const required = requiredCue.test(normalized)
  const preferred = preferredCue.test(normalized)
  return required === preferred ? 'unspecified' : required ? 'required' : 'preferred'
}
function isAmbiguous(text: string) {
  const normalized = normalize(text)
  return ambiguityCue.test(normalized) || contextCue.test(normalized) || (roleMention.test(normalized) && !requiredCue.test(normalized) && !preferredCue.test(normalized)) || /\?/.test(text)
    || /\b\w+n['’]t\b|\be\.g\.|\bi\.e\./u.test(normalized)
    || normalized.replace(/\b(?:ci\/cd|a\/b)\b/g, '').includes('/')
}
function splitExcerpts(text: string): string[] {
  return text.split(/\r?\n|;|(?<!e\.g\.)(?<!i\.e\.)(?<=[.!?])\s+(?=[\p{Lu}])/u).map(part => part.trim())
}
function unique(values: string[]) { return [...new Set(values)] }

// A partially interpreted fragment is still shown for review. The vocabulary
// below removes common scaffolding, never arbitrary unrecognised skill names.
function hasUninterpretedContent(residual: string) {
  const remainder = residual.replace(requiredCue, ' ').replace(preferredCue, ' ')
    .replace(/\b(?:experience|experiences|skills?|skillset|knowledge|competences?|connaissance[s]?|maitrise|proficiency|with|in|of|using|use|and|et|de|du|des|en|avec|la|le|les|un|une|the|a|an|is|are|est|sont|vous|possess|have|avoir|strong|solid|good|bonne?s?|solide[s]?|technical|techniques?|working)\b/gu, ' ')
  return /[\p{L}\p{N}]/u.test(remainder)
}

// Only explicit labelled metadata is set aside by the dashboard. It remains
// available for review; a protected excerpt is still excluded first.
const metadataHeading = /^(?:salaire|remuneration|compensation|salary(?: range)?|pay(?: range)?|localisation|location|lieu(?: de travail)?|entreprise|employeur|company(?: description)?|employer|type de contrat|contract type|employment type|job type|type de poste|teletravail|work location|benefits|avantages|about us|a propos de l'entreprise)\s*(?::|\s-\s|$)/u
const isMetadata = (excerpt:string) => metadataHeading.test(normalize(excerpt).replace(/^(?:[-*•]\s+|\d+[.)]\s+)/u,''))
export function extractRequirements(text: string, catalog: MatchingCatalog = baseCatalog): Extraction {
  const requirements: Requirement[] = []
  const experienceConstraints: ExperienceConstraint[] = []
  const bySkill = new Map<string, Requirement>()
  let protectedExcerpts = 0
  let inherited: Priority = 'unspecified'
  let heading = ''
  function add(skillId: string | null, priority: Priority, sources: string[], issue?: ReviewIssue) {
    // Keep uncertain mentions distinct from affirmed mentions of the same skill.
    const key = skillId ? `${skillId}:${issue ?? 'confirmed'}` : ''
    const previous = key && bySkill.get(key)
    if (previous) {
      previous.sources = unique([...previous.sources, ...sources])
      if (previous.priority === 'unspecified' && previous.issue !== 'conflict') previous.priority = priority
      else if (priority !== 'unspecified' && previous.priority !== priority) {
        previous.priority = 'unspecified'
        previous.issue = 'conflict'
        previous.include = false
      }
      return
    }
    const row: Requirement = { id: `r${requirements.length}`, skillId, priority, sources: unique(sources), include: Boolean(skillId && !issue), issue }
    requirements.push(row)
    if (key) bySkill.set(key, row)
  }
  for (const excerpt of splitExcerpts(text)) {
    if (!excerpt) { inherited = 'unspecified'; heading = ''; continue }
    if (isProtectedExcerpt(excerpt)) { protectedExcerpts++; continue }
    if (catalog.dashboard && isMetadata(excerpt)) { add(null,'unspecified',[excerpt],'metadata'); inherited='unspecified'; heading=''; continue }
    const colon = excerpt.indexOf(':')
    const prefix = normalize(colon < 0 ? excerpt : excerpt.slice(0, colon))
    const header = headerRequired.test(prefix) ? 'required' : headerPreferred.test(prefix) ? 'preferred' : null
    if (header) {
      inherited = header
      heading = colon < 0 ? excerpt : excerpt.slice(0, colon + 1)
    } else if (sectionHeading.test(prefix)) {
      inherited = 'unspecified'; heading = ''
    }
    if ((header || sectionHeading.test(prefix)) && (colon < 0 || !excerpt.slice(colon + 1).trim())) continue
    const content = (header || sectionHeading.test(prefix)) && colon >= 0 ? excerpt.slice(colon + 1).trim() : excerpt
    const normalizedContent = normalize(content)
    const durations = detectDurations(normalizedContent, recognizedSkills(content,catalog).ids.length)
    const unqualified=durations.length ? withoutDurations(normalizedContent,durations) : normalizedContent
    const ambiguous = isAmbiguous(catalog.dashboard ? withoutLevelQualifiers(unqualified) : unqualified)
    const linePriority = priorityOf(content)
    const mixedPriority = requiredCue.test(normalize(content)) && preferredCue.test(normalize(content))
    const parts = ambiguous || durations.length ? [content] : content.split(/,|\s+(?:and|et)\s+/iu).map(part => part.trim()).filter(Boolean)
    for (const part of parts) {
      const { ids: skillIds, residual } = recognizedSkills(part,catalog)
      const partPriority = priorityOf(part)
      const priority = partPriority !== 'unspecified' ? partPriority : mixedPriority ? 'unspecified' : inherited !== 'unspecified' ? inherited : linePriority
      const sources = unique([...(heading && priority === inherited ? [heading] : []), part])
      // Seniority is recorded separately from skills. Public position dates are never
      // interpreted as years of experience with a particular technology.
      if (durations.length) {
        const general = isGeneralExperience(normalizedContent, skillIds.length)
        const unclear = ambiguous || durations.length > 1 || durations.some(item => item.kind === 'ambiguous') || (!general && skillIds.length !== 1)
        const scope = unclear ? 'ambiguous' : general ? 'general' : 'skill'
        for (const duration of durations) {
          const { start, end, ...bounds } = duration
          experienceConstraints.push({ id: `d${experienceConstraints.length}`, source:part, priority, scope, skillIds:scope === 'skill' ? skillIds : [], ...bounds, verification:'UNVERIFIED' })
        }
        // A general duration is not an unrecognised technical skill. Preserve an
        // unresolved scope or a genuinely unknown remainder for explicit review.
        const stripped = withoutDurations(normalizedContent, durations)
          .replace(/\b(?:professional|industry|work|professionnelle?|pratique|utilisation|usage|experience[s]?|hands-on|working|worked|years?|ans?|annees?|months?|mois)\b/gu,' ')
          .replace(/\b[dl]'/gu,' ')
        const remaining = recognizedSkills(catalog.dashboard ? withoutLevelQualifiers(stripped) : stripped,catalog).residual
        if ((!skillIds.length && !general) || (!unclear && hasUninterpretedContent(remaining))) add(null, priority, sources, 'unrecognized')
        for (const skillId of skillIds) add(skillId, priority, sources, unclear || (mixedPriority && partPriority === 'unspecified') ? 'ambiguous' : undefined)
      } else {
        // An unknown list fragment or an unrecognised line is kept for human review.
        if (!skillIds.length || (!ambiguous && hasUninterpretedContent(catalog.dashboard ? withoutLevelQualifiers(residual) : residual))) add(null, priority, sources, 'unrecognized')
        for (const skillId of skillIds) add(skillId, priority, sources, ambiguous || (mixedPriority && partPriority === 'unspecified') ? 'ambiguous' : undefined)
      }
    }
    // Inline headings explicitly qualify this excerpt. Only standalone headings
    // may carry over to following lines.
    if (header && colon >= 0) { inherited = 'unspecified'; heading = '' }
  }
  return { requirements, protectedExcerpts, experienceConstraints }
}

export function isReviewable(text: string, row: Requirement, catalog: MatchingCatalog = baseCatalog): boolean {
  return Boolean(row.skillId && catalog.byId.has(row.skillId) && row.sources.length && row.sources.every(source => source.trim() && text.includes(source) && !isProtectedExcerpt(source)))
}

type PublicProfile = ReturnType<typeof candidateProfile>
function evidenceFor(profile: PublicProfile, ids: readonly string[]): Evidence[] {
  return ids.map(id => profile.evidence.find(evidence => evidence.id === id)).filter((evidence): evidence is Evidence => Boolean(evidence))
}
function capabilityEvidence(profile: PublicProfile, id: string): Evidence[] {
  return evidenceFor(profile, profile.capabilities.find(capability => capability.id === id)?.sourceIds ?? [])
}
function matchRequirement(requirement: Requirement, profile: PublicProfile, catalog:MatchingCatalog): Match {
  const rule = catalog.byId.get(requirement.skillId!)!
  const documented = rule.sources ? evidenceFor(profile, rule.sources) : rule.capability && profile.capabilities.some(cap => cap.id === rule.capability && cap.relation === 'documented') ? capabilityEvidence(profile, rule.capability) : []
  if (documented.length) return { requirement, status: 'DOCUMENTED', evidence: documented }
  const declared = profile.declaredSkills.some(skill => aliases(rule).includes(normalize(skill)))
  if (declared) return { requirement, status: 'DECLARED', evidence: evidenceFor(profile, ['skills']) }
  if (rule.transfer) {
    const evidence = capabilityEvidence(profile, rule.transfer.capability)
    if (evidence.length) return { requirement, status: 'TRANSFERABLE', evidence, explanation: rule.transfer.explanation, learning: { evidence, explanation: rule.transfer.explanation } }
  }
  const learningEvidence = rule.learning ? capabilityEvidence(profile, rule.learning.capability) : []
  return { requirement, status: 'UNKNOWN', evidence: [], ...(rule.learning && learningEvidence.length ? { learning: { evidence: learningEvidence, explanation: rule.learning.explanation } } : {}) }
}

function acceptedRequirements(text: string, rows: Requirement[],catalog:MatchingCatalog) {
  const accepted = new Map<string, Requirement>()
  let excluded = 0
  let uninterpreted = 0
  const conflicting = new Set<string>()
  for (const row of rows) {
    const reviewable = isReviewable(text, row,catalog)
    if (!row.include || !reviewable) {
      excluded++
      if (row.issue || !reviewable) uninterpreted++
      continue
    }
    const skillId = row.skillId!
    const previous = accepted.get(skillId)
    if (!previous) { accepted.set(skillId, { ...row, sources: [...row.sources] }); continue }
    previous.sources = unique([...previous.sources, ...row.sources])
    if (previous.priority === 'unspecified' && !conflicting.has(skillId)) previous.priority = row.priority
    else if (row.priority !== 'unspecified' && row.priority !== previous.priority) {
      conflicting.add(skillId)
      previous.priority = 'unspecified'
    }
  }
  return { accepted: [...accepted.values()], excluded, uninterpreted, conflicting: conflicting.size }
}

function aspirationMatches(text: string, profile: PublicProfile, language: Language, catalog: MatchingCatalog) {
  const evidence = evidenceFor(profile, ['career-interests'])
  if (!evidence.length) return []
  const safe = splitExcerpts(text).filter(source => source && !isProtectedExcerpt(source) && !isAmbiguous(source) && (!catalog.dashboard || !isMetadata(source)))
  return aspirationRules.flatMap(rule => {
    if (!evidence.some(source => normalize(source.description).split(' · ').includes(normalize(rule.label[language])))) return []
    const sources = unique(safe.filter(source => rule.aliases.some(alias => aliasPattern(alias).test(normalize(source)))))
    return sources.length ? [{ id: rule.id, label: rule.label, sources, evidence }] : []
  })
}

export function analyzeOffer(text: string, rows: Requirement[], language: Language,catalog:MatchingCatalog=baseCatalog) {
  const profile = candidateProfile(language)
  const { accepted, excluded, uninterpreted, conflicting } = acceptedRequirements(text, rows,catalog)
  const experienceConstraints = extractRequirements(text,catalog).experienceConstraints
  const matches = accepted.map(requirement => ({ ...matchRequirement(requirement, profile,catalog), experienceConstraints:experienceConstraints.filter(constraint => constraint.scope === 'skill' && constraint.skillIds.includes(requirement.skillId!) && requirement.sources.includes(constraint.source)) }))
  const groups = priorities.map(priority => {
    const group = matches.filter(match => match.requirement.priority === priority)
    return { priority, total: group.length, counts: Object.fromEntries(matchStatuses.map(status => [status, group.filter(match => match.status === status).length])) as Record<MatchStatus, number> }
  })
  return {
    dictionaryVersion: DICTIONARY_VERSION, rulesVersion: MATCHING_RULES_VERSION,
    matches, groups, excluded, uninterpreted, conflicting, experienceConstraints,
    protectedExcerpts: splitExcerpts(text).filter(isProtectedExcerpt).length,
    transferable: matches.filter(match => match.status === 'TRANSFERABLE'),
    development: matches.filter(match => match.status === 'UNKNOWN' || match.status === 'TRANSFERABLE'),
    aspirations: aspirationMatches(text, profile, language, catalog),
  }
}
