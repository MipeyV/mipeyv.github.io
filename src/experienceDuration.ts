// Input is the matching engine's normalised excerpt. Bounds are expressed in months;
// the original offer excerpt is retained by the caller for review and display.
export type DurationKind = 'minimum' | 'specified' | 'range' | 'maximum' | 'ambiguous'
export type Duration = { kind: DurationKind; minimumMonths?: number; maximumMonths?: number; specifiedMonths?: number; exclusive?: boolean; start: number; end: number }

const wordNumbers: Record<string, number> = Object.fromEntries([
  ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'],
  ['zero','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze','treize','quatorze','quinze','seize','dix-sept','dix-huit','dix-neuf','vingt'],
].flatMap(words => words.map((word, value) => [word, value])))
Object.assign(wordNumbers, { une: 1, 'twenty-one': 21, 'twenty-two': 22, 'twenty-three': 23, 'vingt et un': 21, 'vingt et une': 21, thirty: 30, trente: 30 })
const number = `(?:\\d{1,3}(?:[.,]\\d+)?|${Object.keys(wordNumbers).sort((a,b)=>b.length-a.length).join('|')})`
const unit = '(?:years?|yrs?|annees?|ans?|months?|mois)'
const startBoundary = '(?<![\\p{L}\\p{N}.])'
const endBoundary = '(?![\\p{L}\\p{N}])'
const range = new RegExp(`${startBoundary}(?:(?<rangePrefix>entre|between|de|from)\\s+)?(?<low>${number})(?:\\s*(?<lowUnit>${unit}))?\\s*(?<connector>-|a|to|et|and)\\s*(?<high>${number})\\s*(?<highUnit>${unit})${endBoundary}`, 'gu')
const min = 'au minimum|au moins|minimum(?: de| of)?|at least|no less than|not less than|a partir de|more than|plus de|over'
const max = "au maximum|maximum(?: de| of)?|at most|up to|no more than|jusqu'a|less than|moins de"
const quantity = new RegExp(`${startBoundary}(?:(?<prefix>${min}|${max}|about|around|approximately|environ|approximativement)\\s+)?(?<amount>${number})\\s*(?<plus>\\+)?\\s*(?<minLink>or more|ou plus)?\\s*(?<unit>${unit})${endBoundary}(?:\\s*(?<suffix>au minimum|au moins|minimum|or more|ou plus|at least|au maximum|maximum))?`, 'gu')
const vague = new RegExp(`${startBoundary}(?:several|a few|a couple of|multiple|plusieurs|quelques)\\s+${unit}${endBoundary}`, 'gu')
const experienceCue = /\b(?:experience[s]?|pratique|utilisation|usage|hands-on|working with|worked with|working in|practising|practicing)\b/u
const generalExperience = /\b(?:professional experience|work experience|industry experience|experience professionnelle|experience en entreprise|experience de travail|experience dans le monde professionnel)\b/u
const unrelatedAfter = /^\s*(?:ago|old|after release|of support|support|of warranty|warranty|of guarantee|de garantie|garantie|de support|of contract|contract|de contrat|contrat|project duration|project length|de duree|d'existence|of age|d'age)\b/u
const unrelatedBefore = /\b(?:il y a|released|launched|founded|fonde[es]?|lance[es]?|contract(?: of| for)?|contrat(?: de)?|warranty(?: of| for)?|garantie(?: de)?|project (?:duration|length|lasts|lasting)(?: of)?|duree du projet(?: de)?|projet d.une duree de)\s*$/u
const linkAfter = /^\s*(?:of|in|with|on|de|d'|en|sur|avec)\s*/u
const linkBefore = /\b(?:experience|pratique|utilisation|usage)\s*(?:de|d'|en|with|in|of)?\s*[:=-]?\s*$/u

function months(value: string, units: string): number {
  const n = wordNumbers[value] ?? Number(value.replace(',', '.'))
  return n * (/^(?:months?|mois)$/.test(units) ? 1 : 12)
}
function contextOf(before: string, after: string, text: string, skillCount: number): 'explicit' | 'ambiguous' | null {
  if (unrelatedBefore.test(before) || unrelatedAfter.test(after)) return null
  // A duration needs a work-experience cue or a nearby skill link. A bare number
  // with a time unit in an unrelated context is insufficient.
  if (experienceCue.test(text) || (skillCount > 0 && (linkAfter.test(after) || linkBefore.test(before)))) return 'explicit'
  return skillCount > 0 ? 'ambiguous' : null
}

export function detectDurations(text: string, skillCount: number): Duration[] {
  const found: Duration[] = []
  function add(match: RegExpMatchArray, duration: Omit<Duration, 'start' | 'end'>) {
    const start = match.index!, end = start + match[0].length
    if (found.some(item => start < item.end && end > item.start)) return
    const context = contextOf(text.slice(0,start),text.slice(end),text,skillCount)
    if (!context) return
    found.push({ ...(context === 'ambiguous' ? {kind:'ambiguous' as const} : duration), start, end })
  }
  for (const match of text.matchAll(range)) {
    const { low, high, lowUnit, highUnit, connector, rangePrefix } = match.groups!
    const minimumMonths = months(low, lowUnit ?? highUnit), maximumMonths = months(high, highUnit)
    const ambiguous = minimumMonths > maximumMonths || ((connector === 'and' || connector === 'et') && !['entre','between'].includes(rangePrefix))
    add(match, ambiguous ? { kind:'ambiguous' } : { kind:'range', minimumMonths, maximumMonths })
  }
  for (const match of text.matchAll(quantity)) {
    const { prefix, amount, unit: units, plus, suffix, minLink } = match.groups!
    const value = months(amount, units)
    const upper = Boolean((prefix && new RegExp(`^(?:${max})$`).test(prefix)) || /maximum/.test(suffix ?? ''))
    const lower = Boolean(plus || minLink || (prefix && new RegExp(`^(?:${min})$`).test(prefix)) || (suffix && !/maximum/.test(suffix)))
    if ((upper && lower) || /^(?:about|around|approximately|environ|approximativement)$/.test(prefix ?? '')) add(match, {kind:'ambiguous'})
    else if (upper) add(match, {kind:'maximum',maximumMonths:value,...(/^(?:less than|moins de)$/.test(prefix ?? '') ? {exclusive:true} : {})})
    else if (lower) add(match, {kind:'minimum',minimumMonths:value,...(/^(?:more than|plus de|over)$/.test(prefix ?? '') ? {exclusive:true} : {})})
    else add(match, {kind:'specified',specifiedMonths:value})
  }
  for (const match of text.matchAll(vague)) add(match,{kind:'ambiguous'})
  return found.sort((a,b)=>a.start-b.start)
}

export function withoutDurations(text: string, durations: Duration[]): string {
  let remainder = text
  for (const duration of [...durations].reverse()) remainder = remainder.slice(0,duration.start) + ' ' + remainder.slice(duration.end)
  return remainder
}

export function isGeneralExperience(text: string, skillCount: number): boolean {
  if (generalExperience.test(text)) return !/\b(?:professional experience|work experience|industry experience|experience professionnelle|experience en entreprise|experience de travail)\s+(?:in|with|using|en|avec|de|sur)\s+\p{L}/u.test(text)
  return skillCount === 0 && !/\b(?:experience[s]?|pratique|utilisation|usage)\s+(?:in|with|of|en|avec|de|sur|d')\s*\p{L}/u.test(text)
}
