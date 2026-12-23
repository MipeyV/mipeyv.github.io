import { readFile,writeFile } from 'node:fs/promises'
import { resolve,dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import { protocolHashes } from './protocol.mjs'
const directory=dirname(fileURLToPath(import.meta.url)),root=resolve(directory,'../..')
const development={}
for(const mode of ['A','B','C','D']){
  const capture=JSON.parse(await readFile(resolve(homedir(),'.cache/portfolio-p34/local-results',`dev-${mode}.json`),'utf8'))
  if(capture.split!=='dev'||capture.mode!==mode||!['complete','blocked'].includes(capture.status))throw new Error(`Missing development capture ${mode}`)
  development[mode]={status:capture.status,turns:capture.rows.length}
}
const manifest={frozenAt:new Date().toISOString(),development,hashes:await protocolHashes(root)}
await writeFile(resolve(directory,'freeze.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'})
console.log('Evaluation frozen; all configuration and corpus hashes recorded.')
