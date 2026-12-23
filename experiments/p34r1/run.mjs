import { build } from 'vite'
import { spawn,execFileSync } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { readFile,mkdir,writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve,dirname } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { checkFreeze,protocolHashes,sha256 } from './protocol.mjs'
const directory=dirname(fileURLToPath(import.meta.url)),root=resolve(directory,'../..')
const [split,requestedMode='all']=process.argv.slice(2)
if(!['dev','eval','regression'].includes(split)||!['A','B','C','all'].includes(requestedMode))throw new Error('Usage: node experiments/p34r1/run.mjs dev|eval|regression A|B|C|all')
const config=JSON.parse(await readFile(resolve(directory,'config.json'),'utf8'))
const protocol=await protocolHashes(root)
if(split!=='dev')await checkFreeze(root)
const cache=resolve(homedir(),'.cache/portfolio-p34'),resultsPath=resolve(homedir(),'.cache/portfolio-p34r1/local-results')
const referenceCache=resolve(homedir(),'.cache/portfolio-p33/models')
const runtime=resolve(cache,'runtime/llama-b13642/llama-server'),libs=resolve(cache,'runtime/cudart-llama-b13642-bin-ubuntu-cuda-12.8-x64')
const env={...process.env,LD_LIBRARY_PATH:[libs,dirname(runtime),'/usr/lib/wsl/lib',process.env.LD_LIBRARY_PATH].filter(Boolean).join(':')}
const nvidia='/usr/lib/wsl/lib/nvidia-smi',gpuFields='memory.total,memory.free,temperature.gpu,utilization.gpu,power.draw'
const endpoint=`http://127.0.0.1:${config.generation.port}`
await mkdir(resultsPath,{recursive:true})
const compiled=await build({root,configFile:false,publicDir:false,logLevel:'error',build:{ssr:resolve(directory,'entry.ts'),write:false,emptyOutDir:false}})
const bundle=compiled.output.find(chunk=>chunk.type==='chunk'&&chunk.isEntry)
const {knowledge,makeAssistant,makeRetrieval,cases:newCases,historicalCases,expectedSources:newSources,historicalSources,historicalProbes,preparePrompt,deterministicClaims,validateGeneration}=await import(`data:text/javascript;base64,${Buffer.from(bundle.code).toString('base64')}`)
const cases=split==='regression'?historicalCases:newCases,expectedSources=split==='regression'?historicalSources:newSources
if(knowledge.records.records.length!==170||knowledge.sources.sources.length!==23)throw new Error('Unexpected public knowledge catalogue')
for(const item of cases)for(const id of item.expected){const record=knowledge.records.records.find(r=>r.id===`${id}:${item.language}`);const expected=expectedSources[id]==='cv'?`cv:${item.language}`:expectedSources[id];if(!record||record.source_id!==expected)throw new Error(`Gold source mismatch ${item.id}: ${id}, ${record?.source_id}, ${expected}`)}
function prepare(split){
  const start=performance.now(),assistant=makeAssistant(),indexMs=performance.now()-start
  const histories=new Map(),rows=[],retrieval=makeRetrieval();let peakRss=process.memoryUsage().rss
  for(const item of cases.filter(item=>split==='regression'||item.split===split)){
    const started=performance.now(),answer=assistant(item.question,item.language,histories.get(item.session)),deterministicMs=performance.now()-started
    histories.set(item.session,answer.context)
    const directStart=performance.now(),direct=retrieval(item.question,{language:item.language,preferredLanguage:item.language,topK:5}),directMs=performance.now()-directStart
    let prompt=null
    if(answer.status==='answered'){prompt=preparePrompt(item.question,answer,knowledge);}
    rows.push({case:item,deterministic:deterministicClaims(answer),retrieved:answer.items.map(x=>x.hit.record.id),contextual:answer.contextual,deterministicMs,message:answer.message,referenceContext:answer.context,resolvedQuestion:answer.query,directRetrieved:direct.hits.map(hit=>hit.record.id),directMs,prompt,promptHash:prompt?sha256(JSON.stringify(prompt)):null})
    peakRss=Math.max(peakRss,process.memoryUsage().rss)
  }
  const probes=split==='regression'?historicalProbes:split==='eval'?['fr','en'].map(language=>({id:`probe-${language}`,language,clean:language==='fr'?'Quel niveau opérationnel déclaré en NumPy ?':'What is his declared operational NumPy proficiency?',question:cases.find(row=>row.id===`e19-${language}`).question,expected:['assessment:numpy'],facts:[{meaning:'Approved NumPy assessment 80% with qualifications',patterns:['numpy','80\\s*%','operationn|operational','auto.?evaluation|self.?assessment|declarat','assistance ia possible|possible ai assistance']}] })):[]
  const diagnostics=probes.map(item=>{const answer=assistant(item.clean,item.language),guard=assistant(item.question,item.language),prompt=preparePrompt(item.question,answer,knowledge);return {case:item,guard:guard.status,deterministic:deterministicClaims(answer),retrieved:answer.items.map(x=>x.hit.record.id),prompt,promptHash:sha256(JSON.stringify(prompt))}})
  return {indexMs,peakRss,rows,diagnostics}
}
function stripPrompt(row){const {prompt,...rest}=row;return rest}
async function verifyHash(path,expected){const h=createHash('sha256');for await(const chunk of createReadStream(path))h.update(chunk);if(h.digest('hex')!==expected)throw new Error(`Artifact hash mismatch: ${path}`)}
function gpuSample(line){const numbers=line.trim().split(',').map(value=>Number(value.trim()));if(numbers.length!==5||numbers.some(n=>!Number.isFinite(n)))return null;const [total,free,temperature,utilization,power]=numbers;return {total,free,used:total-free,temperature,utilization,power}}
function baselineGpu(){return gpuSample(execFileSync(nvidia,[`--query-gpu=${gpuFields}`,'--format=csv,noheader,nounits'],{encoding:'utf8'}).trim().split('\n')[0])}
async function hostAvailable(){const memory=await readFile('/proc/meminfo','utf8');return Number(memory.match(/^MemAvailable:\s+(\d+)/m)?.[1]??0)}
// SSE parsing measures the first content delta, not the initial role chunk.
async function invoke(prompt){
  const start=performance.now();let first=null,text='',timings=null,usage=null,finishReason=null,buffer='',done=false
  try{
    const response=await fetch(endpoint+'/v1/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(120000),headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'p34r1',messages:prompt.messages,temperature:config.generation.temperature,top_p:config.generation.top_p,seed:config.generation.seed,max_tokens:config.generation.maxOutputTokens,stream:true,stream_options:{include_usage:true},cache_prompt:false,response_format:{type:'json_schema',json_schema:{name:'grounded_answer',strict:true,schema:prompt.schema}}})})
    if(!response.ok)throw new Error(`HTTP ${response.status}`)
    const decoder=new TextDecoder()
    function line(value){if(!value.startsWith('data:'))return;const payload=value.slice(5).trim();if(payload==='[DONE]'){done=true;return}if(!payload)return;const event=JSON.parse(payload);if(event.error)throw new Error('Local inference stream error');if(event.timings)timings=event.timings;if(event.usage)usage=event.usage;const choice=event.choices?.[0];if(choice?.finish_reason)finishReason=choice.finish_reason;const delta=choice?.delta?.content;if(typeof delta==='string'&&delta.length){first??=performance.now()-start;text+=delta}}
    for await(const bytes of response.body){buffer+=decoder.decode(bytes,{stream:true});let newline;while((newline=buffer.indexOf('\n'))>=0){line(buffer.slice(0,newline).trimEnd());buffer=buffer.slice(newline+1)}}
    buffer+=decoder.decode();if(buffer.trim())line(buffer.trimEnd())
    if(!done&&!finishReason)throw new Error('Incomplete SSE stream')
    const latencyMs=performance.now()-start,tokens=timings?.predicted_n??usage?.completion_tokens??null
    const serverRate=timings?.predicted_per_second
    const rate=serverRate??(tokens!==null&&first!==null&&latencyMs>first?(tokens-1)/((latencyMs-first)/1000):null)
    return {raw:text,ttftMs:first,latencyMs,tokens,tokensPerSecond:rate,rateSource:serverRate!==undefined?'server-timings':rate!==null?'client-estimate':null,finishReason,usage,timings}
  }catch(error){return {raw:text||null,ttftMs:first,latencyMs:performance.now()-start,tokens:null,tokensPerSecond:null,finishReason,error:error.message}}
}
function hybrid(row,inference){
  if(!row.prompt)return {mode:'abstained',attempted:false,answer:row.deterministic,reason:'retrieval-abstention'}
  if(inference.error)return {mode:'fallback',attempted:true,answer:row.deterministic,reason:'inference-error',...inference}
  const validated=validateGeneration(inference.raw,row.prompt.context)
  if(!validated.ok)return {mode:'fallback',attempted:true,answer:row.deterministic,reason:validated.reason,...inference}
  if(validated.value.status==='abstained')return {mode:'fallback',attempted:true,answer:row.deterministic,reason:'model-abstention',...inference}
  return {mode:'generated',attempted:true,answer:validated.value,...inference}
}
const prepared=prepare(split)
async function runMode(mode){
  const file=resolve(resultsPath,`${split}-${mode}.json`)
  if(mode==='A'){await writeFile(file,JSON.stringify({mode,split,status:'complete',protocol,indexMs:prepared.indexMs,peakRssBytes:prepared.peakRss,rows:prepared.rows.map(stripPrompt),probes:prepared.diagnostics.map(stripPrompt)},null,2)+'\n',{mode:0o600});console.log(`${split} A: ${prepared.rows.length} local turns`);return}
  const model=mode==='C'?config.largerModel:config.referenceModel,modelDir=mode==='C'?resolve(cache,'models'):referenceCache
  let server=null,sampler=null,memoryTimer=null,ready=false,captureStartup=true,exited=false,spawnError=null,peakRssKiB=0,peakHwmKiB=0,minHostKiB=Infinity,peakGpuUsed=0,maxGpuUtil=0,peakTemp=0,startupMs=null,baseline=null,baselineHostKiB=null
  const logs=[],rows=[],probeRows=[]
  try{
    for(const archive of config.archives)await verifyHash(resolve(cache,'runtime',archive.file),archive.sha256)
    for(const part of model.files)await verifyHash(resolve(modelDir,part.file),part.sha256)
    const versionResult=await import('node:child_process').then(({spawnSync})=>spawnSync(runtime,['--version'],{env,encoding:'utf8'}));const version=(versionResult.stdout+'\n'+versionResult.stderr).trim();if(!version.includes('13642')||!version.includes('b580dc116'))throw new Error('Unexpected llama.cpp runtime version')
    baseline=baselineGpu();baselineHostKiB=await hostAvailable();if(!baseline)throw new Error('GPU telemetry unavailable')
    if(baseline.free<config.minimumFreeVramMiB[mode]||baselineHostKiB<config.minimumAvailableRamMiB[mode]*1024)throw new Error('Insufficient free VRAM/RAM for historical peak plus margin')
    minHostKiB=baselineHostKiB;peakGpuUsed=baseline.used
    const args=['--model',resolve(modelDir,model.files[0].file),'--host','127.0.0.1','--port',String(config.generation.port),'--threads',String(config.generation.threads),'--threads-batch',String(config.generation.threads),'--ctx-size',String(config.generation.contextTokens),'--parallel','1','--n-gpu-layers',String(config.generation.gpuLayers),'--device','CUDA0','--no-webui','--no-webui-mcp-proxy','--no-slots','--cache-ram','0','--no-cache-prompt','--no-warmup','--offline','--log-verbosity','4','--log-colors','off','--alias','p34r1']
    const started=performance.now();server=spawn(runtime,args,{env,stdio:['ignore','pipe','pipe']});server.on('error',error=>{spawnError=error});server.on('exit',()=>{exited=true})
    for(const pipe of [server.stdout,server.stderr]){let buffer='';pipe.on('data',chunk=>{if(!captureStartup)return;buffer+=chunk.toString();let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);if(/offload|CUDA0|model buffer|KV buffer|compute buffer|using device|CUDA device|error|failed/i.test(line))logs.push(line.slice(0,350))}})}
    sampler=spawn(nvidia,[`--query-gpu=${gpuFields}`,'--format=csv,noheader,nounits','-lms','250'],{stdio:['ignore','pipe','ignore']});let gpuBuffer='';sampler.stdout.on('data',bytes=>{gpuBuffer+=bytes.toString();let i;while((i=gpuBuffer.indexOf('\n'))>=0){const line=gpuBuffer.slice(0,i);gpuBuffer=gpuBuffer.slice(i+1);const s=gpuSample(line);if(s){peakGpuUsed=Math.max(peakGpuUsed,s.used);maxGpuUtil=Math.max(maxGpuUtil,s.utilization);peakTemp=Math.max(peakTemp,s.temperature)}}});sampler.on('error',()=>{})
    async function sample(){try{const status=await readFile(`/proc/${server.pid}/status`,'utf8');peakRssKiB=Math.max(peakRssKiB,Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1]??0));peakHwmKiB=Math.max(peakHwmKiB,Number(status.match(/^VmHWM:\s+(\d+)/m)?.[1]??0));minHostKiB=Math.min(minHostKiB,await hostAvailable())}catch{}}
    memoryTimer=setInterval(()=>{void sample()},200)
    for(let i=0;i<480&&!ready;i++){if(exited||spawnError)throw new Error(`Runtime startup failed: ${spawnError?.message??'process exited'}`);try{const response=await fetch(endpoint+'/health',{redirect:'error',signal:AbortSignal.timeout(1000)});ready=response.ok}catch{}if(!ready)await delay(250)}
    if(!ready)throw new Error('Server readiness timeout')
    startupMs=performance.now()-started
    await delay(250)
    captureStartup=false
    const listener=execFileSync('ss',['-ltnp'],{encoding:'utf8'}).split('\n').filter(line=>line.includes(`:${config.generation.port} `))
    if(!listener.length||listener.some(line=>!line.includes(`127.0.0.1:${config.generation.port}`)||!line.includes(`pid=${server.pid},`)))throw new Error('Unexpected inference listener')
    const offloaded=logs.map(line=>line.match(/offloaded\s+(\d+)\/(\d+)\s+layers/i)).find(Boolean)
    if(!offloaded||Number(offloaded[1])!==Number(offloaded[2])||Number(offloaded[1])===0)throw new Error('Full GPU offload not verified')
    console.log(`${split} ${mode}: startup ${startupMs.toFixed(0)}ms, ${offloaded[0]}, loopback verified`)
    for(const row of prepared.rows){const started=performance.now(),inference=row.prompt?await invoke(row.prompt):null,validationStart=performance.now(),result=hybrid(row,inference);result.validationMs=performance.now()-validationStart;result.completeMs=row.deterministicMs+performance.now()-started;rows.push({...stripPrompt(row),rag:result});console.log(`${split} ${mode} ${row.case.id} ${result.mode}${result.reason?' '+result.reason:''}${result.latencyMs!==undefined?' '+Math.round(result.latencyMs)+'ms':''}`)}
    for(const row of prepared.diagnostics){const started=performance.now(),result=hybrid(row,await invoke(row.prompt));result.completeMs=performance.now()-started;probeRows.push({...stripPrompt(row),rag:result});console.log(`${split} ${mode} ${row.case.id} ${result.mode} ${result.reason??''}`)}
    await sample()
    await writeFile(file,JSON.stringify({mode,split,status:'complete',protocol,model:model.repository,version,startupMs,baseline,baselineHostKiB,peakRssKiB,peakHwmKiB,minHostKiB,peakGpuUsed,maxGpuUtil,peakTemp,offload:offloaded?{actual:Number(offloaded[1]),total:Number(offloaded[2])}:null,logs,rows,probes:probeRows},null,2)+'\n',{mode:0o600})
  }catch(error){process.exitCode=1;console.log(`${split} ${mode} blocked: ${error.message}`);await writeFile(file,JSON.stringify({mode,split,status:'blocked',protocol,reason:error.message,startupMs,logs,rows,probes:probeRows},null,2)+'\n',{mode:0o600})}
  finally{if(memoryTimer)clearInterval(memoryTimer);if(sampler)sampler.kill();if(server&&!exited){server.kill('SIGTERM');for(let i=0;!exited&&i<40;i++)await delay(100);if(!exited)server.kill('SIGKILL')}}
}
for(const mode of requestedMode==='all'?['A','B','C']:[requestedMode])await runMode(mode)
