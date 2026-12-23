import { readFile,writeFile } from 'node:fs/promises'
import { resolve,dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import { protocolHashes,sha256 } from './protocol.mjs'
const directory=dirname(fileURLToPath(import.meta.url)),root=resolve(directory,'../..'),development={}
const hashes=await protocolHashes(root)
for(const mode of ['A','B','C']){
  const raw=await readFile(resolve(homedir(),'.cache/portfolio-p34r1/local-results',`dev-${mode}.json`),'utf8'),capture=JSON.parse(raw)
  if(capture.split!=='dev'||capture.mode!==mode||capture.status!=='complete'||capture.rows.length!==18||JSON.stringify(capture.protocol)!==JSON.stringify(hashes))throw new Error(`Missing or stale completed development capture ${mode}`)
  development[mode]={turns:capture.rows.length,sha256:sha256(raw)}
}
await writeFile(resolve(directory,'freeze.json'),JSON.stringify({frozenAt:new Date().toISOString(),development,hashes},null,2)+'\n',{flag:'wx'})
console.log('R1 evaluation frozen; protocol and completed development captures recorded.')
