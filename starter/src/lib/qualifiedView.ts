type Rect = { top: number; bottom: number; left: number; right: number; height: number; width: number }
type Viewport = { width: number; height: number; topInset: number }

/** Ordinary views use a viewport-sized portion; ratio=1 requires the entire element. */
export function qualifiesView(rect: Rect, viewport: Viewport, ratio = .5) {
  if (ratio <= 0 || ratio > 1 || rect.height <= 0 || rect.width <= 0) return false
  const availableHeight = Math.max(0, viewport.height - viewport.topInset)
  if (!availableHeight || viewport.width <= 0) return false
  const height = Math.max(0, Math.min(rect.bottom, viewport.height) - Math.max(rect.top, viewport.topInset))
  const width = Math.max(0, Math.min(rect.right, viewport.width) - Math.max(rect.left, 0))
  const requiredHeight = ratio === 1 ? rect.height : Math.min(rect.height, availableHeight) * ratio
  // Half a CSS pixel tolerates rounding, never a whole missing viewport.
  return height + .5 >= requiredHeight && width + .5 >= rect.width * ratio
}

/** A continuous foreground second, rechecked at the deadline and interrupted on exit. */
export function createViewTimer(isVisible: () => boolean, onQualified: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined, qualified = false, disposed = false
  function cancel() { if (timer !== undefined) clearTimeout(timer); timer = undefined }
  function update() {
    if (disposed) return
    if (!isVisible()) { cancel(); qualified = false; return }
    if (qualified || timer !== undefined) return
    timer = setTimeout(() => {
      timer = undefined
      if (!disposed && isVisible()) { qualified = true; onQualified() }
    }, 1000)
  }
  return { update, pause() { cancel(); qualified = false }, dispose() { disposed = true; cancel() } }
}

/** Measure on geometry changes instead of relying on fixed intersection-ratio steps. */
export function observeQualifiedView(element: HTMLElement, onQualified: () => void, ratio = .5) {
  let frame: number | undefined
  const timer = createViewTimer(() => {
    const style = getComputedStyle(element)
    const dialog = document.querySelector('dialog[open]')
    return document.visibilityState === 'visible' && document.hasFocus() &&
      (!dialog || dialog.contains(element)) &&
      style.visibility !== 'hidden' && style.display !== 'none' &&
      qualifiesView(element.getBoundingClientRect(), { width: innerWidth, height: innerHeight, topInset: 65 }, ratio)
  }, onQualified)
  const schedule = () => {
    if (frame !== undefined) return
    frame = requestAnimationFrame(() => { frame = undefined; timer.update() })
  }
  // Captured scroll includes scrolling ancestors. Layout/size changes also remeasure.
  window.addEventListener('scroll', schedule, { capture: true, passive: true })
  window.addEventListener('resize', schedule)
  window.addEventListener('focus', timer.update)
  window.addEventListener('blur', timer.update)
  window.addEventListener('pagehide', timer.pause)
  window.addEventListener('pageshow', timer.update)
  document.addEventListener('visibilitychange', timer.update)
  const resize = new ResizeObserver(schedule)
  resize.observe(element)
  const intersection = new IntersectionObserver(schedule, { rootMargin: '-65px 0px 0px' })
  intersection.observe(element)
  const overlays = new MutationObserver(() => timer.update())
  overlays.observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true })
  timer.update()
  return () => {
    timer.dispose()
    if (frame !== undefined) cancelAnimationFrame(frame)
    resize.disconnect(); intersection.disconnect(); overlays.disconnect()
    window.removeEventListener('scroll', schedule, true)
    window.removeEventListener('resize', schedule)
    window.removeEventListener('focus', timer.update)
    window.removeEventListener('blur', timer.update)
    window.removeEventListener('pagehide', timer.pause)
    window.removeEventListener('pageshow', timer.update)
    document.removeEventListener('visibilitychange', timer.update)
  }
}
