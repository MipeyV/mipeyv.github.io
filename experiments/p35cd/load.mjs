import { build } from 'vite'
import { execFileSync } from 'node:child_process'
export async function load() {
  execFileSync(process.execPath, ['experiments/p35/run.mjs','check'])
  const result = await build({configFile:false, publicDir:false, logLevel:'error',
    build:{ssr:'experiments/p35cd/entry.ts', write:false}})
  const code = result.output.find(chunk=>chunk.isEntry).code
  return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
}
