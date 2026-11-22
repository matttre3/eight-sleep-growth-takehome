import { describe,expect,it } from 'vitest'
import { rate,difference,srm,meanDifference,bootstrapMeanDifference } from './statistics.mjs'

describe('reporting statistics',()=>{
 it('retains uncertainty at zero and uses known Wilson bounds',()=>{
  expect(rate(50,100).interval_95[0]).toBeCloseTo(.4038315304,9)
  expect(rate(50,100).interval_95[1]).toBeCloseTo(.5961684696,9)
  expect(rate(0,100).interval_95[1]).toBeGreaterThan(0)
  expect(rate(0,0).rate).toBeNull()
  expect(()=>rate(2,1)).toThrow()
 })
 it('does not treat zero events or an interval crossing zero as equality',()=>{
  const delta=difference(rate(20,1000),rate(25,1000))
  expect(delta.absolute).toBeCloseTo(.005,12)
  expect(delta.relative).toBeCloseTo(.25,12)
  expect(delta.interval_95[0]).toBeLessThan(0)
  expect(delta.interval_95[1]).toBeGreaterThan(0)
  expect(difference(rate(0,0),rate(0,10))).toBeNull()
 })
 it('matches independent Pearson reference probabilities, including extreme tails',()=>{
  expect(srm(500,500).p_value).toBe(1)
  expect(srm(60,40).p_value).toBeCloseTo(.0455002638963584,7)
  const observed=srm(130671,113784)
  expect(observed.chi_squared).toBeCloseTo(1166.5573172976622,9)
  expect(observed.p_value/1.1308699513368604e-255).toBeCloseTo(1,6)
  const extreme=srm(38163,21794)
  expect(extreme.p_underflows_double).toBe(true)
  expect(extreme.log10_p_value).toBeLessThan(-900)
  expect(srm(80,20,.8).p_value).toBe(1)
 })
 it('includes zero-revenue users in means and preserves positive recorded uncertainty',()=>{
  const result=meanDifference([0,0,100],[0,0,200])
  expect(result.control_mean).toBeCloseTo(100/3)
  expect(result.absolute).toBeCloseTo(100/3)
  expect(result.interval_95[0]).toBeLessThan(0)
  expect(meanDifference([],[]).absolute).toBeNull()
 })
 it('bootstraps rows reproducibly without silently changing group denominators',()=>{
  const options={repetitions:500,seed:1234}
  const result=bootstrapMeanDifference([0,0,1],[0,0,2],options)
  expect(bootstrapMeanDifference([0,0,1],[0,0,2],options)).toEqual(result)
  expect(result.interval_95[0]).toBeLessThan(0)
  expect(result.interval_95[1]).toBeGreaterThan(0)
  expect(bootstrapMeanDifference([0,0],[0,0],options).interval_95).toEqual([0,0])
 })
})
