import { describe,expect,it } from 'vitest'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { parseCsv,heroReport,validateRows } from './hero-report.mjs'

const meta=JSON.parse(readFileSync(new URL('../../data/experiment_hero_ecap_v3.meta.json',import.meta.url),'utf8'))
const header='user_id,bucketed_at,experiment,variant,browser,device,country,channel,bounced,email_capture,hero_cta_click,pricing_view,add_to_cart,purchase,revenue_cents'
const row=(id='u_test',variant='control')=>({user_id:id,bucketed_at:'2026-07-20T00:00:00Z',experiment:'hero_ecap_v3',variant,browser:'safari',device:'mobile',country:'US',channel:'direct',bounced:'0',email_capture:'1',hero_cta_click:'0',pricing_view:'0',add_to_cart:'0',purchase:'0',revenue_cents:'0'})

describe('historical hero analysis',()=>{
 it('parses quoted CSV fields, escaped quotes and CRLF without splitting values',()=>{
  const record=row();record.channel='paid,"quoted"'
  const fields=Object.values(record).map(value=>'"'+value.replaceAll('"','""')+'"')
  expect(parseCsv(header+'\r\n'+fields.join(',')+'\r\n')[0]).toEqual(record)
  expect(()=>parseCsv(header+'\n"unclosed')).toThrow('Unclosed')
  expect(()=>parseCsv(header+'\na,b')).toThrow('field count')
 })
 it('rejects duplicates, missing values, impossible dates and malformed outcomes',()=>{
  const asOf='2026-08-15T00:00:00Z'
  expect(()=>validateRows([row(),row()],meta,asOf)).toThrow('Duplicate')
  for(const patch of [{channel:''},{email_capture:'2'},{revenue_cents:'-1'},{variant:'other'},{bucketed_at:'2026-07-32T00:00:00Z'}])expect(()=>validateRows([{...row(),...patch}],meta,asOf)).toThrow()
  expect(()=>heroReport([],meta)).toThrow('empty')
 })
 it('preserves observed-user denominators, separates fix day and avoids invented maturity',()=>{
  const report=heroReport([row('a'),{...row('b','variant'),bucketed_at:'2026-07-24T12:00:00Z'}],meta)
  expect(report.overall.metrics.email_capture.control).toMatchObject({successes:1,total:1})
  expect(report.periods.before_fix_day.control).toBe(1)
  expect(report.periods.fix_day.variant).toBe(1)
  expect(report.follow_up.age_by_group.control.at_least_34_days_since_bucketing).toBe(0)
  expect(report.recommendation.scope).toContain('Case-specific')
 })
 it('reproduces key counts and estimates from the supplied export',()=>{
  const input=parseCsv(gunzipSync(readFileSync(new URL('../../data/experiment_hero_ecap_v3.csv.gz',import.meta.url))).toString('utf8'))
  const report=heroReport(input,meta)
  expect(report.quality).toMatchObject({rows:244455,duplicates:0,missing_fields:0,revenue_purchase_disagreements:0})
  expect(report.overall).toMatchObject({control:130671,variant:113784})
  expect(report.overall.metrics.email_capture.control.successes).toBe(9951)
  expect(report.overall.metrics.email_capture.variant.successes).toBe(9470)
  expect(report.overall.metrics.email_capture.difference.absolute).toBeCloseTo(.007074783590962321,12)
  expect(report.overall.metrics.bounced.difference.interval_95[0]).toBeGreaterThan(0)
  expect(report.overall.metrics.add_to_cart.difference.interval_95[0]).toBeLessThan(0)
  // Nominal revenue is positive; the HOLD verdict must not conceal this evidence.
  expect(report.overall.revenue_per_exposed_user_usd.absolute).toBeCloseTo(2.053929860197478,10)
  expect(report.overall.revenue_per_exposed_user_usd.interval_95[0]).toBeCloseTo(.4472602242511441,9)
  expect(report.period_by_safari.before_fix_day.safari).toMatchObject({control:16280,variant:16264})
  expect(report.period_by_safari.after_fix_day.safari).toMatchObject({control:38163,variant:21794})
  expect(report.period_by_safari.after_fix_day.non_safari.srm.alert).toBe(false)
 },15000)
})
