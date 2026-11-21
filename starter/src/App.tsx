import { useEffect, useRef, useState } from 'react'
import { CartProvider } from './components/CartProvider'
import { CartPanel } from './components/CartPanel'
import { Nav } from './sections/Nav'
import { Hero } from './sections/Hero'
import { TrustBar } from './sections/TrustBar'
import { FeatureTabs } from './sections/FeatureTabs'
import { ProfilePicker } from './sections/ProfilePicker'
import { Results } from './sections/Results'
import { Science } from './sections/Science'
import { Testimonials } from './sections/Testimonials'
import { ReviewWall } from './sections/ReviewWall'
import { Comparison } from './sections/Comparison'
import { Advisory } from './sections/Advisory'
import { Pricing } from './sections/Pricing'
import { EmailCapture } from './sections/EmailCapture'
import { ClosingCta } from './sections/ClosingCta'
import { Footer } from './sections/Footer'
import { trackPageView } from './lib/analytics'

export default function App() {
  const [profile, setProfile] = useState<string | null>(null)
  const [productSubscribed, setProductSubscribed] = useState(() => {
    try { return localStorage.getItem('ss_product_updates_subscribed') === 'yes' } catch { return false }
  })
  function confirmProductSignup() {
    setProductSubscribed(true)
    try { localStorage.setItem('ss_product_updates_subscribed', 'yes') } catch { /* Keep the confirmation for this page visit. */ }
  }

  const viewed = useRef(false)
  useEffect(() => {
    if (viewed.current) return
    viewed.current = true
    trackPageView()
  }, [])

  return (
    <CartProvider>
      <Nav />
      <main>
        <Hero />
        <TrustBar />
        <FeatureTabs />
        <EmailCapture placement="after_features" subscribed={productSubscribed} onSubscribed={confirmProductSignup} />
        <ProfilePicker selected={profile} onSelect={setProfile} />
        <Results />
        <Science />
        <Testimonials />
        <ReviewWall />
        <Comparison />
        <Advisory />
        <Pricing selectedProfile={profile} />
        <EmailCapture placement="after_pricing" subscribed={productSubscribed} onSubscribed={confirmProductSignup} />
        <ClosingCta />
      </main>
      <Footer />
      <CartPanel />
    </CartProvider>
  )
}
