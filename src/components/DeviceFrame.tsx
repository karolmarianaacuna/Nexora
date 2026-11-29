import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

const SCREEN_W = 368 // ancho interior del marco compacto de escritorio
const BEZEL = 11

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => setMatches(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return matches
}

function useViewport() {
  const read = () => ({
    w: window.visualViewport?.width ?? window.innerWidth,
    h: window.visualViewport?.height ?? window.innerHeight,
  })
  const [size, setSize] = useState(read)
  useEffect(() => {
    const onResize = () => setSize(read())
    window.addEventListener('resize', onResize)
    window.visualViewport?.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      window.visualViewport?.removeEventListener('resize', onResize)
    }
  }, [])
  return size
}

/**
 * Marco de celular.
 * - Computador: celular hecho con CSS, centrado.
 * - Celular real: el marco desaparece y la app ocupa toda la pantalla.
 * Todo lo que pongas como children va DENTRO de la pantalla.
 */
interface DeviceFrameProps {
  children: ReactNode
  /** Extiende el contenido por debajo de la barra de estado y el indicador inferior. */
  fullBleed?: boolean
  /** Contenido decorativo a la izquierda del celular (solo computador) */
  left?: ReactNode
  /** Contenido decorativo a la derecha del celular (solo computador) */
  right?: ReactNode
}

export function DeviceFrame({ children, left, right, fullBleed = false }: DeviceFrameProps) {
  const { account, pendingAccount } = useAuth()
  const isPhone = useMediaQuery('(max-width: 767px)')
  const { w, h } = useViewport()
  const accessibility = account?.preferences.accessibility ?? pendingAccount?.preferences.accessibility
  const accessibilityClass = accessibility
    ? ` nx-app-mode-${accessibility.experience} nx-app-text-${accessibility.textSize}${accessibility.highContrast ? ' nx-app-high-contrast' : ''}${accessibility.simpleExplanations ? ' nx-app-financial-help' : ''}${accessibility.reducedMotion ? ' nx-app-reduce-motion' : ''}`
    : ''

  // El marco compacto de escritorio mide 390 × 820 px; la app móvil real
  // conserva el tamaño que reporta el dispositivo. Escalamos el marco para que quepa.
  const scale = Math.min(0.82, Math.max(0, (h - 96) / (820 + BEZEL * 2)), Math.max(0, (w - 32) / (SCREEN_W + BEZEL * 2)))

  if (isPhone) {
    return (
      <div className="nx-phone-real">
        {/* VISTA ACTIVA: el contenido de una pantalla vive en su propio componente. */}
        <div className={`nx-content${fullBleed ? ' nx-content--full-bleed' : ''}${accessibilityClass}`}>{children}</div>
        <div className={`nx-modal-root${fullBleed ? ' nx-modal-root--full-bleed' : ''}`} />
      </div>
    )
  }

  return (
    <div className="nx-stage">
      {left && <aside className="nx-side nx-side--left">{left}</aside>}
      {right && <aside className="nx-side nx-side--right">{right}</aside>}
      <div
        className="nx-device"
        style={{ '--nx-device-scale': scale } as CSSProperties}
      >
        <span className="nx-btn nx-btn--action" aria-hidden="true" />
        <span className="nx-btn nx-btn--vol-up" aria-hidden="true" />
        <span className="nx-btn nx-btn--vol-down" aria-hidden="true" />
        <span className="nx-btn nx-btn--power" aria-hidden="true" />

        <div className={`nx-screen${fullBleed ? ' nx-screen--full-bleed' : ''}`}>
          <div className="nx-island" aria-hidden="true" />
          <StatusBar />
          <div className={`nx-content${fullBleed ? ' nx-content--full-bleed' : ''}${accessibilityClass}`}>{children}</div>
          <div className={`nx-modal-root${fullBleed ? ' nx-modal-root--full-bleed' : ''}`} />
          <div className="nx-home" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}

function StatusBar() {
  const now = () => {
    const d = new Date()
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
  }
  const [time, setTime] = useState(now)
  useEffect(() => {
    const id = setInterval(() => setTime(now()), 15000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="nx-statusbar" aria-hidden="true">
      <span>{time}</span>
      <span className="nx-status-icons">
        {/* señal */}
        <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="4.5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="9" y="3" width="3" height="9" rx="1" />
          <rect x="13.5" y="0" width="3" height="12" rx="1" />
        </svg>
        {/* wifi */}
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M1 4.2a10 10 0 0 1 14 0M3.6 7a6.3 6.3 0 0 1 8.8 0" />
          <circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none" />
        </svg>
        {/* batería */}
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none">
          <rect x="0.5" y="0.5" width="22" height="11" rx="3.5" stroke="currentColor" opacity="0.4" />
          <rect x="2" y="2" width="19" height="8" rx="2" fill="currentColor" />
          <rect x="23.5" y="4" width="1.8" height="4" rx="0.9" fill="currentColor" opacity="0.4" />
        </svg>
      </span>
    </div>
  )
}
