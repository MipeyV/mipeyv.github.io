import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { cpus,totalmem,platform,release,arch } from 'node:os'
import { dirname,join,resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import models from './models.json' with {type:'json'}

const root=dirname(fileURLToPath(import.meta.url))
const repo=resolve(root,'../..')
const mode=process.argv[2]
if (!['development','evaluation','probe','explore'].includes(mode)) throw new Error('Use development [e5|minilm], evaluation, probe [e5|minilm], or explore')
const frozenCorpusHash='01467194501718ad46c09fbe25604eb0267e43ca1593c1a4b9d06fac0dddfb50'
const actualHash=createHash('sha256').update(await readFile(join(root,'corpus.ts'))).digest('hex')
if (actualHash!==frozenCorpusHash) throw new Error('Annotated corpus differs from frozen benchmark')
let selection
if (mode==='evaluation') selection=JSON.parse(await readFile(join(root,'selected.json'),'utf8'))
const keys=selection?[selection.model]:process.argv[3]?[process.argv[3]]:Object.keys(models)
for (const key of keys) if (!Object.hasOwn(models,key)) throw new Error(`Unknown model ${key}`)

// Linux PSS includes proportional shared-memory attribution. This is a process
// tree estimate, not the exact WASM tensor/session allocation.
async function browserPss() {
  if (platform()!=='linux') return null
  const processes=[]
  for (const pid of (await readdir('/proc')).filter(name=>/^\d+$/.test(name))) {
    try {
      const status=await readFile(`/proc/${pid}/status`,'utf8')
      processes.push({pid:Number(pid),parent:Number(status.match(/^PPid:\s*(\d+)/m)?.[1]),name:status.match(/^Name:\s*(.*)/m)?.[1]??''})
    } catch { /* Short-lived process. */ }
  }
  const descendants=new Set([process.pid])
  let changed=true
  while(changed){changed=false;for(const p of processes)if(descendants.has(p.parent)&&!descendants.has(p.pid)){descendants.add(p.pid);changed=true}}
  const browsers=processes.filter(p=>descendants.has(p.pid)&&/chrome|chromium|headless_shell/i.test(p.name))
  if (!browsers.length) return null
  let kb=0
  for(const p of browsers){try{const smaps=await readFile(`/proc/${p.pid}/smaps_rollup`,'utf8');kb+=Number(smaps.match(/^Pss:\s*(\d+) kB/m)?.[1]??0)}catch{return null}}
  return kb/1024
}
const config={root,configFile:false,publicDir:join(root,'public'),build:{outDir:join(root,'dist'),emptyOutDir:true,chunkSizeWarningLimit:4000}}
await build(config)
const server=await preview({...config,preview:{host:'127.0.0.1',port:0,strictPort:true,headers:{'Content-Security-Policy':"default-src 'self'; connect-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data:"}}})
const address=server.httpServer.address()
const origin=`http://127.0.0.1:${address.port}`
if (mode==='explore') {
  console.log(`Local experimental UI: ${origin} (Ctrl+C to stop; no model loaded until Run)`)
  await new Promise(resolve=>{process.once('SIGINT',resolve);process.once('SIGTERM',resolve)})
  await server.close()
  process.exit(0)
}
const out=join(root,'local-results')
await mkdir(out,{recursive:true})
try {
  for (const key of keys) {
    console.log(`Starting ${key} on Chromium WASM at ${origin}`)
    const browser=await chromium.launch({headless:true})
    try {
      const context=await browser.newContext({serviceWorkers:'block'})
      const blocked=[], requests=[], errors=[]
      await context.route('**/*',async route=>{
        const request=route.request(), url=new URL(request.url())
        if(url.origin!==origin||request.method()!=='GET'||request.postData()!==null){blocked.push({origin:url.origin,method:request.method()});await route.abort();return}
        requests.push({path:url.pathname,query:url.search});await route.continue()
      })
      const page=await context.newPage()
      page.on('pageerror',e=>{errors.push(e.message);console.error('Page error:',e.message)})
      page.on('console',message=>{if(message.type()==='error')console.error('Browser:',message.text().slice(0,400))})
      await page.goto(origin,{waitUntil:'networkidle'})
      await page.waitForFunction(()=>window.p24!==undefined,{},{timeout:120000})
      if(requests.some(r=>r.path.startsWith('/models/'))) throw new Error('Unrequested model load')
      const before=await browserPss()
      const load=await page.evaluate(key=>window.p24.load(key),key)
      const after=await browserPss()
      console.log('Load and index:',JSON.stringify(load),'PSS MiB:',before,after)
      const requestCount=requests.length
      // Actual inference takes place with the browser disconnected from all networks.
      await context.setOffline(true)
      const report=mode==='probe'?await page.evaluate(()=>window.p24.example({language:'en',excerpt:'Required: release trained models into production.'},{minCosine:.70,minMargin:.01})):mode==='development'?await page.evaluate(()=>window.p24.development()):await page.evaluate(thresholds=>window.p24.evaluation(thresholds),selection.thresholds)
      const storage=await page.evaluate(async()=>({local:localStorage.length,session:sessionStorage.length,caches:await caches.keys(),indexedDB:(await indexedDB.databases()).length}))
      if(blocked.length || errors.length || requests.length!==requestCount || storage.local || storage.session || storage.caches.length || storage.indexedDB) throw new Error(`Privacy/runtime check failed: ${JSON.stringify({blocked,errors,afterLoadRequests:requests.length-requestCount,storage})}`)
      const runtime={node:process.version,browser:browser.version(),transformers:'4.3.2',onnxRuntime:'1.31.0-dev.20260914-8d85527a0',os:`${platform()} ${release()} ${arch()}`,cpu:cpus()[0]?.model,logicalCpus:cpus().length,ramGiB:totalmem()/2**30,device:'wasm',dtype:'q8',threads:1}
      const result={corpusSha256:actualHash,referenceSha:'cf96a5f9078912af0fbd0b072b05948acee2507a',model:models[key].repository,revision:models[key].revision,runtime,load,memory:{browserPssBeforeMiB:before,browserPssAfterMiB:after,deltaMiB:before===null||after===null?null:after-before},privacy:{initialSameOriginGETs:requestCount,offlineInferenceRequests:requests.length-requestCount,blockedExternalRequests:blocked.length,storage},report}
      const file=join(out,`${mode}-${key}.json`)
      await writeFile(file,JSON.stringify(result,null,2)+'\n')
      if(report.summary) console.log(JSON.stringify({model:key,thresholds:report.thresholds,summary:Object.fromEntries(Object.entries(report.summary).map(([m,s])=>[m,s.overall])),file},null,2))
      else console.log(JSON.stringify(report,null,2))
    }finally{await browser.close()}
  }
}finally{await server.close()}
