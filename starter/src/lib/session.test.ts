import { it, expect } from 'vitest'
import { createSessionManager } from './session'
import { parseAttribution, SESSION_TIMEOUT } from '../../shared/measurement.mjs'
function store(){const values=new Map<string,string>();return{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v)},removeItem:(k:string)=>{values.delete(k)}}}
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222'
it('preserves entry attribution across reloads and tabs, then expires after inactivity',()=>{
 let time=1000
 const storage=store(), first=createSessionManager({storage,now:()=>time,uuid:()=>a,landing:()=>parseAttribution('?utm_source=meta&utm_medium=paid_social&utm_campaign=A')})
 expect(first.current().isNew).toBe(true)
 time+=10000
 const otherTab=createSessionManager({storage,now:()=>time,uuid:()=>b,landing:()=>parseAttribution('')})
 expect(otherTab.current().session).toMatchObject({id:a,attribution:{source:'meta',campaign:'A'}})
 time+=SESSION_TIMEOUT+1
 expect(otherTab.current()).toMatchObject({isNew:true,session:{id:b,attribution:{channel:'direct'}}})
})
it('background inspection does not renew activity and blocked storage stays usable',()=>{
 let time=1000;const first=createSessionManager({storage:null,now:()=>time,uuid:()=>a,landing:()=>parseAttribution('')})
 first.current();time+=10000;expect(first.current(false).session.last_activity_at).toBe(1000)
 time+=SESSION_TIMEOUT;expect(first.current().isNew).toBe(true)
})
