import { LottieLight } from 'lottie-react'
import { useMemo } from 'react'
import type { LottieSubscriptions } from 'lottie-react'
import './SplashScreen.css'

interface SplashScreenProps {
  onComplete: () => void
  reducedMotion: boolean
  exiting: boolean
}

export function SplashScreen({ onComplete, reducedMotion, exiting }: SplashScreenProps) {
  const subscriptions = useMemo<Partial<LottieSubscriptions>>(
    () => ({ complete: onComplete, error: onComplete }),
    [onComplete],
  )

  return (
    <main className={`nx-splash${exiting ? ' nx-splash--leaving' : ''}`} aria-label="Pantalla de entrada de Nexora">
      <div className="nx-splash__animation" aria-hidden="true">
        <LottieLight
          src="/nexora-splash.json"
          autoplay={!reducedMotion}
          loop={false}
          rendererSettings={{ preserveAspectRatio: 'xMidYMid slice' }}
          className="nx-splash__lottie"
          subscriptions={subscriptions}
        />
      </div>
    </main>
  )
}
