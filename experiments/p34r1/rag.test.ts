import { describe,expect,it } from 'vitest'
import { makeAssistant,knowledge } from './entry'
import { preparePrompt,validateGeneration } from './rag'
const assistant=makeAssistant()
describe('P3.4.R1 local RAG guard',()=>{
  it('uses the v2 assistant and guards unknown conceptual levels before rendering a prompt',()=>{
    const answer=assistant('Quel niveau conceptuel en PySpark ?','fr')
    expect(answer.status).toBe('abstained');expect(answer.message).toMatch(/non renseignés|ne sont pas renseignés/)
    expect(()=>preparePrompt('Quel niveau conceptuel en PySpark ?',answer,knowledge)).toThrow('Insufficient approved evidence')
  })
  it('accepts an exact approved assessment and rejects altered dimensions and qualifications',()=>{
    const question='What is his declared level in SQL?',answer=assistant(question,'en'),prompt=preparePrompt(question,answer,knowledge)
    const {record_id,source_id,claim_type,passage}=prompt.context[0],claim={record_id,source_id,claim_type,text:passage}
    expect(validateGeneration(JSON.stringify({claims:[claim]}),prompt.context).ok).toBe(true)
    for(const text of [passage.replace('operational','conceptual'),passage.replace('unprovided','provided'),passage.replace('70%','100%')])expect(validateGeneration(JSON.stringify({claims:[{...claim,text}]}),prompt.context).ok).toBe(false)
    expect(validateGeneration(JSON.stringify({claims:[claim,claim]}),prompt.context)).toEqual({ok:false,reason:'duplicate-record'})
  })
  it('keeps the approved source and rejects invented identifiers',()=>{
    const question='Which public evidence supports his MLOps capability?',answer=assistant(question,'en'),prompt=preparePrompt(question,answer,knowledge)
    expect(prompt.context.length).toBeGreaterThan(1)
    const {record_id,source_id,claim_type,passage}=prompt.context[0]
    expect(validateGeneration(JSON.stringify({claims:[{text:passage,record_id,source_id:'invented',claim_type}]}),prompt.context).ok).toBe(false)
    expect(validateGeneration(JSON.stringify({claims:[{text:passage,record_id,source_id,claim_type}]}),prompt.context).ok).toBe(true)
  })
})
