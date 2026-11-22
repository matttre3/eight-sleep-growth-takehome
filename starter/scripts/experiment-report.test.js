import { describe, expect, it } from 'vitest'
import { experimentReport, samplePerArm, guardrailSamplePerArm } from './experiment-report.mjs'
import { getVariant, PRICING_EXPERIMENT } from '../shared/experiment.mjs'
const now = '2026-08-15T00:00:00Z'
const id = index => `${index.toString(16).padStart(8,'0')}-1111-4111-8111-111111111111`
const visitor = variant => Array.from({length:100},(_,i)=>id(i)).find(value=>getVariant(PRICING_EXPERIMENT,value)===variant)
const make = (anon_id,event,ts='2026-08-01T00:00:00Z',props={}) => ({schema_version:2,event_id:crypto.randomUUID(),anon_id,session_id:id(999),event,ts,path:'/',props})
const eligible = (who,ts) => make(who,'experiment_eligible',ts,{experiment:PRICING_EXPERIMENT,variant:getVariant(PRICING_EXPERIMENT,who)})
const cart = (who,ts) => make(who,'add_to_cart',ts,{sku:'DRIFT-COVER-QUEEN',quantity:1})
describe('pricing experiment report',()=>{
 it('uses all enrolled visitors, not only those who see or click the treatment',()=>{
  const c=visitor('control'),v=visitor('variant')
  const rows=[eligible(c),eligible(v),cart(v,'2026-08-02T00:00:00Z')]
  const report=experimentReport([...rows,rows[0]],{now})
  expect(report.groups.control.add_to_cart).toMatchObject({successes:0,total:1})
  expect(report.groups.variant.add_to_cart).toMatchObject({successes:1,total:1})
  expect(report.groups.variant.qualified_exposure).toBe(0)
  expect(report.quality.duplicates).toBe(1)
  expect(report.add_to_cart_difference.absolute).toBe(1)
 })
 it('counts one outcome per visitor after enrollment and within the window',()=>{
  const v=visitor('variant')
  const report=experimentReport([eligible(v),cart(v,'2026-07-31T00:00:00Z'),cart(v,'2026-08-09T00:00:00Z')],{now})
  expect(report.groups.variant.add_to_cart.successes).toBe(0)
  const repeat=experimentReport([eligible(v),cart(v,'2026-08-02T00:00:00Z'),cart(v,'2026-08-03T00:00:00Z')],{now})
  expect(repeat.groups.variant.add_to_cart.successes).toBe(1)
 })
 it('keeps immature cohorts pending and rejects forged assignments',()=>{
  const v=visitor('variant'), row=eligible(v,'2026-08-14T00:00:00Z')
  const report=experimentReport([row,{...eligible(v),props:{experiment:PRICING_EXPERIMENT,variant:'control'}}],{now})
  expect(report.groups.variant).toMatchObject({enrolled:1,pending:1,mature:0})
  expect(report.groups.variant.add_to_cart.rate).toBeNull()
  expect(report.quality.invalid).toBe(1)
 })
 it('reproduces the planning sample and validates periods',()=>{
  expect(samplePerArm(.0103,.20)).toBe(41436)
  expect(guardrailSamplePerArm(.076,.005)).toBeGreaterThan(44000)
  expect(()=>samplePerArm(0,.20)).toThrow()
  expect(()=>experimentReport([],{now,from:'2026-08-16'})).toThrow()
 })
 it('measures new product subscriptions separately and retains uncertainty at zero successes',()=>{
  const c=visitor('control'),v=visitor('variant')
  const report=experimentReport([eligible(c),eligible(v),make(v,'email_capture','2026-08-02T00:00:00Z',{capture_id:id(900),placement:'after_pricing',subscription:'product_updates'})],{now})
  expect(report.groups.variant.email_capture.successes).toBe(1)
  expect(report.groups.control.email_capture.successes).toBe(0)
  expect(report.groups.control.email_capture.interval_95[1]).toBeGreaterThan(0)
  expect(report.email_capture_difference.absolute).toBe(1)
 })
 it('alerts on a deliberately unbalanced enrollment population',()=>{
  const ids=Array.from({length:1000},(_,index)=>id(index)).filter(value=>getVariant(PRICING_EXPERIMENT,value)==='variant')
  const report=experimentReport(ids.map(who=>eligible(who)),{now})
  expect(report.srm_enrollment.alert).toBe(true)
  expect(report.srm_enrollment.p_value).toBeLessThan(.001)
 })
})
