import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const directory=dirname(fileURLToPath(import.meta.url))
const root=resolve(directory,'..')
const check=process.argv.includes('--check')
// Bundle the small, existing TypeScript data modules in memory. This uses the
// existing Vite dependency, with no server, network calls or production output.
const compiled=await build({root,configFile:false,publicDir:false,logLevel:'error',build:{ssr:join(directory,'build.ts'),write:false,emptyOutDir:false,outDir:join(directory,'.generated')}})
if(Array.isArray(compiled)||!('output' in compiled)) throw new Error('Unexpected knowledge generator output')
const entry=compiled.output.find(chunk=>chunk.type==='chunk'&&chunk.isEntry)
if(!entry||entry.type!=='chunk') throw new Error('Missing knowledge generator entry')
const { buildKnowledge }=await import(`data:text/javascript;base64,${Buffer.from(entry.code).toString('base64')}`)
const knowledge=buildKnowledge()
for(const source of knowledge.sources.sources.filter(item=>item.kind==='public_cv')) {
  const path=new URL(source.url).pathname
  const bytes=await readFile(join(root,'public',path))
  if(createHash('sha256').update(bytes).digest('hex')!==source.sha256) throw new Error(`CV changed; review its visible content and supplementary records before generation: ${source.id}`)
}
for(const name of ['sources','records']) {
  const path=join(directory,`${name}.json`), json=JSON.stringify(knowledge[name],null,2)+'\n'
  if(check) {
    if(await readFile(path,'utf8')!==json) throw new Error(`Stale knowledge catalog: ${name}.json`)
  } else await writeFile(path,json)
}
const count=language=>knowledge.records.records.filter(record=>record.language===language).length
console.log(`${check?'Verified':'Generated'} ${knowledge.records.records.length} records (${count('fr')} FR, ${count('en')} EN), ${knowledge.sources.sources.length} sources. Public CV hashes verified.`)
