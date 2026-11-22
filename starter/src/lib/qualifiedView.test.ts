import { afterEach, describe, expect, it, vi } from 'vitest'
import { createViewTimer, qualifiesView } from './qualifiedView'

const viewport = { width: 390, height: 800, topInset: 65 }
const rect = (top: number, height: number, left = 24, width = 342) => ({ top, bottom: top + height, height, left, right: left + width, width })
afterEach(() => vi.useRealTimers())
describe('qualified view geometry', () => {
  it('qualifies a tall section between the old unreachable observer thresholds', () => {
    expect(qualifiesView(rect(440, 3000), viewport)).toBe(false)
    expect(qualifiesView(rect(420, 3000), viewport)).toBe(true)
    expect(qualifiesView(rect(-900, 3000), viewport)).toBe(true)
  })
  it('requires the actual complete experiment block even on short screens', () => {
    expect(qualifiesView(rect(65, 900), viewport, 1)).toBe(false)
    expect(qualifiesView(rect(65, 160), viewport, 1)).toBe(true)
    expect(qualifiesView(rect(30, 160), viewport, 1)).toBe(false)
    expect(qualifiesView(rect(700, 160), viewport, 1)).toBe(false)
    expect(qualifiesView(rect(100, 160, 100, 342), viewport, 1)).toBe(false)
  })
  it('re-evaluates resized elements, narrow screens and empty/offscreen rectangles', () => {
    expect(qualifiesView(rect(65, 900), { ...viewport, height: 1100 }, 1)).toBe(true)
    expect(qualifiesView(rect(100, 200, 16, 288), { ...viewport, width: 320 }, 1)).toBe(true)
    expect(qualifiesView(rect(100, 0), viewport)).toBe(false)
    expect(qualifiesView(rect(-500, 100), viewport)).toBe(false)
  })
})
describe('continuous foreground qualification', () => {
  it('does not restart the clock on every scroll, and fires once per visible interval', () => {
    vi.useFakeTimers(); const callback = vi.fn(), timer = createViewTimer(() => true, callback)
    timer.update(); vi.advanceTimersByTime(600); timer.update(); vi.advanceTimersByTime(400)
    expect(callback).toHaveBeenCalledTimes(1)
    timer.update(); vi.advanceTimersByTime(2000); expect(callback).toHaveBeenCalledTimes(1)
    timer.dispose()
  })
  it('restarts after blur, background, scroll-out or resize makes the view invalid', () => {
    vi.useFakeTimers(); let visible = true
    const callback = vi.fn(), timer = createViewTimer(() => visible, callback)
    timer.update(); vi.advanceTimersByTime(600); visible = false; timer.update()
    vi.advanceTimersByTime(600); expect(callback).not.toHaveBeenCalled()
    visible = true; timer.update(); vi.advanceTimersByTime(999); expect(callback).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1); expect(callback).toHaveBeenCalledTimes(1); timer.dispose()
  })
  it('checks geometry at the deadline and cancels after disposal', () => {
    vi.useFakeTimers(); let visible = true
    const callback = vi.fn(), timer = createViewTimer(() => visible, callback)
    timer.update(); visible = false; vi.advanceTimersByTime(1000); expect(callback).not.toHaveBeenCalled()
    visible = true; timer.update(); timer.dispose(); vi.advanceTimersByTime(1000)
    expect(callback).not.toHaveBeenCalled()
  })
})
