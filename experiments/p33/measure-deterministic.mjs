import { build } from 'vite'
import { resolve,dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const directory=dirname(fileURLToPath(import.meta.url)),root=resolve(directory,'../..')
const result=await build({root,configFile:false,publicDir:false,logLevel:'error',build:{ssr:resolve(directory,'entry.ts'),write:false,emptyOutDir:false}})
const chunk=result.output.find(item=>item.type==='chunk'&&item.isEntry)
const {makeAssistant,cases}=await import(`data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}`)
global.gc?.()
const baseline=process.memoryUsage().rss,start=performance.now(),answer=makeAssistant(),indexMs=performance.now()-start
let peak=process.memoryUsage().rss
const times=[]
for(let run=0;run<50;run++){
  let context={},session=''
  for(const test of cases){
    if(test.session!==session){session=test.session;context={}}
    const begin=performance.now();context=answer(test.question,test.language,context).context;times.push(performance.now()-begin)
    peak=Math.max(peak,process.memoryUsage().rss)
  }
}
const warm=times.slice(1).sort((a,b)=>a-b)
console.log(JSON.stringify({indexMs,firstMs:times[0],coldMs:indexMs+times[0],warmMedianMs:warm[Math.floor(warm.length/2)],warmP95Ms:warm[Math.ceil(warm.length*.95)-1],rssBaselineMiB:baseline/2**20,rssPeakMiB:peak/2**20,rssDeltaMiB:(peak-baseline)/2**20,queries:times.length}))
