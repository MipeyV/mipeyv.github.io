import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {build} from 'vite'
import {chromium} from '../p24/node_modules/playwright/index.mjs'

// Fresh browser per scenario. All requests are intercepted, including the site.
// Never substitute real service identifiers into the test builds.
const origin='https://portfolio.invalid'
const destination='https://form.taxi/s/synthetic'
const stats='https://synthetic.goatcounter.com/count'
const out=process.argv[2]
const browser=await chromium.launch()
const pdf=makePdf('Required: Python, Docker. PRIVATEPDF')
try {
  for(const [form,analytics] of [[true,true],[true,false],[false,true],[false,false]]){
    const bundle=await build({logLevel:'error',build:{write:false},plugins:[{
      name:'fake-public-identifiers',enforce:'pre',
      load(id){
        if(id.endsWith('/src/serviceConfig.ts'))return "export const formCode='"+(form?'synthetic':'')+"';export const counterSite='"+(analytics?'synthetic':'')+"'"
      },
    }]})
    const files=new Map(bundle.output.map(item=>['/'+item.fileName,item.code??item.source]))
    for(const [lang,width,height] of [['fr',1440,970],['en',390,844]]){
      const page=await browser.newPage({locale:lang,viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'})
      page.setDefaultTimeout(5000)
      const events=[],posts=[],errors=[]
      let answer='accepted'
      page.on('pageerror',err=>errors.push(err.message))
      page.on('console',msg=>{if(/PRIVATE/.test(msg.text()))errors.push('console contains marker')})
      await page.route('**/*',async route=>{
        const req=route.request(),url=new URL(req.url())
        if(url.origin===origin){
          const path=url.pathname==='/'?'/index.html':url.pathname
          if(!files.has(path)||req.method()!=='GET'||(url.search&&path!=='/index.html')){
            errors.push('unexpected local request '+path)
            return route.abort()
          }
          return route.fulfill({body:files.get(path),contentType:path.endsWith('html')?'text/html':path.endsWith('.css')?'text/css':'text/javascript'})
        }
        const headers=await req.allHeaders()
        if(headers.cookie||/PRIVATE/.test(JSON.stringify(headers)+url.href))errors.push('unexpected metadata')
        if(url.href===destination&&form&&req.method()==='POST'){
          posts.push(req.postData())
          if(headers.accept!=='application/json'||headers.referer!==origin+'/')errors.push('incorrect form headers')
          if(answer==='offline')return route.abort()
          if(answer==='accepted')await new Promise(r=>setTimeout(r,150))
          return route.fulfill({status:answer==='quota'?429:answer==='down'?503:200,
            headers:{'Access-Control-Allow-Origin':origin},json:{success:answer==='accepted'}})
        }
        if(url.origin+url.pathname===stats&&analytics){
          const path=url.searchParams.get('p')
          if(req.method()!=='GET'||req.postData()||headers.referer||url.searchParams.get('ns')!=='true'||
            url.searchParams.toString()!==new URLSearchParams(path==='/page_view'?{p:path,ns:'true'}:{p:path,ns:'true',e:'true'}).toString())errors.push('unexpected analytics data')
          events.push(path)
          return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*'}})
        }
        errors.push('unexpected outbound '+url.origin)
        return route.abort()
      })
      const go=async()=>page.goto(origin+'/?private=PRIVATEURL',{waitUntil:'networkidle'})
      const btn=selector=>page.locator(selector).first()
      const activate=async selector=>{await btn(selector).focus();await page.keyboard.press('Enter')}
      const ask=async()=>{
        await page.fill('#assistant-question','PRIVATEQUESTION')
        await page.press('#assistant-question','Enter')
        await page.waitForSelector('.conversation-answer')
      }
      const clickLink=async selector=>btn(selector).evaluate(node=>{
        node.addEventListener('click',event=>event.preventDefault(),{once:true})
        node.click()
      })
      await go()
      assert.equal(await page.locator('#contact button').count(),Number(form))
      assert.equal(await page.locator('.audience').count(),Number(analytics))
      if(analytics)await page.locator('.audience button').last().click()
      await ask()
      await clickLink('#contact a[href*="linkedin"]')
      await page.fill('#offer-text','Required: SQL. PRIVATEOFFER')
      await page.click('.dashboard-actions .primary')
      await page.waitForSelector('#matching-results-title')
      if(form){
        await activate('#contact button')
        if(out&&analytics)await page.screenshot({path:resolve(out,'form-'+lang+'.png')})
        await page.fill('.reach textarea','PRIVATEDRAFT')
        await page.keyboard.press('Escape')
        await page.waitForSelector('dialog',{state:'detached'})
        assert(await page.locator('#contact button:focus').count())
        if(analytics) {
          await activate('#contact button')
          await page.fill('dialog input[name=email]','test@example.invalid')
          await page.fill('dialog textarea','SYNTHETIC')
          await page.click('dialog button[type=submit]')
          await page.waitForSelector('dialog form',{state:'detached'})
          assert.equal(posts.length,1)
          posts.length=0
        }
      }
      await go()
      assert.deepEqual(events,[])
      assert.deepEqual(posts,[])
      if(analytics)await page.locator('.audience button').first().click()
      await clickLink('#top a[download]')
      await clickLink('.project-link')
      await ask()
      const input=page.locator('#offer-file')
      await input.setInputFiles({name:'PRIVATE.txt',mimeType:'text/plain',buffer:Buffer.from('PRIVATETXT')})
      await page.waitForFunction(()=>document.querySelector('#offer-text').value.includes('PRIVATETXT'))
      await input.setInputFiles({name:'PRIVATE.pdf',mimeType:'application/pdf',buffer:pdf})
      await page.waitForFunction(()=>document.querySelector('#offer-text').value.includes('PRIVATEPDF'))
      await page.click('.dashboard-actions .primary')
      await page.waitForSelector('#matching-results-title')
      if(form){
        await activate('.conversation-panel > button')
        await page.waitForSelector('dialog[open]')
        const dialog=page.locator('dialog')
        assert(await dialog.evaluate(el=>el.contains(document.activeElement)&&el.scrollWidth<=el.clientWidth))
        const send=dialog.locator('[type=submit]')
        await send.click()
        for(const [name,value] of Object.entries({email:'PRIVATE@example.invalid',name:'PRIVATENAME',organization:'PRIVATEORG',message:'PRIVATEMESSAGE'})){
          await dialog.locator('[name='+name+']').fill(value)
        }
        assert.equal(posts.length,0)
        const feedback=dialog.locator('[role=status]')
        for(const [mode,pattern] of [['offline',/non confirmé|unconfirmed/i],['quota',/limite|limit/i],['down',/indisponible|unavailable/i],['error',/pas confirmé|did not confirm/i]]){
          answer=mode
          await send.click()
          await page.waitForFunction(()=>!document.querySelector('dialog fieldset').disabled)
          assert.match(await feedback.innerText(),pattern)
        }
        answer='accepted'
        await dialog.locator('form').evaluate(node=>{node.requestSubmit();node.requestSubmit()})
        await page.waitForSelector('dialog form',{state:'detached'})
        assert.match(await feedback.innerText(),/acceptée|accepted/)
        assert.equal(posts.length,5)
        for(const body of posts){
          for(const marker of ['PRIVATE@','PRIVATENAME','PRIVATEORG','PRIVATEMESSAGE'])assert(body.includes(marker))
          assert(!/PRIVATE(URL|PDF|TXT|OFFER|QUESTION|DRAFT)/.test(body))
        }
        await page.keyboard.press('Escape')
      }else await clickLink('#contact a[href*="linkedin"]')
      await page.waitForLoadState('networkidle')
      if(analytics){
        await page.locator('.audience button').last().click()
        await clickLink('#top a[download]')
      }
      await go()
      assert.deepEqual(events.sort(),analytics?['/page_view','cv_download_click/'+lang,'project_link_click',
        'assistant_open','assistant_interaction','matching_open','matching_completed','contact_click',
        ...(form?['contact_request_sent']:[])].sort():[])
      assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[['portfolio-language'],[]])
      assert.deepEqual(errors,[])
      console.log({lang,width,form,analytics,simulatedPosts:posts.length,events:events.length})
      await page.close()
    }
  }
} finally {await browser.close()}

function makePdf(text) {
  const stream='BT /F1 12 Tf 50 700 Td ('+text+') Tj ET'
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [4 0 R] /Count 1 >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents 5 0 R >>',
    '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream']
  let body='%PDF-1.4\n'
  const offsets=[]
  objects.forEach((value,i)=>{offsets.push(body.length);body+=(i+1)+' 0 obj\n'+value+'\nendobj\n'})
  const start=body.length
  body+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')
  return Buffer.from(body+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n','latin1')
}
