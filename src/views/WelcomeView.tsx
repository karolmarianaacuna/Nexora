import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Account } from '../features/auth/models'
import { useAuth } from '../context/AuthContext'
import { DocumentVoiceInput } from '../components/flow/DocumentVoiceInput'
import { FlowButton, FlowField, FlowHintTooltip, FormError } from '../components/flow/FlowPrimitives'
import { NexoraWordmark } from '../components/flow/NexoraIllustration'
import { CountryFlag } from '../components/flow/CountryFlag'
import { createDemoCredentials, normalizeDocument } from './demoCredentials'

interface WelcomeViewProps {
  readonly onLogin: (account: Account) => void
  readonly onRegister: () => void
}

const currencyExamples = [
  { amount: 'BOB 200', country: 'BO', label: 'Bolivia' },
  { amount: 'COP 200.000', country: 'CO', label: 'Colombia' },
  { amount: 'PYG 200.000', country: 'PY', label: 'Paraguay' },
  { amount: 'VES 200', country: 'VE', label: 'Venezuela' },
  { amount: 'ARS 2.000', country: 'AR', label: 'Argentina' },
  { amount: 'UYU 200', country: 'UY', label: 'Uruguay' },
  { amount: 'PEN 20', country: 'PE', label: 'Perú' },
  { amount: 'CLP 20.000', country: 'CL', label: 'Chile' },
  { amount: 'BRL 20', country: 'BR', label: 'Brasil' },
] as const

function IdCardIcon() {
  return <svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><rect height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" width="20" x="2" y="4" /><circle cx="8" cy="10" r="2" stroke="currentColor" strokeWidth="1.6" /><path d="M5 16c.7-1.5 1.7-2.2 3-2.2s2.3.7 3 2.2m3-6h5m-5 4h5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" /></svg>
}

export function WelcomeView({ onLogin, onRegister }: WelcomeViewProps) {
  const { login } = useAuth()
  const [tourStep, setTourStep] = useState<number | null>(null)
  const [currencyMotionPaused, setCurrencyMotionPaused] = useState(false)
  const [documentNumber, setDocumentNumber] = useState('')
  const [pin, setPin] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [showPinHelp, setShowPinHelp] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const tour = [
    { target: 'headline', title: 'Accede a tu cuenta', body: 'Aquí puedes ingresar tu cédula y tu PIN, o crear una cuenta.' },
    { target: 'document', title: '1. Escribe tu cédula', body: 'Usa entre 6 y 10 números, sin puntos. También puedes dictarla con el micrófono.' },
    { target: 'voice', title: '2. Dicta y revisa tu cédula', body: 'Di los números despacio. Luego puedes escucharlos, confirmar que sean correctos o volver a dictarlos.' },
    { target: 'pin', title: '3. Ingresa tu código', body: 'Escribe el PIN de 4 números que creaste. Puedes mostrarlo para comprobar que esté bien.' },
    { target: 'signin', title: '4. Entra a Nexora', body: 'Cuando completes la cédula y el PIN, pulsa “Iniciar sesión”.' },
    { target: 'register', title: '¿Aún no tienes cuenta?', body: 'Pulsa “Crear mi cuenta” y sigue los pasos. Te guiaremos para registrar tus datos.' },
  ]
  const tourCloseButton = useRef<HTMLButtonElement>(null)
  const tourTriggerButton = useRef<HTMLButtonElement>(null)
  const isTourTarget = (target: string) => tourStep !== null && tour[tourStep].target === target

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoginError(null)
    if (documentNumber.length < 6 || pin.length !== 4) {
      setLoginError('Escribe tu cédula y tu código de acceso de 4 números.')
      return
    }
    setIsSubmitting(true)
    try {
      const credentials = createDemoCredentials(documentNumber, pin)
      onLogin(await login(credentials.alias, credentials.password))
    } catch {
      setLoginError('No encontramos una cuenta con esa cédula y código. Revisa los datos o crea tu cuenta de prueba.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const closeTour = useCallback(() => {
    setTourStep(null)
    window.requestAnimationFrame(() => tourTriggerButton.current?.focus())
  }, [])

  useEffect(() => {
    if (tourStep === null) return
    tourCloseButton.current?.focus()
    const target = document.querySelector<HTMLElement>(`[data-tour="${tour[tourStep].target}"]`)
    target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    function handleTourKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeTour()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = document.querySelector<HTMLElement>('.nx-tour-card')
      const focusable = dialog?.querySelectorAll<HTMLElement>('button:not(:disabled)')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleTourKey)
    return () => document.removeEventListener('keydown', handleTourKey)
  }, [closeTour, tourStep])

  return (
    <main className="nx-flow nx-welcome">
      <a className="nx-skip-link" href="#nx-welcome-content">Saltar al contenido principal</a>
      <header className="nx-welcome__topbar">
        <NexoraWordmark />
        <button aria-label={currencyMotionPaused ? 'Reanudar movimiento de monedas' : 'Pausar movimiento de monedas'} aria-pressed={currencyMotionPaused} className="nx-motion-toggle" onClick={() => setCurrencyMotionPaused((paused) => !paused)} type="button"><svg aria-hidden="true" fill="currentColor" viewBox="0 0 20 20">{currencyMotionPaused ? <path d="M6 4.8v10.4a.8.8 0 0 0 1.2.7l8.2-5.2a.8.8 0 0 0 0-1.4L7.2 4.1A.8.8 0 0 0 6 4.8Z" /> : <path d="M5.5 4.5A1.5 1.5 0 0 1 7 3h.5A1.5 1.5 0 0 1 9 4.5v11A1.5 1.5 0 0 1 7.5 17H7a1.5 1.5 0 0 1-1.5-1.5v-11Zm6 0A1.5 1.5 0 0 1 13 3h.5A1.5 1.5 0 0 1 15 4.5v11a1.5 1.5 0 0 1-1.5 1.5H13a1.5 1.5 0 0 1-1.5-1.5v-11Z" />}</svg></button>
        <button aria-controls="nx-tour-dialog" aria-expanded={tourStep !== null} aria-haspopup="dialog" className="nx-welcome__tour-top" onClick={() => setTourStep(0)} ref={tourTriggerButton} type="button">
          <span aria-hidden="true" className="nx-welcome__tour-play">▶</span> Tour guiado
        </button>
      </header>

      <section aria-label="Bienvenida a Nexora" className="nx-welcome__content" id="nx-welcome-content">
        <div className="nx-welcome__hero">
          <div aria-hidden="true" className="nx-welcome__halo" />
          <img alt="Globo conectado con personas de distintas partes del mundo" className="nx-welcome__globe" height="320" src="/nexora-globe.png" width="320" />
          <div aria-hidden="true" className={`nx-currency-lanes${currencyMotionPaused ? ' is-paused' : ''}`}>
            <div className="nx-currency-lane nx-currency-lane--right">
              {Array.from({ length: 18 }, (_, item) => {
                const currency = currencyExamples[item % currencyExamples.length]
                return <span className="nx-currency-chip" key={`top-${item}`}><strong>{currency.amount}</strong><CountryFlag country={currency.country} label={currency.label} /></span>
              })}
            </div>
            <div className="nx-currency-lane nx-currency-lane--left">
              {Array.from({ length: 18 }, (_, item) => {
                const currency = currencyExamples[(item + 4) % currencyExamples.length]
                return <span className="nx-currency-chip" key={`bottom-${item}`}><strong>{currency.amount}</strong><CountryFlag country={currency.country} label={currency.label} /></span>
              })}
            </div>
          </div>
          <span aria-hidden="true" className="nx-welcome__spark nx-welcome__spark--one">✦</span>
          <span aria-hidden="true" className="nx-welcome__spark nx-welcome__spark--two">✧</span>
        </div>

        <div className="nx-welcome__copy">
          <h1 className="nx-welcome__title nx-tour-target" data-tour="headline" data-tour-active={isTourTarget('headline') || undefined}>Accede a tu cuenta</h1>
        </div>

        <div className="nx-login-panel">
        <form className="nx-welcome__login-form" onSubmit={(event) => void submitLogin(event)}>
          <div className={`nx-tour-target${isTourTarget('document') ? ' is-tour-active' : ''}`} data-tour="document"><FlowField autoComplete="username" hint="La cédula debe tener entre 6 y 10 números, sin puntos." hintTooltip inputMode="numeric" label="Número de cédula" leadingIcon={<IdCardIcon />} maxLength={10} name="documentNumber" onChange={(event) => setDocumentNumber(normalizeDocument(event.currentTarget.value))} pattern="[0-9]{6,10}" placeholder="Escribe tu cédula" required trailingAdornment={<span className={`nx-tour-target${isTourTarget('voice') ? ' is-tour-active' : ''}`} data-tour="voice"><DocumentVoiceInput compact onTranscript={setDocumentNumber} /></span>} value={documentNumber} /></div>
          <div className={`nx-tour-target${isTourTarget('pin') ? ' is-tour-active' : ''}`} data-tour="pin">
            <div className="nx-field">
              <div className="nx-field__label-row"><label className="nx-field__label" htmlFor="welcome-pin">Código de acceso (PIN)</label><FlowHintTooltip align="end" hint="Tu PIN debe tener cuatro números." id="welcome-pin-tooltip" label="Código de acceso (PIN)" /></div>
              <span className="nx-pin-entry">
                <span aria-hidden="true" className="nx-pin-entry__slots">{Array.from({ length: 4 }, (_, index) => <span className={pin[index] ? 'is-filled' : ''} key={index}>{pin[index] ? (showPin ? pin[index] : '•') : '•'}</span>)}</span>
                <input aria-describedby="welcome-pin-hint" aria-label="Código de acceso, PIN de 4 números" autoComplete="current-password" className="nx-pin-entry__input" id="welcome-pin" inputMode="numeric" maxLength={4} name="pin" onChange={(event) => setPin(event.currentTarget.value.replace(/\D/g, '').slice(0, 4))} pattern="[0-9]{4}" required type={showPin ? 'text' : 'password'} value={pin} />
                <button aria-label={showPin ? 'Ocultar PIN' : 'Mostrar PIN'} className="nx-pin-entry__toggle" onClick={() => setShowPin((visible) => !visible)} type="button"><svg aria-hidden="true" fill="none" viewBox="0 0 24 24">{showPin ? <><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.8"/></> : <><path d="m3 3 18 18M10.6 6.2A10.9 10.9 0 0 1 12 6c6.4 0 10 6 10 6a16 16 0 0 1-3 3.7M6.2 6.2C3.5 7.8 2 12 2 12s3.6 6 10 6c1 0 1.9-.2 2.7-.4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8"/></>}</svg></button>
              </span>
              <span className="nx-visually-hidden" id="welcome-pin-hint">Tu PIN debe tener cuatro números.</span>
            </div>
            <div className="nx-pin-help-anchor">
              <button aria-controls="welcome-pin-help" aria-expanded={showPinHelp} aria-haspopup="dialog" className="nx-forgot-code" onClick={() => setShowPinHelp((visible) => !visible)} type="button">¿Olvidaste tu código?</button>
              {showPinHelp && <aside aria-labelledby="welcome-pin-help-title" className="nx-pin-help" id="welcome-pin-help" role="dialog">
                <div className="nx-pin-help__header"><strong id="welcome-pin-help-title">Ayuda con tu PIN</strong><button aria-label="Cerrar ayuda" onClick={() => setShowPinHelp(false)} type="button">×</button></div>
                <p>En esta cuenta de prueba no se puede recuperar el PIN. Puedes crear una cuenta nueva con otra cédula ficticia.</p>
              </aside>}
            </div>
          </div>
          {loginError && <FormError>{loginError}</FormError>}
          <div className={`nx-tour-target${isTourTarget('signin') ? ' is-tour-active' : ''}`} data-tour="signin"><FlowButton disabled={isSubmitting} type="submit">{isSubmitting ? 'Ingresando…' : 'Iniciar sesión'}</FlowButton></div>
        </form>
        <div className={`nx-tour-target${isTourTarget('register') ? ' is-tour-active' : ''}`} data-tour="register"><FlowButton className="nx-welcome__register" onClick={onRegister} type="button" variant="secondary">Crear mi cuenta</FlowButton></div>
        </div>
        <p className="nx-form-note nx-welcome-note">Demo · Sin dinero real</p>
      </section>
      {tourStep !== null && (
        <div className="nx-tour-backdrop" onClick={closeTour}>
          <section aria-describedby="nx-tour-description" aria-labelledby="nx-tour-title" aria-modal="true" className="nx-tour-card" id="nx-tour-dialog" onClick={(event) => event.stopPropagation()} role="dialog">
            <button aria-label="Cerrar recorrido" className="nx-tour-close" onClick={closeTour} ref={tourCloseButton} type="button">×</button>
            <p className="nx-flow__eyebrow">TOUR GUIADO · PASO {tourStep + 1} DE {tour.length}</p>
            <h2 id="nx-tour-title">{tour[tourStep].title}</h2>
            <p id="nx-tour-description">{tour[tourStep].body}</p>
            <div aria-label={`Paso ${tourStep + 1} de ${tour.length}`} className="nx-tour-progress">
              {tour.map((item, index) => <span aria-current={tourStep === index ? 'step' : undefined} key={item.title} />)}
            </div>
            <div className="nx-tour-actions">
              {tourStep > 0 && <button className="nx-tour-back" onClick={() => setTourStep((step) => step === null ? 0 : step - 1)} type="button">Atrás</button>}
              <FlowButton onClick={() => tourStep === tour.length - 1 ? closeTour() : setTourStep((step) => step === null ? 0 : step + 1)} type="button">{tourStep === tour.length - 1 ? 'Entendido' : 'Siguiente'}</FlowButton>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
