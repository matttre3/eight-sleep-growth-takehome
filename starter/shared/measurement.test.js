import { describe, it, expect } from 'vitest'
import { parseAttribution, sanitizeEvent, safeToken } from './measurement.mjs'
const id='11111111-1111-4111-8111-111111111111'
const base={schema_version:2,event:'page_view',event_id:id,anon_id:id,session_id:id,path:'/',ts:'2026-08-15T10:00:00Z',attribution:parseAttribution(''),props:{page_id:id}}
describe('shared measurement contract',()=>{
 it('parses all UTMs without losing encoded spaces, slashes or Unicode',()=>{
  expect(parseAttribution('?UTM_SOURCE=Meta%2FInstagram&utm_medium=paid_social&utm_campaign=Labor+Day&utm_content=Cr%C3%A9ative_A&utm_term=cover')).toMatchObject({source:'meta/instagram',medium:'paid_social',channel:'paid_social',campaign:'Labor Day',content:'Créative_A',term:'cover'})
 })
 it('stores only external referrer hostname and never guesses branded search',()=>{
  expect(parseAttribution('', 'https://www.google.com/search?q=private@example.test', 'https://seven.test')).toEqual({source:'google.com',medium:'organic',channel:'organic_search',referrer_domain:'google.com'})
  expect(parseAttribution('', 'https://seven.test/private', 'https://seven.test').channel).toBe('direct')
  expect(parseAttribution('?utm_source=google&utm_medium=cpc').channel).toBe('paid_search')
  expect(parseAttribution('?utm_source=google&utm_medium=branded_search').channel).toBe('branded_search')
 })
 it('rejects personal-address, URL and control-character campaign tokens',()=>{
  expect(safeToken('private@example.test')).toBeUndefined();expect(safeToken('https://example.test/a')).toBeUndefined();expect(safeToken('a\u200bb')).toBeUndefined()
 })
 it('makes duplicate-key policy explicit: last normalized value wins, including blank',()=>{
  expect(parseAttribution('?utm_source=google&UTM_SOURCE=meta&utm_medium=paid_social')).toMatchObject({source:'meta',medium:'paid_social',channel:'paid_social'})
  expect(parseAttribution('?utm_source=meta&UTM_SOURCE=&utm_medium=paid_social')).toMatchObject({source:'unknown',medium:'paid_social',channel:'paid_social'})
  expect(parseAttribution('?utm_source=meta&utm_campaign=First&UTM_CAMPAIGN=')).not.toHaveProperty('campaign')
 })
 it('distinguishes encoded literal plus from space and filters before fallback',()=>{
  expect(parseAttribution('?utm_source=meta&utm_medium=paid_social&utm_campaign=A%2BB+C').campaign).toBe('A+B C')
  expect(parseAttribution('?utm_source=person%40example.test&utm_medium=https%3A%2F%2Fprivate.test', 'https://www.google.com/search?q=secret', 'https://seven.test')).toEqual({source:'google.com',medium:'organic',channel:'organic_search',referrer_domain:'google.com'})
 })
 it('rejects arrays as IDs and future clocks while allowing delayed historical events',()=>{
  expect(sanitizeEvent({...base,anon_id:[id]}).error).toBe('invalid_id')
  expect(sanitizeEvent({...base,ts:'2100-01-01T00:00:00Z'}).error).toBe('invalid_timestamp')
  expect(sanitizeEvent(base,{now:Date.parse('2026-08-16')}).event).toBeTruthy()
 })
 it('strips unneeded properties before persistence and permits the complete funnel schema',()=>{
  const row=sanitizeEvent({...base,email:'secret@example.test',props:{page_id:id,email:'secret@example.test'}}).event
  expect(JSON.stringify(row)).not.toContain('secret')
  expect(sanitizeEvent({...base,event:'scroll_depth',props:{percent:50}}).event.props).toEqual({percent:50})
  expect(sanitizeEvent({...base,event:'profile_interaction',props:{action:'select',profile:'Menopause'}}).event.props).toEqual({action:'select'})
  expect(sanitizeEvent({...base,event:'email_form_view',props:{placement:'after_pricing'}}).event).toBeTruthy()
 })
 it('rejects ambiguous timestamps and impossible calendar dates',()=>{
  expect(sanitizeEvent({...base,ts:'08/10/2026'}).error).toBe('invalid_timestamp')
  expect(sanitizeEvent({...base,ts:'2026-02-31T10:00:00Z'}).error).toBe('invalid_timestamp')
 })

})
