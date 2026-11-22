import { afterEach, it, expect, vi } from 'vitest'
import { createTransport, OUTBOX_PREFIX } from './transport'
import { QUEUE_TTL } from '../../shared/measurement.mjs'
import type { Envelope } from '../../shared/measurement.mjs'
const now=Date.parse('2026-08-15T10:00:00Z')
const event:Envelope={schema_version:2,event_id:'11111111-1111-4111-8111-111111111111',anon_id:'22222222-2222-4222-8222-222222222222',session_id:'33333333-3333-4333-8333-333333333333',event:'page_view',ts:new Date(now).toISOString(),path:'/',attribution:{source:'direct',medium:'none',channel:'direct'},props:{page_id:'44444444-4444-4444-8444-444444444444'}}
function store(){const map=new Map<string,string>();return{get length(){return map.size},key:(i:number)=>[...map.keys()][i]??null,getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)},removeItem:(k:string)=>{map.delete(k)}}}
afterEach(()=>vi.useRealTimers())
it('retries temporary failures automatically and acknowledges only successful delivery',async()=>{
 vi.useFakeTimers();vi.setSystemTime(now)
 const storage=store(), fetcher=vi.fn().mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValue(new Response('',{status:200}))
 const queue=createTransport({storage,fetcher,random:()=>0,retryMs:1000})
 queue.enqueue(event);await vi.advanceTimersByTimeAsync(0)
 expect(queue.pending()).toHaveLength(1)
 await vi.advanceTimersByTimeAsync(1001)
 expect(fetcher).toHaveBeenCalledTimes(2);expect(queue.pending()).toHaveLength(0);queue.stop()
})
it('times out a stalled request while delivering another event in parallel',async()=>{
 vi.useFakeTimers();vi.setSystemTime(now)
 const fetcher=vi.fn().mockImplementationOnce(()=>new Promise(()=>{})).mockResolvedValue(new Response('',{status:200})),diagnose=vi.fn()
 const queue=createTransport({storage:store(),fetcher,timeoutMs:100,retryMs:1000,random:()=>0,diagnose})
 queue.enqueue(event);queue.enqueue({...event,event_id:'55555555-5555-4555-8555-555555555555'})
 await vi.advanceTimersByTimeAsync(1);expect(fetcher).toHaveBeenCalledTimes(2)
 await vi.advanceTimersByTimeAsync(100);expect(diagnose).toHaveBeenCalledWith('request_timeout');expect(queue.pending()).toHaveLength(1);queue.stop()
})
it('restores unacknowledged data on reload, expires old data and diagnoses permanent rejection',async()=>{
 vi.useFakeTimers();vi.setSystemTime(now)
 const storage=store(),fail=vi.fn().mockRejectedValue(Error('offline'))
 const first=createTransport({storage,fetcher:fail});first.enqueue(event);await vi.advanceTimersByTimeAsync(0);first.stop()
 const accepted=createTransport({storage,fetcher:vi.fn().mockResolvedValue(new Response('',{status:200}))});await vi.advanceTimersByTimeAsync(1201);expect(accepted.pending()).toHaveLength(0);accepted.stop()
 storage.setItem(OUTBOX_PREFIX+event.event_id,JSON.stringify({event,attempts:0,next:now,queued_at:now-QUEUE_TTL-1}))
 const diagnose=vi.fn(), expired=createTransport({storage,diagnose});expect(expired.pending()).toHaveLength(0);expect(diagnose).toHaveBeenCalledWith('queue_expired');expired.stop()
 const rejected=createTransport({storage,diagnose,fetcher:vi.fn().mockResolvedValue(new Response('',{status:400}))});rejected.enqueue(event);await vi.advanceTimersByTimeAsync(1);expect(rejected.pending()).toHaveLength(0);expect(diagnose).toHaveBeenCalledWith('event_rejected');rejected.stop()
})

it('migrates the previous outbox without generating a new event ID',async()=>{
 vi.useFakeTimers();vi.setSystemTime(now)
 const storage=store(),legacy={...event,schema_version:1,email:'private@example.test',props:{...event.props,email:'private@example.test'}};storage.setItem('ss_event_'+event.event_id,JSON.stringify(legacy))
 const fetcher=vi.fn().mockResolvedValue(new Response('',{status:200})),queue=createTransport({storage,fetcher})
 expect(storage.getItem(OUTBOX_PREFIX+event.event_id)).not.toContain('private@example.test')
 await vi.advanceTimersByTimeAsync(1)
 expect(JSON.parse(fetcher.mock.calls[0][1].body).event_id).toBe(event.event_id)
 expect(storage.getItem('ss_event_'+event.event_id)).toBeNull();expect(queue.pending()).toHaveLength(0);queue.stop()
})

it('bounds restored queues and prioritizes conversions over reading checkpoints',()=>{
 vi.useFakeTimers();vi.setSystemTime(now)
 const storage=store()
 for(let i=0;i<201;i++){
  const id=String(i+10).padStart(8,'0')+'-1111-4111-8111-111111111111'
  const body=i===0?{...event,event_id:id,event:'add_to_cart',props:{sku:'DRIFT-COVER-QUEEN',quantity:1}}:i===1?{...event,event_id:id,event:'session_start',props:{}}:{...event,event_id:id}
  storage.setItem(OUTBOX_PREFIX+id,JSON.stringify({event:body,queued_at:now,attempts:0,next:now+60000}))
 }
 storage.setItem(OUTBOX_PREFIX+event.event_id,JSON.stringify({event,queued_at:now,attempts:-1,next:now}))
 const diagnose=vi.fn(),queue=createTransport({storage,diagnose})
 expect(queue.pending()).toHaveLength(200)
 expect(queue.pending().some(row=>row.event==='add_to_cart')).toBe(true)
 expect(queue.pending().some(row=>row.event==='session_start')).toBe(true)
 expect(diagnose).toHaveBeenCalledWith('queue_overflow');expect(diagnose).toHaveBeenCalledWith('invalid_queue_row');queue.stop()
})
