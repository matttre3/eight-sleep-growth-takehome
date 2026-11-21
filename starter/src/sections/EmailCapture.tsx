import { emailCapture } from '../content'
import { EmailSignup } from '../components/EmailSignup'

type Props = {
  placement: 'after_features' | 'after_pricing'
  subscribed: boolean
  onSubscribed: () => void
}

export function EmailCapture({ placement, subscribed, onSubscribed }: Props) {
  const early = placement === 'after_features'
  const headingId = `email-capture-${placement}-heading`
  return (
    <section className={`email-capture email-capture-product${early ? ' email-capture-early' : ''}`} data-placement={placement} aria-labelledby={headingId}>
      <div className="wrap email-capture-inner email-product-inner">
        <div>
          <h2 id={headingId}>{early ? emailCapture.earlyHeading : emailCapture.heading}</h2>
          <p className="lede">{emailCapture.subhead}</p>
        </div>
        <EmailSignup placement={placement} subscribed={subscribed} onSubscribed={onSubscribed} />
      </div>
    </section>
  )
}
