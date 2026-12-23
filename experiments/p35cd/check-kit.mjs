import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from '../p24/node_modules/playwright/index.mjs'

// Simulates form input with test markers only, never included in the study.
const dir=mkdtempSync(join(tmpdir(),'p35cd-synthetic-'))
const browser=await chromium.launch()
try{
  for(const [i,width] of [1440,390].entries()){
    const page=await browser.newPage({viewport:{width,height:844}})
    const external=[]
    page.on('request',req=>{if(!req.url().startsWith('file:'))external.push(req.url())})
    await page.goto(pathToFileURL(resolve('experiments/p35cd/participant.html')).href)
    if(i)await page.click('#lang')
    assert(!await page.isVisible('#review'))
    await page.click('#add')
    await page.selectOption('[name=origin]','1')
    await page.fill('[name=question]','SYNTHETIC TEST '+i)
    await page.fill('[name=response]','TEST')
    await page.click('#lang')
    await page.click('#lang')
    await page.click('#next')
    await page.selectOption('[name=score1]','4')
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.check('[name=consent]')
    const event=page.waitForEvent('download')
    await page.click('#review button')
    await (await event).saveAs(join(dir,'P0'+(i+1)+'.json'))
    assert.deepEqual(external,[])
    await page.close()
  }
}finally{await browser.close()}
const run=(cmd,split)=>execFileSync(process.execPath,['experiments/p35cd/local.mjs',cmd,dir,...(split?[split]:[])],{stdio:'pipe'})
const read=name=>JSON.parse(readFileSync(join(dir,name+'.json')))
run('prepare')
const data=read('collection')
assert.deepEqual(data.cases.map(t=>t.original),['fr','en'])
assert.deepEqual(read('ux').scores.navigation.counts,[0,0,0,2,0])
data.cases.forEach((t,i)=>Object.assign(t,{kind:'abstain',annotationBy:'AI',split:i?'eval':'dev'}))
const save=()=>writeFileSync(join(dir,'collection.json'),JSON.stringify(data))
save()
run('freeze')
for(const split of ['dev','eval']){
  run('run',split)
  run('score',split)
  assert.equal(read(split+'-scores').A.independent,0)
  assert.equal(read(split+'-metrics').B.turns,1)
}
data.cases[0].question='changed'
save()
assert.throws(()=>run('run','eval'),/Frozen data changed/)
console.log('Synthetic kit check passed. No human evaluation.')
