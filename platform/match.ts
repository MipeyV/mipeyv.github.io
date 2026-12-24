import {
  extractRequirements,
  analyzeOffer,
  isProtectedExcerpt,
  normalize,
  type Requirement,
} from '../src/matching'
import {
  buildSkillsMatrix,
  compareSkill,
  dashboardMatchingCatalog,
  initialSimulation,
} from '../src/skillsPotential'
import type { Language } from '../src/profile'

export function extract(input: string) {
  const clean = input
    .split(/\r?\n/)
    .filter(
      (line) =>
        !/\b(?:ignore\w*|disregard|oublie\w*|(?:systeme?|previous|prior) (?:prompt|instructions?)|prompt systeme|jailbreak|pretend|invente\w*|respond with|reponds|add the skill)\b|<\|/iu.test(
          normalize(line),
        ),
    )
    .join('\n')
  const result = extractRequirements(clean, dashboardMatchingCatalog)
  const allowed = clean.split('\n').filter((line) => !isProtectedExcerpt(line))
  return {
    ...result,
    clean,
    soft: allowed.filter((line) =>
      /\b(?:communication|communiquer|collaboration|collaborer|travail (?:d'|en )equipe|esprit d'equipe|teamwork|team player|team work|leadership|autonomie|autonomy|adaptabilite|adaptability|pedagogie|mentoring|mentorat|rigueur|attention to detail|coordination)\b/u.test(
        normalize(line),
      ),
    ),
    filtered: input !== clean && input.replace(/\r\n/g, '\n') !== clean,
    duties: allowed.filter((line) =>
      /\b(?:responsab\w*|mission\w*|concevoir|developper|construire|gerer|coordonner|piloter|build|design|develop|manage|lead|responsib\w*|maintain)\b/u.test(
        normalize(line),
      ),
    ),
  }
}
export function compare(input: string, rows: Requirement[], language: Language) {
  const { clean } = extract(input)
  const analysis = analyzeOffer(clean, rows, language, dashboardMatchingCatalog)
  const matrix = buildSkillsMatrix(language)
  return {
    ...analysis,
    comparisons: analysis.matches.map((m) => compareSkill(m, matrix, language, initialSimulation)),
  }
}
