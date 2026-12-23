import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
export const frozenFiles=['experiments/p34r1/config.json','experiments/p34r1/corpus.ts','experiments/p34r1/entry.ts','experiments/p34r1/rag.ts','experiments/p34r1/run.mjs','experiments/p34r1/protocol.mjs','experiments/p34r1/freeze.mjs','experiments/p34r1/summarize.mjs','experiments/p34r1/review-rubric.md','experiments/p34r1/review.mjs','experiments/p34/corpus.ts','experiments/p34/scoring.ts','experiments/p33/rag.ts','knowledge/assistantV2.ts','knowledge/retrievalV2.ts','knowledge/queryV2.ts','knowledge/schema.ts','knowledge/records.json','knowledge/sources.json','src/dashboardCatalog.ts','src/matching.ts','src/skillsPotential.ts','package-lock.json']
export const sha256=value=>createHash('sha256').update(value).digest('hex')
export async function protocolHashes(root){return Object.fromEntries(await Promise.all(frozenFiles.map(async file=>[file,sha256(await readFile(resolve(root,file)))])))}
export async function checkFreeze(root){
  const frozen=JSON.parse(await readFile(resolve(root,'experiments/p34r1/freeze.json'),'utf8'))
  if(JSON.stringify(frozen.hashes)!==JSON.stringify(await protocolHashes(root)))throw new Error('R1 protocol differs from frozen development configuration')
  return frozen
}
