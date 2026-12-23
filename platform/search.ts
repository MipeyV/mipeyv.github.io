import type { Language } from '../src/profile'
import type { ConversationContext } from '../knowledge/assistant'
import { analyzeQuery } from '../knowledge/queryV2'
import { localAnswer } from './retrieval'

// Keep the P4.4.2 engine as the baseline. Resolve variants only in their
// semantic domain and pass the whole question back through editorial checks.
export function search(question: string, language: Language, context: ConversationContext = {}) {
  const plan = analyzeQuery(question)
  if (!plan.block && plan.intent === 'institution' && !plan.anchors.length &&
      /\b(?:cette|cet|ce|this|that)\b/u.test(plan.normal)) {
    const ids = context.conceptIds ?? []
    if (ids.length !== 1 || !ids[0].startsWith('education:')) {
      return { ...localAnswer('', language), query: question }
    }
    const scoped = localAnswer(question, language, context)
    const items = scoped.items.filter(item => item.hit.record.concept_id === ids[0])
    if (!items.length) return { ...localAnswer('', language), query: question }
    return { ...scoped, items, context, contextual: true }
  }
  const first = localAnswer(question, language, context)
  if (first.status !== 'abstained') return first
  if (plan.block || plan.reference) return first
  let q = question
  if (plan.terms.includes('ats')) {
    q = q.replace(/\b(?:cpge|pr[ée]pa(?:ration)?|preparatory|prep|classes? pr[ée]paratoires?|programme|course)\b/giu, '')
  }
  if (/\b(?:education|ats|degree|dut|skill_civil_engineering)\b/.test(plan.terms.join(' '))) {
    q = q.replace(/dipl[oô]me d['’]ing[ée]nieur/giu, 'diplôme ingénieur')
    q = q.replace(/(?<!\p{L})(?:stud(?:y|ied|ying)|[ée]tudi[ée]|pr[ée]pare|pr[ée]parer)(?:-t-il)?(?!\p{L})/giu, 'institution')
  }
  q = q.replace(/\bapprentices?\b/giu, 'apprenticeship')
    .replace(/\b(?:apprenti|apprentie|alternant|alternante)\b/giu, 'alternance')
    .replace(/\b(?:faisait|fait|exerçait)(?:-il)? chez\b/giu, 'travaille chez')
  if (plan.terms.includes('project')) {
    q = q.replace(/\b(?:trouve-t-on|retrouve-t-on|figurent|features?|mentions?|mentionnent|turns?|traite(?:nt)?|porte(?:nt)?)\b/giu, '')
    if (plan.skills.length) q = q.replace(/\blangages?(?: de programmation)?\b/giu, '')
  }
  if (/\b(?:success|succes|reussite)\b/u.test(plan.normal)) {
    q = q.replace(/\b(?:vision|conception|perception|point de vue|d[ée]finit|d[ée]finir|signifie|view|perspective|outlook|defines?|sees?|means?)\b/giu, 'definition')
  }
  if (plan.intent === 'assessment' && plan.skills.length) {
    q = q.replace(/(?<!\p{L})(?:[ée]value|[ée]valuer|estime|rates?|assesses?)(?:-t-il)?(?!\p{L})/giu, '')
  }
  if (q === question) return first
  const resolved = localAnswer(q, language, context)
  return resolved.items.length ? { ...resolved, query: question } : first
}
