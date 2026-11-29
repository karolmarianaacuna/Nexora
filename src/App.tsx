import { useCallback, useEffect, useState } from 'react'
import { DeviceFrame } from './components/DeviceFrame'
import { LeftPanel, RightPanel } from './components/SidePanels'
import { AuthProvider } from './context/AuthContext'
import { NexoraFlow } from './views/NexoraFlow'
import { SplashScreen } from './views/SplashScreen'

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
    <AuthProvider>
      <DeviceFrame left={<LeftPanel />} right={<RightPanel />} fullBleed={splashPhase !== 'done'}>
        {splashPhase === 'done'
          ? <NexoraFlow />
          : <SplashScreen onComplete={finishSplash} reducedMotion={reducedMotion} exiting={splashPhase === 'leaving'} />}
      </DeviceFrame>
    </AuthProvider>
  )
}
