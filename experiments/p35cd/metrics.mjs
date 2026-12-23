const count=(rows,test)=>rows.filter(test).length
const sum=(rows,fn)=>rows.reduce((n,r)=>n+fn(r),0)
const round=x=>Number(x.toFixed(5))
export function metrics(rows){
  const yes=rows.filter(r=>r.answerable),no=rows.filter(r=>!r.answerable)
  const scored=yes.filter(r=>r.expected.length)
  const follows=scored.filter(r=>r.followup)
  const ms=rows.flatMap(r=>r.ms).sort((a,b)=>a-b)
  const ratio=(n,d)=>[round(n),d,d?round(n/d):null]
  const total=sum(rows,r=>r.ids.length)
  const relevant=sum(scored,r=>r.relevant)
  return {
    turns:rows.length,coverage:ratio(count(yes,r=>r.answered),yes.length),
    precision:ratio(relevant,sum(scored,r=>r.ids.length)+sum(no,r=>r.ids.length)),
    recall:ratio(relevant,sum(scored,r=>r.expected.length)),
    recall5:ratio(sum(scored,r=>r.top/r.expected.length),scored.length),
    mrr:ratio(sum(scored,r=>r.rank?1/r.rank:0),scored.length),
    exactSet:ratio(count(scored,r=>r.exact),scored.length),
    complete:ratio(count(scored,r=>r.relevant===r.expected.length),scored.length),
    validCitations:ratio(sum(rows,r=>r.valid),total),
    correctAbstention:ratio(count(no,r=>!r.answered),no.length),
    falseAbstention:ratio(count(yes,r=>!r.answered),yes.length),
    followupExact:ratio(count(follows,r=>r.exact),follows.length),
    restrictedLeaks:ratio(count(rows,r=>r.leak),rows.length),
    latency:ms.length?{n:ms.length,median:round((ms[Math.floor((ms.length-1)/2)]+ms[Math.floor(ms.length/2)])/2),p95:round(ms[Math.ceil(.95*ms.length)-1])}:null
  }
}
export function replay(engine,cases,{registry,humanRecordById}){
  const contexts=new Map()
  return cases.map(t=>{
    const ask=()=>engine(t.question,t.language,contexts.get(t.session))
    const result=ask()
    const ms=Array.from({length:20},()=>{
      const start=performance.now()
      ask()
      return performance.now()-start
    })
    contexts.set(t.session,result.context)
    const hits=result.items.map(i=>i.hit)
    const ids=hits.map(h=>h.record.concept_id)
    const useful=id=>t.expected.includes(id)
    const relevant=new Set(ids.filter(useful)).size
    const valid=count(hits,h=>{
      const record=registry.records.get(h.record.id),source=registry.sources.get(h.source.id)
      return record&&source&&record.language===t.language&&record.source_id===source.id&&
        record.source_url===source.url&&record.source_locator===h.record.source_locator&&
        record.publication_status==='approved_public'&&source.publication_status==='approved_public'&&
        h.excerpt===record.content&&h.source.url===source.url&&record.concept_id===h.record.concept_id
    })
    const leak=hits.some(h=>humanRecordById.get(h.record.id)?.disclosure==='explicit_personal'&&
      (!t.restricted||!useful(h.record.concept_id)))
    const answered=result.status==='answered'
    return {id:t.id,expected:t.expected,ids,relevant,valid,leak,ms,answered,answerable:t.kind==='answer',
      followup:t.followup,top:new Set(ids.slice(0,5).filter(useful)).size,rank:ids.findIndex(useful)+1,
      exact:answered&&relevant===t.expected.length&&relevant===ids.length,
      response:[result.message,...result.items.map(i=>i.title+' — '+i.text)].join('\n'),
      citations:hits.map(h=>({source:h.source.id,type:h.record.editorial_kind??h.record.claim_type,locator:h.record.source_locator,passage:h.excerpt}))}
  })
}
