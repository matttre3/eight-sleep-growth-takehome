import { useExposure } from '../lib/useExposure'
import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { getVisitorContext, track, trackExposure } from '../lib/analytics'
import { emailCapture } from '../content'

type Props = { placement: 'after_features' | 'after_pricing'; subscribed: boolean; onSubscribed: () => void }

export function EmailSignup({ placement, subscribed, onSubscribed }: Props) {
  const id = useId()
  const pending = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  useExposure(formRef, 'email_form_view', placement, !subscribed)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle')
  const [alreadySubscribed, setAlreadySubscribed] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    pending.current = true
    setStatus('pending')
    // A user submit is also evidence of using the form, even before one second.
    // This exception applies to form views, never to experiment_exposure.
    void trackExposure('email_form_view', { placement })
    void track('email_submit', { placement })
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 10000)
    try {
      const context = await getVisitorContext()
      const response = await fetch('/api/subscribe', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ email: email.trim(), ...context, placement, consent: true }),
      })
      if (!response.ok) throw new Error('server')
      const result = await response.json()
      if (!result.ok) throw new Error('server')
      setAlreadySubscribed(result.already_subscribed === true)
      setStatus('success')
      setEmail('')
      onSubscribed()
    } catch (error) { setStatus('error'); void track('email_error', { placement, reason: error instanceof Error && error.message === 'server' ? 'server' : 'network' }) }
    finally { window.clearTimeout(timeout); pending.current = false }
  }

  if (subscribed) return (
    <div className="email-signup email-signup-confirmed" role="status">
      <p>{alreadySubscribed ? emailCapture.alreadySubscribed : emailCapture.success}</p>
      <span>We'll keep you updated on the Drift.</span>
    </div>
  )

  return (
    <form ref={formRef} className="email-signup" onSubmit={submit} aria-label={emailCapture.formLabel} aria-busy={status === 'pending'}>
      <label htmlFor={`${id}-email`}>{emailCapture.label}</label>
      <div className="email-signup-controls">
        <input
          id={`${id}-email`} name="email" type="email" autoComplete="email" inputMode="email"
          placeholder={emailCapture.placeholder} required maxLength={254}
          value={email} onChange={(event) => { setEmail(event.target.value); if (status !== 'pending') setStatus('idle') }}
          readOnly={status === 'pending'} aria-describedby={`${id}-notice`}
        />
        <button className={'btn'} type="submit" disabled={status === 'pending'}>
          {status === 'pending' ? emailCapture.pending : emailCapture.cta}
        </button>
      </div>
      <p className="email-signup-notice" id={`${id}-notice`}>{emailCapture.notice}</p>
      {status === 'success' && <p className="email-signup-message" role="status">{alreadySubscribed ? emailCapture.alreadySubscribed : emailCapture.success}</p>}
      {status === 'error' && <p className="email-signup-message" role="alert">{emailCapture.error}</p>}
    </form>
  )
}
