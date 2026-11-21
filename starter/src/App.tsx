import { useEffect, useState } from 'react'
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
import { ClosingCta } from './sections/ClosingCta'
import { Footer } from './sections/Footer'
import { trackPageView } from './lib/analytics'

export default function App() {
  const [profile, setProfile] = useState<string | null>(null)

  useEffect(() => {
    trackPageView()
  }, [])

  return (
    <>
      <Nav />
      <main>
        <Hero />
        <TrustBar />
        <FeatureTabs />
        <ProfilePicker selected={profile} onSelect={setProfile} />
        <Results />
        <Science />
        <Testimonials />
        <ReviewWall />
        <Comparison />
        <Advisory />
        <Pricing selectedProfile={profile} />
        <ClosingCta />
      </main>
      <Footer />
    </>
  )
}
