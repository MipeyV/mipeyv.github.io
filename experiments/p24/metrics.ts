import type { GoldRequirement, Offer } from './corpus'
import type { Prediction, Segment, Thresholds } from './engine'

export type BenchmarkRow = { id: string; offer: Offer['id']; language: Offer['language']; domain: string; gold: GoldRequirement; segment: Segment }
export type Observation = { row: BenchmarkRow; prediction: Prediction; durationMs?: number }
const uncertain = new Set(['negation','alternative','seniority','protected','ambiguous'])
const indirect = new Set(['paraphrase','implicit','transfer'])

export const benchmarkRows = (offers: Offer[]): BenchmarkRow[] => offers.flatMap(offer => offer.requirements.map((gold,i) => ({
  id:`${offer.id}.${i+1}`,offer:offer.id,language:offer.language,domain:offer.domain,gold,segment:{ excerpt:gold.excerpt,language:offer.language },
})))
function rowOutcome({row,prediction}:Observation) {
  const positive = prediction.links.filter(link=>link.status !== 'UNKNOWN' && link.evidence.length>0)
  const expected = row.gold.status !== 'UNKNOWN'
  const correct = positive.filter(link=>expected && link.concept === row.gold.concept && link.evidence.some(e=>row.gold.evidenceIds.includes(e.id)))
  const tp = correct.length ? 1 : 0
  const fp = positive.length - tp
  const fn = expected && !tp ? 1 : 0
  const exactStatus = expected ? positive.length===1 && correct.some(link=>link.status===row.gold.status) : !positive.length
  return { tp,fp,fn,exactStatus,covered:positive.length>0,conceptCovered:prediction.links.length>0,exactConcept:prediction.links.some(link=>link.concept===row.gold.concept),expected,positive }
}
const ratio = (a:number,b:number) => b ? a/b : null
export function latency(values:number[]) {
  if (!values.length) return null
  const sorted=[...values].sort((a,b)=>a-b)
  const percentile=(q:number)=>sorted[Math.max(0,Math.ceil(q*sorted.length)-1)]
  return { n:sorted.length, medianMs:percentile(.5), p95Ms:percentile(.95) }
}
export function measure(observations:Observation[]) {
  const outcomes=observations.map(rowOutcome)
  const tp=outcomes.reduce((sum,o)=>sum+o.tp,0), fp=outcomes.reduce((sum,o)=>sum+o.fp,0), fn=outcomes.reduce((sum,o)=>sum+o.fn,0)
  const n=outcomes.length, covered=outcomes.filter(o=>o.covered).length, exactStatus=outcomes.filter(o=>o.exactStatus).length
  const ambiguous=observations.filter(o=>uncertain.has(o.row.gold.phenomenon))
  const eligible=observations.filter(o=>!uncertain.has(o.row.gold.phenomenon))
  return { n, expectedPositive:outcomes.filter(o=>o.expected).length,tp,fp,fn,precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),f1:ratio(2*tp,2*tp+fp+fn),
    exactStatus,statusAccuracy:ratio(exactStatus,n),covered,coverage:ratio(covered,n),abstained:n-covered,abstentionRate:ratio(n-covered,n),
    candidateCovered:outcomes.filter(o=>o.conceptCovered).length, exactConcept:eligible.filter(o=>rowOutcome(o).exactConcept).length, eligibleConcepts:eligible.length,
    ambiguous:ambiguous.length,safeAbstentions:ambiguous.filter(o=>!rowOutcome(o).covered).length,
    latency:latency(observations.flatMap(o=>o.durationMs===undefined ? []:[o.durationMs])),
  }
}
export function summarize(observations:Observation[]) {
  return { overall:measure(observations),fr:measure(observations.filter(o=>o.row.language==='fr')),en:measure(observations.filter(o=>o.row.language==='en')),indirect:measure(observations.filter(o=>indirect.has(o.row.gold.phenomenon))),
    errors:observations.flatMap(observation=>{
      const outcome=rowOutcome(observation)
      return outcome.fp || outcome.fn || !outcome.exactStatus ? [{id:observation.row.id,excerpt:observation.row.segment.excerpt,gold:observation.row.gold,prediction:observation.prediction,fp:outcome.fp,fn:outcome.fn,exactStatus:outcome.exactStatus}] : []
    }),
  }
}
// Declared before any model run. Selection uses development data only, maximising
// F1, then precision, then preferring stricter similarity and margin thresholds.
export const grids = {
  e5:{ cosine:[.65,.70,.74,.78,.82,.86,.90], margin:[0,.015,.03,.05] },
  minilm:{ cosine:[.30,.40,.50,.60,.70,.80,.90], margin:[0,.015,.03,.05] },
}
export type ModelKey=keyof typeof grids
export function selectThresholds(model:ModelKey, evaluate:(thresholds:Thresholds)=>ReturnType<typeof measure>) {
  const all=grids[model].cosine.flatMap(minCosine=>grids[model].margin.map(minMargin=>{
    const thresholds={minCosine,minMargin}
    return { thresholds, metrics:evaluate(thresholds) }
  }))
  all.sort((a,b)=>(b.metrics.f1 ?? -1)-(a.metrics.f1 ?? -1) || (b.metrics.precision ?? -1)-(a.metrics.precision ?? -1) || b.thresholds.minCosine-a.thresholds.minCosine || b.thresholds.minMargin-a.thresholds.minMargin)
  return {selected:all[0],grid:all}
}
