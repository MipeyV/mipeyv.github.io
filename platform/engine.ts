import { registry } from '../experiments/p35/entry'
import { localAnswer as answer } from './retrieval'
import { followupQuestions } from '../knowledge/human/assistant'
import { profile, links, type Language } from '../src/profile'
import { dashboardSkillRules } from '../src/dashboardCatalog'
import { extract, compare } from './match'
import type { Requirement } from '../src/matching'
import type { ConversationContext } from '../knowledge/assistant'

declare const process: { stdin: AsyncIterable<Uint8Array>; stdout: { write: (s: string) => void } }
type Input = {
  action: string
  language: Language
  question: string
  history: string[]
  text: string
  rows?: Requirement[]
}
function run({ action, language, question, history, text, rows }: Input) {
  if (action === 'import')
    return {
      records: [...registry.records.values()],
      sources: [...registry.sources.values()],
      profile,
      links,
      skills: dashboardSkillRules.map((rule) => rule.id),
    }
  if (action === 'match') {
    const extraction = extract(text)
    return { extraction, analysis: compare(text, rows ?? extraction.requirements, language) }
  }
  let context: ConversationContext = {}
  for (const q of history) context = answer(q, language, context).context
  const result = answer(question, language, context)
  return {
    status: result.status,
    message: result.message,
    suggestions: followupQuestions(result, language),
    items: result.items.map(({ title, text, hit }) => ({
      title,
      text,
      id: hit.record.id,
      quote: hit.excerpt,
    })),
  }
}
let input = ''
const decoder = new TextDecoder()
for await (const chunk of process.stdin) input += decoder.decode(chunk, { stream: true })
process.stdout.write(JSON.stringify(run(JSON.parse(input + decoder.decode()))))
