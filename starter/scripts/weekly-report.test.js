import { it, expect } from 'vitest'
import {weeklyReport} from './weekly-report.mjs'
let counter=0
const id=n=>`${String(n).padStart(8,'0')}-1111-4111-8111-111111111111`
const row=(event,session,time,props={},anon=session)=>({schema_version:2,event_id:id(++counter),anon_id:id(anon+100),session_id:id(session),event,ts:time,path:'/',attribution:{source:'meta',medium:'paid_social',channel:'paid_social'},props})
it('uses session denominators, excludes pending bounce and takes maximum cumulative progress',()=>{
 const rows=[row('session_start',1,'2026-08-10T10:00:00Z'),row('page_view',1,'2026-08-10T10:00:00Z',{page_id:id(500)}),row('session_progress',1,'2026-08-10T10:00:05Z',{page_id:id(500),sequence:1,active_ms:5000,scroll_percent:25}),row('session_progress',1,'2026-08-10T10:00:06Z',{page_id:id(500),sequence:2,active_ms:6000,scroll_percent:50}),row('session_start',2,'2026-08-10T11:00:00Z'),row('cta_click',2,'2026-08-10T11:00:01Z',{placement:'hero'}),row('session_start',3,'2026-08-11T00:05:00Z')]
 const report=weeklyReport([...rows,rows[0]],{from:'2026-08-10',to:'2026-08-11T00:10:00Z',now:'2026-08-11T00:10:00Z'})
 expect(report.five_numbers.sessions).toBe(3)
 expect(report.five_numbers.bounce).toMatchObject({numerator:1,denominator:2,rate:.5,pending_sessions:1})
 expect(report.scroll_reach[50].numerator).toBe(1)
 expect(report.quality.duplicate_events).toBe(1)
})
it('counts qualified form exposures by session and uses a fully observed shifted lead cohort',()=>{
 const rows=[row('session_start',1,'2026-08-10T10:00:00Z'),row('email_form_view',1,'2026-08-10T10:00:02Z',{placement:'after_features'}),row('email_capture',1,'2026-08-10T10:00:04Z',{placement:'after_features',capture_id:id(900),subscription:'product_updates'}),row('email_capture',9,'2026-07-27T10:00:00Z',{placement:'after_pricing',capture_id:id(901),subscription:'product_updates'},99),row('add_to_cart',10,'2026-08-01T10:00:00Z',{sku:'DRIFT-COVER-QUEEN',quantity:1},99)]
 const report=weeklyReport(rows,{from:'2026-08-10',to:'2026-08-11',now:'2026-08-12'})
 expect(report.forms.after_features.capture_per_exposed_session.rate).toBe(1)
 expect(report.forms.after_pricing.capture_per_exposed_session.rate).toBeNull()
 expect(report.five_numbers.email_to_cart_14_days).toMatchObject({numerator:1,denominator:1,rate:1})
 expect(report.quality.orphan_sessions).toBe(2)
})
