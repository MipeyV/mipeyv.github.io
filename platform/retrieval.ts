import { answer } from '../experiments/p35/entry'
import type { Language } from '../src/profile'
import type { ConversationContext } from '../knowledge/assistant'

// P3.2.1 filters “mentionne” but interprets “mentionnent” as a required
// search term. Retry only an abstention and keep the editorial gates intact.
export function localAnswer(question: string, language: Language, context: ConversationContext = {}) {
  const initial = answer(question, language, context)
  if (language !== 'fr' || initial.status !== 'abstained') return initial
  const corrected = question.replace(/(?<![\p{L}\p{N}])mentionnent(?![\p{L}\p{N}])/giu, 'mentionne')
  return corrected === question ? initial : answer(corrected, language, context)
}
