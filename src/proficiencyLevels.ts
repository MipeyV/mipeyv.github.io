export const proficiencyLevels = {
  notions: 20, familiarity: 30, knowledge: 40, operational: 60, mastery: 80, advanced: 100,
} as const
export type Proficiency = keyof typeof proficiencyLevels
export type LevelMention = { level: Proficiency; start: number; end: number }

// Explicit qualifiers only. Job priority and a number of years do not establish
// a proficiency level. Longer phrases take precedence over their components.
const phrases: readonly [Proficiency, RegExp][] = [
  ['advanced', /\b(?:advanced (?:proficiency|mastery|knowledge|expertise)|expert level|advanced mastery|expertise avancee|maitrise avancee|connaissance avancee|expertise|expert\w*|advanced|avance[es]?)\b/gu],
  ['mastery', /\b(?:professional autonomy|autonomie professionnelle|maitrise|mastery|proficien(?:t|cy)|maitriser|autonome sur)\b/gu],
  ['operational', /\b(?:operational experience|production experience|professional use|hands-on experience|experience operationnelle|experience en production|utilisation operationnelle|pratique professionnelle|experience pratique)\b/gu],
  ['knowledge', /\b(?:knowledge of|knowledge in|knowledge|connaissance[s]? de|connaissance[s]? en|connaissance[s]?|academic practice|pratique academique)\b/gu],
  ['familiarity', /\b(?:familiarity with|familiarity|familiar with|familiarite avec|familiarite|familier avec|familier de|exposure to)\b/gu],
  ['notions', /\b(?:basic knowledge|basic notions|basic understanding|notions? de|notions?|debutant|beginner|fundamentals of|bases? de)\b/gu],
]
export function levelMentions(normalized: string): LevelMention[] {
  const hits = phrases.flatMap(([level, regex]) => [...normalized.matchAll(regex)].map(match => ({ level, start: match.index, end: match.index + match[0].length })))
  hits.sort((a,b) => (b.end-b.start)-(a.end-a.start) || a.start-b.start)
  const selected: LevelMention[] = []
  for(const hit of hits) if(!selected.some(item=>hit.start<item.end && hit.end>item.start)) selected.push(hit)
  return selected.sort((a,b)=>a.start-b.start)
}
export function withoutLevelQualifiers(normalized: string) {
  let remainder=normalized
  for(const hit of levelMentions(normalized).reverse()) remainder=remainder.slice(0,hit.start)+' '+remainder.slice(hit.end)
  return remainder
}
export function relativeLevel(candidate: number | null, expected: number | null): number | null {
  if(candidate===null || expected===null || !Number.isFinite(candidate) || !Number.isFinite(expected) || candidate<0 || candidate>100 || expected<=0 || expected>100) return null
  return Math.min(100,candidate/expected*100)
}
