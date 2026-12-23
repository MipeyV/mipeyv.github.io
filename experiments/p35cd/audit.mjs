import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { preview } from './preview.mjs'
import { chromium } from '../p24/node_modules/playwright/index.mjs'

// Use an in-memory build, verify the entry is identical to dist before attribution.
const {output} = await build({logLevel:'error',build:{write:false,sourcemap:'hidden'}})
const entry=output.find(c=>c.isEntry)
assert.equal(entry.code,readFileSync('dist/'+entry.fileName,'utf8'))
const groups={}
for(const [path,module] of Object.entries(entry.modules)){
  const group=path.includes('node_modules')?'React + scheduler':path.includes('/knowledge/')?
    (path.endsWith('.json')?'KB JSON':path.includes('/human/')?'testimony':'KB engine'):
    /Opportunity|matching|dashboard|skillsPotential|proficiency|offerImport|experienceDuration|personalAssessments/i.test(path)?'opportunities':
    path.includes('ProfileExplorer')?'explorer':'other'
  groups[group]=(groups[group]??0)+module.renderedLength
}
const files=['index.html',...readdirSync('dist/assets').map(s=>'assets/'+s),...readdirSync('dist/cv').map(s=>'cv/'+s)]
const assets=new Map(files.map(f=>['/'+f,readFileSync('dist/'+f)]))
const candidate=process.argv.includes('--preview')
if(candidate){
  const result=await build({plugins:[preview],logLevel:'error',build:{write:false}})
  assets.clear()
  for(const item of result.output) assets.set('/'+item.fileName,Buffer.from(item.code??item.source))
  for(const f of files.filter(f=>f.startsWith('cv/'))) assets.set('/'+f,readFileSync('dist/'+f))
}
const sizes=Object.fromEntries([...assets].map(([f,b])=>[f,[b.length,gzipSync(b).length]]))
const browser=await chromium.launch()
const report={browser:browser.version(),sizes,candidate,baselineRenderedLength:groups,checks:[]}
const times={ready:[],open:[],matching:[]}
const origin='http://127.0.0.1:4173'
const errors=[]
try {
 for(let n=0;n<20;n++){
  const lang=n%2?'en':'fr'
  const page=await browser.newPage({locale:lang,viewport:{width:1440,height:940},reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>errors.push(e.message))
  const seen=[]
  await page.route('**/*',route=>{
    const req=route.request(), url=new URL(req.url()), path=url.pathname==='/'?'/index.html':url.pathname
    if(url.origin!==origin||url.search||req.method()!=='GET'||!assets.has(path)){
      errors.push('Unexpected request')
      return route.abort()
    }
    seen.push(path)
    return route.fulfill({body:assets.get(path),contentType:({html:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',pdf:'application/pdf'})[path.split('.').pop()]})
  })
  await page.addInitScript(()=>{
    new MutationObserver((_,observer)=>{
      if(document.querySelector('.assistant-welcome')){window.ready=performance.now();observer.disconnect()}
    }).observe(document,{childList:true,subtree:true})
  })
  await page.goto(origin)
  await page.waitForFunction(()=>window.ready)
  times.ready.push(await page.evaluate(()=>window.ready))
  assert.equal(await page.locator('html').getAttribute('lang'),lang)
  assert.equal(seen.length,3)
  assert.equal(await page.locator('nav a').count(),7)
  for(const s of ['#top h1','#experience article','#skills .tags','#contact a[href*="linkedin.com"]']){
    assert(await page.locator(s).first().isVisible())
  }
  const cv=await page.locator('#top a[download]').getAttribute('href')
  assert(cv.endsWith(lang.toUpperCase()+'.pdf')&&assets.get(cv).toString('ascii',0,4)==='%PDF')
  const enter='.assistant-welcome-actions button'
  if(n<2){
    await page.keyboard.press('Tab')
    assert(await page.locator('.skip:focus-visible').count())
    let tabs=1
    while(!await page.locator(enter+':focus').count()&&tabs<60){
      await page.keyboard.press('Tab')
      tabs++
      assert(await page.evaluate(()=>parseFloat(getComputedStyle(document.activeElement).outlineWidth)>0))
    }
    assert(tabs<60)
    report[lang+'Tabs']=tabs
  }else await page.focus(enter)
  const activate=async(button,target)=>{
    await page.evaluate(([button,target])=>document.querySelector(button).addEventListener('click',()=>{
      window.start=performance.now()
      new MutationObserver((_,observer)=>{
        if(document.querySelector(target)){window.end=performance.now();observer.disconnect()}
      }).observe(document.body,{childList:true,subtree:true})
    },{once:true}),[button,target])
    await page.keyboard.press('Enter')
    return page.evaluate(target=>{
      if(!document.querySelector(target)) throw Error(target)
      return window.end-window.start
    },target)
  }
  times.open.push(await activate(enter,'.conversation-log'))
  assert(await page.locator('#assistant-question:focus').count())
  await page.fill('#assistant-question',lang==='fr'?'Pourquoi avoir choisi Télécom Paris ?':'Why did he choose Télécom Paris?')
  await page.keyboard.press('Enter')
  await page.focus('.testimony-citation')
  await page.keyboard.press('Enter')
  assert(await page.locator('.conversation-sources li:focus blockquote').isVisible())
  const offer=lang==='fr'?'Obligatoire : Python, SQL, Docker.':'Required: Python, SQL, Docker.'
  await page.fill('#offer-text',offer)
  const run='.dashboard-actions .primary'
  await page.focus(run)
  times.matching.push(await activate(run,'#matching-results-title'))
  await page.waitForSelector('#matching-results-title:focus')
  assert.equal(await page.locator('.skill-row-grid').count(),3)
  assert.equal(seen.length,3)
  if(n<2){
    assert(await page.locator('.metric-track.unassessed').count())
    assert(await page.locator('.metric-track[role=meter][aria-label]').count())
    if(candidate)assert.equal(await page.locator('.metric-track.unassessed:not([aria-hidden=true])').count(),0)
    await page.addScriptTag({path:resolve(process.argv[2],'node_modules/axe-core/axe.min.js')})
    for(const [width,text] of [[1440,100],[640,100],[390,100],[640,200],[390,200]]){
      await page.setViewportSize({width,height:900})
      await page.evaluate(text=>document.documentElement.style.fontSize=text+'%',text)
      const layout=await page.evaluate(()=>{
        const overflowing=[...document.querySelectorAll('body *')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX==='visible')
        return {width:document.documentElement.scrollWidth,overflow:[...new Set(overflowing.map(e=>e.className||e.tagName))].slice(-12)}
      })
      const violations=text===100&&width!==640?await page.evaluate(async()=>{
        const result=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})
        return result.violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,3).map(node=>[node.target,node.failureSummary])])
      }):undefined
      report.checks.push({lang,width,text,layout,violations})
    }
    await page.setInputFiles('#offer-file',{name:'offer.txt',mimeType:'text/plain',buffer:Buffer.from(offer+' TXT')})
    await page.waitForFunction(()=>document.querySelector('#offer-text').value.endsWith('TXT'))
    assert.equal(seen.length,3)
    await page.setInputFiles('#offer-file','dist'+cv)
    await page.waitForFunction(()=>document.querySelector('#offer-text').value.length>200)
    assert.equal(seen.filter(f=>f.includes('pdf')).length,2)
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),['portfolio-language'])
  }
  await page.close()
 }
 assert.deepEqual(errors,[])
 for(const values of Object.values(times))values.sort((a,b)=>a-b)
 report.ms=Object.fromEntries(Object.entries(times).map(([k,v])=>[k,{n:v.length,median:(v[9]+v[10])/2,p95:v[18]}]))
 console.log(JSON.stringify(report,null,2))
} finally {await browser.close()}
