import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { trackExposure } from './analytics'
import { observeQualifiedView } from './qualifiedView'

/** Qualifies half the visible viewport-sized portion for one foreground second. */
export function useExposure(ref: RefObject<HTMLElement>, event: 'email_form_view' | 'pricing_view', placement?: string, enabled = true) {
  useQualifiedView(ref, () => { void trackExposure(event, placement ? { placement } : {}) }, enabled)
}

/** Same foreground qualification for ordinary views and experiment landmarks. */
export function useQualifiedView(ref: RefObject<HTMLElement>, onQualified: () => void, enabled = true, ratio = .5) {
  const callback = useRef(onQualified)
  callback.current = onQualified
  useEffect(() => {
    const element = ref.current
    if (!enabled || !element) return
    return observeQualifiedView(element, () => callback.current(), ratio)
  }, [ref, enabled, ratio])
}
