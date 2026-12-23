import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
export const frozenFiles=['experiments/p34/config.json','experiments/p34/corpus.ts','experiments/p34/entry.ts','experiments/p34/scoring.ts','experiments/p34/run.mjs','experiments/p34/protocol.mjs','experiments/p33/rag.ts','knowledge/assistant.ts','knowledge/retrieval.ts','knowledge/records.json','knowledge/sources.json']
export const sha256=value=>createHash('sha256').update(value).digest('hex')
export async function protocolHashes(root){return Object.fromEntries(await Promise.all(frozenFiles.map(async file=>[file,sha256(await readFile(resolve(root,file)))])))}
export async function checkFreeze(root){
  const frozen=JSON.parse(await readFile(resolve(root,'experiments/p34/freeze.json'),'utf8'))
  if(JSON.stringify(frozen.hashes)!==JSON.stringify(await protocolHashes(root)))throw new Error('Evaluation protocol differs from the frozen development configuration')
  return frozen
}
