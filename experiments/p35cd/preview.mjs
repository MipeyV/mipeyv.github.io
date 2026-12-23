import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Build-time preview only. Reconstruct the same catalogue without repeating keys.
export function compact(records){
  const keys=Object.keys(records[0])
  const rows=records.map(record=>keys.map(key=>record[key]))
  assert.deepEqual(rows.map(row=>Object.fromEntries(keys.map((k,i)=>[k,row[i]]))),records)
  return {keys,rows}
}
export const preview={
  name:'p35cd-preview', enforce:'pre',
  transform(code,id){
    if(id.endsWith('/src/OpportunityMatching.tsx')){
      const label='aria-label={`${label} — ${description}`}'
      assert(code.includes(label))
      return code.replace(label,'aria-hidden={value===null?true:undefined} aria-label={value===null?undefined:`${label} — ${description}`}')
    }
    if(id.endsWith('/src/ProfileExplorer.tsx')){
      const {records,...header}=JSON.parse(readFileSync('knowledge/records.json'))
      const {keys,rows}=compact(records)
      return code.replace("import recordsJson from '../knowledge/records.json'",
        'const fields='+JSON.stringify(keys)+';const recordsJson={...'+JSON.stringify(header)+
        ',records:'+JSON.stringify(rows)+'.map(row=>Object.fromEntries(fields.map((k,i)=>[k,row[i]])))}')
    }
  }
}
