import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { Account } from '../features/auth/models'
import { useAuth } from '../context/AuthContext'
import { DocumentVoiceInput } from '../components/flow/DocumentVoiceInput'
import { FlowButton, FlowField, FlowPage, FormError, TourSpotlight } from '../components/flow/FlowPrimitives'
import { createDemoCredentials, normalizeDocument } from './demoCredentials'
import { getErrorMessage } from '../utils/errors'

function GuideButton({ expanded, onClick, controls, label, buttonRef }: { readonly expanded: boolean; readonly onClick: () => void; readonly controls: string; readonly label: string; readonly buttonRef: React.Ref<HTMLButtonElement> }) {
  return <button aria-controls={controls} aria-expanded={expanded} aria-haspopup="dialog" className="nx-guide-button" onClick={onClick} ref={buttonRef} type="button"><span aria-hidden="true">▶</span>{label}</button>
}

function RegisterFieldIcon({ kind }: { readonly kind: 'person' | 'document' | 'mail' }) {
  const paths = {
    person: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20v-1.5a7 7 0 0 1 14 0V20z" /></>,
    document: <><rect x="3.5" y="5" width="17" height="14" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M6.5 15a3 3 0 0 1 5 0M14 9h4M14 12h4M14 15h3" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  }
  return <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="20">{paths[kind]}</svg>
}

const registrationTours = {
  1: [
    { target: 'names', title: 'Tus nombres y apellidos', body: 'Escribe tu nombre y apellido tal como quieres que aparezcan en tu cuenta.' },
    { target: 'document', title: 'Tu número de cédula', body: 'Escribe entre 6 y 10 números, sin puntos.' },
    { target: 'voice', title: 'Dicta tu cédula', body: 'Si lo prefieres, toca el micrófono y di los números despacio. Podrás escucharlos y confirmarlos antes de usarlos.' },
    { target: 'email', title: 'Correo de prueba', body: 'Escribe un correo terminado en @example.test. Es ficticio; no enviaremos mensajes.' },
    { target: 'continue', title: 'Sigue al paso del PIN', body: 'Cuando completes los datos, toca Continuar para crear tu código personal.' },
  ],
  2: [
    { target: 'pin', title: 'Crea tu PIN', body: 'Elige cuatro números que puedas recordar. Este será tu código para entrar.' },
    { target: 'pin-visibility', title: 'Revisa los números', body: 'Puedes mostrar u ocultar el PIN para comprobar que lo escribiste bien.' },
    { target: 'terms', title: 'Confirma las condiciones', body: 'Marca esta casilla para aceptar las condiciones de esta cuenta de prueba.' },
    { target: 'create', title: 'Crea tu cuenta', body: 'Cuando ambos PIN coincidan y la casilla esté marcada, toca Crear cuenta.' },
  ],
} as const

interface RegisterViewProps {
  readonly onBack: () => void
  readonly onLogin: () => void
  readonly onRegistered: (account: Account) => void
}

export function RegisterView({ onBack, onLogin, onRegistered }: RegisterViewProps) {
  const { register } = useAuth()
  const [step, setStep] = useState<1 | 2>(1)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [documentNumber, setDocumentNumber] = useState('')
  const [email, setEmail] = useState('')
  const [pin, setPin] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [tourStep, setTourStep] = useState<number | null>(null)
  const tourTriggerButton = useRef<HTMLButtonElement>(null)
  const tourCloseButton = useRef<HTMLButtonElement>(null)
  const activeTour = registrationTours[step]
  const isTourTarget = (target: string) => tourStep !== null && activeTour[tourStep]?.target === target
  const closeTour = useCallback(() => {
    setTourStep(null)
    window.requestAnimationFrame(() => tourTriggerButton.current?.focus())
  }, [])
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const pinsMatch = pin === confirmation

  useEffect(() => {
    if (tourStep === null) return
    tourCloseButton.current?.focus()
    const target = document.querySelector<HTMLElement>(`[data-tour="${activeTour[tourStep]?.target ?? ''}"]`)
    target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    function handleTourKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeTour()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = document.querySelector<HTMLElement>('#register-tour-dialog')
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
  }, [activeTour, closeTour, tourStep])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (step === 1) {
      if (firstName.trim().length < 2 || lastName.trim().length < 2 || documentNumber.length < 6) {
        setError('Revisa tus nombres, apellidos y número de cédula para continuar.')
        return
      }
      setStep(2)
      return
    }
    if (!pinsMatch || pin.length !== 4) {
      setError('Crea y confirma un PIN de 4 números.')
      return
    }
    if (!accepted) {
      setError('Acepta las condiciones para continuar.')
      return
    }
    setIsSubmitting(true)
    try {
      const credentials = createDemoCredentials(documentNumber, pin)
      onRegistered(await register({ firstName, lastName, alias: credentials.alias, email, password: credentials.password }))
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo crear tu cuenta. Revisa los datos e inténtalo de nuevo.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <FlowPage back={step === 1 ? onBack : () => { setError(null); setStep(1); setTourStep(null) }} brandMark progress={{ current: step, total: 2, label: 'Progreso de creación de cuenta' }} title={step === 1 ? 'Crear tu cuenta' : 'Crea tu PIN'} description={step === 1 ? 'Tus datos, paso a paso.' : 'Lo usarás con tu cédula para ingresar.'} topAction={<GuideButton buttonRef={tourTriggerButton} controls="register-tour-dialog" expanded={tourStep !== null} label="Tour guiado" onClick={() => setTourStep(0)} />}>
      <div className="nx-stepper nx-stepper--two nx-register-stepper" aria-label={`Paso ${step} de 2`}>
        {[1, 2].map((item) => <span aria-current={item === step ? 'step' : undefined} className={`nx-stepper__step${item === step ? ' is-active' : item < step ? ' is-complete' : ''}`} key={item}><span className="nx-stepper__number">{item}</span><small>{item === 1 ? 'Tus datos' : 'Tu PIN'}</small></span>)}
      </div>
      <form className={`nx-form nx-register-form${step === 2 ? ' nx-register-form--pin' : ''}`} onSubmit={(event) => void submit(event)}>
        {step === 1 ? <>
          <div className={`nx-tour-target${isTourTarget('names') ? ' is-tour-active' : ''}`} data-tour="names"><FlowField autoComplete="given-name" hint="Escribe tus nombres como quieres que aparezcan en tu cuenta." hintTooltip label="Nombres" leadingIcon={<RegisterFieldIcon kind="person" />} maxLength={50} name="firstName" onChange={(event) => setFirstName(event.currentTarget.value)} placeholder="Escribe tus nombres" required value={firstName} /><FlowField autoComplete="family-name" hint="Escribe tus apellidos como quieres que aparezcan en tu cuenta." hintTooltip label="Apellidos" leadingIcon={<RegisterFieldIcon kind="person" />} maxLength={50} name="lastName" onChange={(event) => setLastName(event.currentTarget.value)} placeholder="Escribe tus apellidos" required value={lastName} /></div>
          <div className={`nx-tour-target${isTourTarget('document') ? ' is-tour-active' : ''}`} data-tour="document"><FlowField autoComplete="off" hint="La cédula debe tener entre 6 y 10 números, sin puntos." hintTooltip inputMode="numeric" label="Número de cédula" leadingIcon={<RegisterFieldIcon kind="document" />} maxLength={10} name="documentNumber" onChange={(event) => setDocumentNumber(normalizeDocument(event.currentTarget.value))} pattern="[0-9]{6,10}" placeholder="Ej. 1023456789" required value={documentNumber} /></div>
          <div className={`nx-tour-target${isTourTarget('voice') ? ' is-tour-active' : ''}`} data-tour="voice"><DocumentVoiceInput onTranscript={setDocumentNumber} /></div>
          <div className={`nx-tour-target${isTourTarget('email') ? ' is-tour-active' : ''}`} data-tour="email"><FlowField autoComplete="email" hint="Usa un correo ficticio terminado en @example.test. No enviaremos mensajes." hintTooltip label="Correo electrónico" leadingIcon={<RegisterFieldIcon kind="mail" />} name="email" onChange={(event) => setEmail(event.currentTarget.value)} placeholder="nombre@example.test" required spellCheck={false} type="email" value={email} /></div>
          {error && <FormError>{error}</FormError>}
          <div className={`nx-tour-target${isTourTarget('continue') ? ' is-tour-active' : ''}`} data-tour="continue"><FlowButton className="nx-register-continue" type="submit">Continuar</FlowButton></div>
        </> : <>
          <div className={`nx-tour-target${isTourTarget('pin') ? ' is-tour-active' : ''}`} data-tour="pin"><FlowField autoComplete="new-password" hint="Elige una combinación de 4 números que recuerdes." hintAlign="end" hintTooltip label="Crea un PIN de 4 números" maxLength={4} name="pin" onChange={(event) => setPin(event.currentTarget.value.replace(/\D/g, '').slice(0, 4))} pattern="[0-9]{4}" required type={showPin ? 'text' : 'password'} value={pin} /><FlowField autoComplete="new-password" inputMode="numeric" label="Confirma tu PIN" maxLength={4} name="confirmation" onChange={(event) => setConfirmation(event.currentTarget.value.replace(/\D/g, '').slice(0, 4))} pattern="[0-9]{4}" required type={showPin ? 'text' : 'password'} value={confirmation} /></div>
          <div className={`nx-tour-target${isTourTarget('pin-visibility') ? ' is-tour-active' : ''}`} data-tour="pin-visibility"><button aria-label={showPin ? 'Ocultar PIN' : 'Mostrar PIN'} className="nx-link nx-password-toggle" onClick={() => setShowPin((visible) => !visible)} type="button">{showPin ? 'Ocultar PIN' : 'Mostrar PIN'}</button></div>
          {confirmation && !pinsMatch && <FormError>Los PIN no coinciden.</FormError>}
          <label className={`nx-check nx-tour-target${isTourTarget('terms') ? ' is-tour-active' : ''}`} data-tour="terms"><input checked={accepted} onChange={(event) => setAccepted(event.currentTarget.checked)} required type="checkbox" /><span>Acepto las condiciones de uso y entiendo que esta cuenta de prueba usa datos ficticios.</span></label>
          <p className="nx-form-note">El PIN se conserva solo en memoria durante esta sesión de prueba.</p>
          {error && <FormError>{error}</FormError>}
          <div className={`nx-tour-target${isTourTarget('create') ? ' is-tour-active' : ''}`} data-tour="create"><FlowButton disabled={isSubmitting || !pinsMatch || pin.length !== 4 || !accepted} type="submit">{isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}</FlowButton></div>
        </>}
      </form>
      <p className="nx-switch-copy">¿Ya tienes cuenta? <button className="nx-link" onClick={onLogin} type="button">Iniciar sesión</button></p>
      {tourStep !== null && <div className="nx-tour-backdrop" onClick={closeTour}>
        <TourSpotlight selector={`[data-tour="${activeTour[tourStep].target}"]`} />
        <section aria-describedby="register-tour-description" aria-labelledby="register-tour-title" aria-modal="true" className="nx-tour-card" id="register-tour-dialog" onClick={(event) => event.stopPropagation()} role="dialog">
          <button aria-label="Cerrar recorrido" className="nx-tour-close" onClick={closeTour} ref={tourCloseButton} type="button">×</button>
          <p className="nx-flow__eyebrow">TOUR GUIADO · PASO {tourStep + 1} DE {activeTour.length}</p>
          <h2 id="register-tour-title">{activeTour[tourStep].title}</h2>
          <p id="register-tour-description">{activeTour[tourStep].body}</p>
          <div aria-label={`Paso ${tourStep + 1} de ${activeTour.length}`} className="nx-tour-progress">{activeTour.map((item, index) => <span aria-current={tourStep === index ? 'step' : undefined} key={item.target} />)}</div>
          <div className="nx-tour-actions">
            {tourStep > 0 && <button className="nx-tour-back" onClick={() => setTourStep((current) => current === null ? 0 : current - 1)} type="button">Atrás</button>}
            <FlowButton onClick={() => tourStep === activeTour.length - 1 ? closeTour() : setTourStep((current) => current === null ? 0 : current + 1)} type="button">{tourStep === activeTour.length - 1 ? 'Terminar' : 'Siguiente'}</FlowButton>
          </div>
        </section>
      </div>}
    </FlowPage>
  )
}
