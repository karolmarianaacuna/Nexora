import { useCallback, useEffect, useState } from 'react'
import { DeviceFrame } from './components/DeviceFrame'
import { LeftPanel, RightPanel } from './components/SidePanels'
import { SplashScreen } from './views/SplashScreen'
import { WelcomeView } from './views/WelcomeView'

type SplashPhase = 'showing' | 'leaving' | 'done'

export default function App() {
  const [splashPhase, setSplashPhase] = useState<SplashPhase>('showing')
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(media.matches)
    media.addEventListener('change', updatePreference)
    return () => media.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    if (splashPhase === 'done') return

    const delay = splashPhase === 'leaving'
      ? (reducedMotion ? 0 : 350)
      : (reducedMotion ? 700 : 8000)
    const nextPhase: SplashPhase = splashPhase === 'leaving' ? 'done' : 'leaving'
    const timer = window.setTimeout(() => setSplashPhase(nextPhase), delay)
    return () => window.clearTimeout(timer)
  }, [splashPhase, reducedMotion])

  const finishSplash = useCallback(() => {
    setSplashPhase((phase) => phase === 'showing' ? 'leaving' : phase)
  }, [])

  return (
    <DeviceFrame left={<LeftPanel />} right={<RightPanel />} fullBleed={splashPhase !== 'done'}>
      {/* El splash vuelve a mostrarse en cada carga completa de la página. */}
      {splashPhase === 'done'
        ? <WelcomeView />
        : <SplashScreen onComplete={finishSplash} reducedMotion={reducedMotion} exiting={splashPhase === 'leaving'} />}
    </DeviceFrame>
  )
}
