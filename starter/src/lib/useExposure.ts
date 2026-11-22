import { useEffect } from 'react'
import type { RefObject } from 'react'
import { trackExposure } from './analytics'

/** Qualifies half the visible viewport-sized portion for one foreground second. */
export function useExposure(ref: RefObject<HTMLElement>, event: 'email_form_view' | 'pricing_view', placement?: string, enabled = true) {
  useEffect(() => {
    const element = ref.current
    if (!enabled || !element) return
    let timer: ReturnType<typeof setTimeout> | undefined, visible = false
    function cancel() { if (timer) clearTimeout(timer); timer = undefined }
    function qualify() {
      cancel()
      if (visible && document.visibilityState === 'visible' && document.hasFocus()) timer = setTimeout(() => { void trackExposure(event, placement ? { placement } : {}) }, 1000)
    }
    const observer = new IntersectionObserver(entries => {
      const entry = entries[0]
      visible = entry.intersectionRect.height >= Math.min(entry.boundingClientRect.height, entry.rootBounds?.height ?? innerHeight) * .5 && entry.intersectionRect.width > 0
      qualify()
    }, { rootMargin: '-65px 0px 0px', threshold: [0, .1, .25, .5, .75, 1] })
    observer.observe(element)
    document.addEventListener('visibilitychange', qualify); window.addEventListener('focus', qualify); window.addEventListener('blur', cancel)
    return () => { cancel(); observer.disconnect(); document.removeEventListener('visibilitychange', qualify); window.removeEventListener('focus', qualify); window.removeEventListener('blur', cancel) }
  }, [ref, event, placement, enabled])
}
