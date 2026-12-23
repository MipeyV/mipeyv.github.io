import { afterEach, describe, expect, it, vi } from 'vitest'
import { endpoint, limits, submitContact } from './contact'
import { createCounter } from './analytics'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function example() {
  const values = new FormData()
  values.set('email', 'test@example.invalid')
  values.set('message', ' Synthetic test ')
  return values
}

describe('private contact', () => {
  it('only allows public form codes on the fixed host', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect(endpoint('test-123')).toBe('https://form.taxi/s/test-123')
    for (const code of ['', '../path', 'evil.invalid', 'x?value=1', 'https://example.invalid']) {
      expect(await submitContact(example(), code)).toBe('unavailable')
    }
    expect(fetch).not.toHaveBeenCalled()
  })

  it('rejects empty or invalid input and every oversized field locally', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    for (const [field, value] of [['message', '  '], ['email', 'invalid'], ...Object.entries(limits).map(([k,v])=>[k,'a'.repeat(v+1)])]) {
      const fields = example()
      fields.set(field, value)
      expect(await submitContact(fields,'test')).toBe('invalid')
    }
    expect(fetch).not.toHaveBeenCalled()
  })

  it('sends only explicit fields with no credentials, query, or redirect', async () => {
    const fetch = vi.fn().mockResolvedValue({status:200,json:async()=>({success:true})})
    vi.stubGlobal('fetch',fetch)
    const fields = example()
    fields.set('question','PRIVATE')
    fields.set('organization',' ')
    expect(await submitContact(fields,'test')).toBe('accepted')
    const [url,options] = fetch.mock.calls[0]
    expect(url).toBe('https://form.taxi/s/test')
    expect(options).toMatchObject({method:'POST',credentials:'omit',referrerPolicy:'origin',redirect:'error',headers:{Accept:'application/json'}})
    expect(Object.fromEntries(options.body)).toEqual({email:'test@example.invalid',message:'Synthetic test'})
  })

  it.each([
    [200,false,'rejected'], [200,'true','rejected'], [201,true,'rejected'],
    [403,true,'rejected'], [429,false,'limit'], [503,false,'unavailable'],
  ] as const)('handles HTTP %i with success %s', async (status,success,expected)=>{
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue({status,json:async()=>({success})}))
    expect(await submitContact(example(),'test')).toBe(expected)
  })

  it('never retries or claims success after a timeout',async()=>{
    vi.useFakeTimers()
    const fetch=vi.fn((_url,options)=>new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject())))
    vi.stubGlobal('fetch',fetch)
    const result=submitContact(example(),'test')
    await vi.advanceTimersByTimeAsync(15001)
    expect(await result).toBe('uncertain')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})

describe('optional aggregated statistics',()=>{
  it('fails closed without configuration and never accepts arbitrary hosts',()=>{
    const fetch=vi.fn()
    vi.stubGlobal('fetch',fetch)
    for (const site of ['','not.a.site','site?x','site/path']) {
      const counter=createCounter(site)
      counter.choose(true)
      counter.track('contact_click')
    }
    expect(fetch).not.toHaveBeenCalled()
  })
  it('does not buffer pre-consent activities or track after withdrawal',()=>{
    const fetch=vi.fn()
    vi.stubGlobal('fetch',fetch)
    const counter=createCounter('synthetic')
    counter.track('assistant_open')
    counter.choose(false)
    counter.track('matching_completed')
    expect(fetch).not.toHaveBeenCalled()
    counter.choose(true)
    counter.track('cv_download_click','en')
    counter.choose(false)
    counter.track('contact_request_sent')
    counter.choose(true)
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls[1][0]).toBe('https://synthetic.goatcounter.com/count?p=cv_download_click%2Fen&ns=true&e=true')
    expect(fetch.mock.calls[1][1]).toMatchObject({credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
  })
  it('rejects unknown actions, dimensions and free text even at runtime',()=>{
    const fetch=vi.fn()
    vi.stubGlobal('fetch',fetch)
    const counter=createCounter('synthetic')
    counter.choose(true)
    const attempt=counter.track as (...args:string[])=>void
    attempt('raw_question')
    attempt('assistant_open','free text')
    attempt('cv_download_click','fr?x=private')
    attempt('cv_download_click','en','extra')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
