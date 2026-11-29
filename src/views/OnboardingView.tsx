import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type {
  AccessibilityPreferences,
  Account,
  CountryCode,
  CurrencyCode,
  FinancialInterest,
  OnboardingInput,
} from '../features/auth/models'
import { useAuth } from '../context/AuthContext'
import { FlowButton, FlowPage, FormError, TourSpotlight } from '../components/flow/FlowPrimitives'
import { getErrorMessage } from '../utils/errors'

interface OnboardingViewProps {
  readonly onComplete: (account: Account) => void
}

const REGIONS: readonly { readonly code: CountryCode; readonly name: string; readonly currency: CurrencyCode }[] = [
  { code: 'AR', name: 'Argentina', currency: 'ARS' },
  { code: 'BR', name: 'Brasil', currency: 'BRL' },
  { code: 'CL', name: 'Chile', currency: 'CLP' },
  { code: 'CO', name: 'Colombia', currency: 'COP' },
  { code: 'ES', name: 'España', currency: 'EUR' },
  { code: 'MX', name: 'México', currency: 'MXN' },
  { code: 'PE', name: 'Perú', currency: 'PEN' },
  { code: 'US', name: 'Estados Unidos', currency: 'USD' },
]

const INTERESTS: readonly { readonly id: FinancialInterest; readonly title: string; readonly description: string }[] = [
  { id: 'send_money', title: 'Enviar dinero', description: 'Mover dinero entre personas.' },
  { id: 'receive_payments', title: 'Recibir pagos', description: 'Recibir pagos de forma simple.' },
  { id: 'save', title: 'Ahorrar', description: 'Organizar metas de ahorro.' },
  { id: 'travel', title: 'Viajar', description: 'Prepararte para viajar.' },
  { id: 'support_family', title: 'Apoyar a mi familia', description: 'Acompañar a personas cercanas.' },
  { id: 'learn', title: 'Aprender', description: 'Entender mejor tus finanzas.' },
  { id: 'international_income', title: 'Ingresos internacionales', description: 'Registrar ingresos del exterior.' },
]

const DEFAULT_ACCESSIBILITY: AccessibilityPreferences = {
  experience: 'essential',
  textSize: 'normal',
  highContrast: false,
  simpleExplanations: true,
  reducedMotion: false,
}

const ONBOARDING_TOURS = {
  1: [
    { target: 'country', title: 'Elige tu país', body: 'Selecciona dónde vives. Nexora ajustará la moneda principal automáticamente.' },
    { target: 'currency', title: 'Revisa tu moneda', body: 'Puedes cambiar la moneda que usarás para ver tus movimientos.' },
    { target: 'language', title: 'Elige el idioma', body: 'Selecciona el idioma que te resulte más cómodo.' },
  ],
  2: [
    { target: 'interests', title: 'Elige lo que te interesa', body: 'Toca una o varias opciones para personalizar lo que verás en Nexora.' },
    { target: 'skip-interests', title: 'Puedes elegir después', body: 'Si prefieres, omite este paso. Podrás cambiar tus intereses más adelante.' },
  ],
  3: [
    { target: 'experience', title: 'Elige tu experiencia', body: 'Selecciona el nivel de detalle que prefieres para usar Nexora.' },
    { target: 'text-size', title: 'Ajusta el tamaño', body: 'Puedes elegir texto estándar, grande o muy grande.' },
    { target: 'preferences', title: 'Configura la ayuda', body: 'Activa el contraste alto, las explicaciones sencillas o reduce las animaciones.' },
  ],
} as const

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const { completeOnboarding, getOnboardingProgress, saveOnboardingProgress } = useAuth()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [countryCode, setCountryCode] = useState<CountryCode>('CO')
  const [primaryCurrency, setPrimaryCurrency] = useState<CurrencyCode>('COP')
  const [language, setLanguage] = useState<OnboardingInput['language']>('es')
  const [interests, setInterests] = useState<FinancialInterest[]>([])
  const [accessibility, setAccessibility] = useState<AccessibilityPreferences>(DEFAULT_ACCESSIBILITY)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [tourIndex, setTourIndex] = useState<number | null>(null)
  const tourButtonRef = useRef<HTMLButtonElement>(null)
  const tourCloseRef = useRef<HTMLButtonElement>(null)
  const tour = ONBOARDING_TOURS[step]
  const closeTour = useCallback(() => {
    setTourIndex(null)
    window.requestAnimationFrame(() => tourButtonRef.current?.focus())
  }, [])

  useEffect(() => {
    if (tourIndex === null) return
    tourCloseRef.current?.focus()
    const activeTarget = document.querySelector<HTMLElement>(`[data-onboarding-tour="${tour[tourIndex]?.target ?? ''}"]`)
    activeTarget?.classList.add('nx-tour-target', 'is-tour-active')
    activeTarget?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    function handleTourKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeTour()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = document.querySelector<HTMLElement>('#onboarding-tour-dialog')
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
    return () => {
      activeTarget?.classList.remove('nx-tour-target', 'is-tour-active')
      document.removeEventListener('keydown', handleTourKey)
    }
  }, [closeTour, step, tour, tourIndex])

  useEffect(() => {
    try {
      const progress = getOnboardingProgress()
      const preferences = progress.preferences
      setStep(progress.currentStep)
      if (preferences.countryCode) setCountryCode(preferences.countryCode)
      if (preferences.primaryCurrency) setPrimaryCurrency(preferences.primaryCurrency)
      if (preferences.language) setLanguage(preferences.language)
      if (preferences.financialInterests) setInterests([...preferences.financialInterests])
      if (preferences.accessibility) setAccessibility({ ...DEFAULT_ACCESSIBILITY, ...preferences.accessibility })
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo recuperar el progreso de configuración.'))
    }
  }, [getOnboardingProgress])

  function chooseCountry(value: string) {
    const region = REGIONS.find((item) => item.code === value)
    if (!region) return
    setCountryCode(region.code)
    setPrimaryCurrency(region.currency)
  }

  function toggleInterest(value: FinancialInterest) {
    setInterests((current) => current.includes(value)
      ? current.filter((interest) => interest !== value)
      : [...current, value])
  }

  async function saveStep(nextStep: 2 | 3, preferences: Partial<OnboardingInput>) {
    setError(null)
    setIsSubmitting(true)
    try {
      saveOnboardingProgress({ currentStep: nextStep, preferences })
      setStep(nextStep)
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo guardar este paso. Inténtalo de nuevo.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      const input: OnboardingInput = {
        countryCode,
        primaryCurrency,
        language,
        financialInterests: interests,
        accessibility,
      }
      saveOnboardingProgress({ currentStep: 3, preferences: input })
      onComplete(completeOnboarding(input))
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo activar la cuenta de prueba.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const titles = {
    1: { title: '¿Dónde estás?', description: 'Configura tu país, moneda e idioma.' },
    2: { title: '¿Qué te interesa?', description: 'Elige los temas que te gustaría explorar.' },
    3: { title: 'Ajusta Nexora a ti', description: 'Elige cómo te resulta más fácil leer y usar la app.' },
  } as const
  const current = titles[step]
  return (
    <FlowPage accessibilityOverride={accessibility} brandMark className="nx-flow--onboarding" progress={{ current: step, total: 3, label: 'Progreso de configuración' }} title={current.title} description={step === 3 && accessibility.simpleExplanations ? 'Elige cómo quieres leer y usar Nexora.' : current.description} topAction={<button aria-controls="onboarding-tour-dialog" aria-expanded={tourIndex !== null} aria-haspopup="dialog" className="nx-guide-button" onClick={() => setTourIndex(0)} ref={tourButtonRef} type="button"><span aria-hidden="true">▶</span>Tour guiado</button>}>
      <div className="nx-stepper nx-onboarding-stepper" aria-label={`Paso ${step} de 3`}>
        {[1, 2, 3].map((item) => (
          <span className={`nx-stepper__step${item <= step ? ' is-active' : ''}`} key={item}>
            <span className="nx-stepper__number">{item}</span>
            <small>{item === 1 ? 'Región' : item === 2 ? 'Intereses' : 'Preferencias'}</small>
          </span>
        ))}
      </div>
      <form className="nx-form nx-onboarding-form" data-step={step} onSubmit={(event) => void activate(event)}>
        {step === 1 && (
          <>
            <label className="nx-field" data-onboarding-tour="country">
              <span className="nx-field__label">País o región</span>
              <select className="nx-field__input" onChange={(event) => chooseCountry(event.currentTarget.value)} value={countryCode}>
                {REGIONS.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
              </select>
            </label>
            <label className="nx-field" data-onboarding-tour="currency">
              <span className="nx-field__label">Moneda principal</span>
              <select className="nx-field__input" onChange={(event) => setPrimaryCurrency(event.currentTarget.value as CurrencyCode)} value={primaryCurrency}>
                {REGIONS.map((region) => <option key={region.currency} value={region.currency}>{region.currency}</option>)}
              </select>
            </label>
            <label className="nx-field" data-onboarding-tour="language">
              <span className="nx-field__label">Idioma</span>
              <select className="nx-field__input" onChange={(event) => setLanguage(event.currentTarget.value as OnboardingInput['language'])} value={language}>
                <option value="es">Español</option>
                <option value="en">English</option>
                <option value="pt">Português</option>
              </select>
            </label>
            {error && <FormError>{error}</FormError>}
            <FlowButton disabled={isSubmitting} onClick={() => void saveStep(2, { countryCode, primaryCurrency, language })} type="button">Continuar</FlowButton>
          </>
        )}
        {step === 2 && (
          <>
            <fieldset className="nx-interest-grid" data-onboarding-tour="interests">
              <legend className="nx-field__label">Puedes elegir varias opciones</legend>
              {INTERESTS.map((option) => (
                <label className="nx-interest" key={option.id}>
                  <input checked={interests.includes(option.id)} onChange={() => toggleInterest(option.id)} type="checkbox" />
                  <span><strong>{option.title}</strong><small>{option.description}</small></span>
                </label>
              ))}
            </fieldset>
            {error && <FormError>{error}</FormError>}
            <div className="nx-form-actions">
              <FlowButton onClick={() => setStep(1)} type="button" variant="secondary">Atrás</FlowButton>
              <FlowButton disabled={isSubmitting} onClick={() => void saveStep(3, { financialInterests: interests })} type="button">Continuar</FlowButton>
            </div>
            <button className="nx-link nx-link--center" data-onboarding-tour="skip-interests" disabled={isSubmitting} onClick={() => {
              setInterests([])
              void saveStep(3, { financialInterests: [] })
            }} type="button">Omitir por ahora</button>
          </>
        )}
        {step === 3 && (
          <>
            <fieldset className="nx-choice-group" data-onboarding-tour="experience">
              <legend className="nx-field__label">¿Cómo prefieres usar Nexora?</legend>
              {([
                ['essential', 'Esencial', 'Quiero una experiencia sencilla.'],
                ['advanced', 'Avanzada', 'Prefiero ver más detalle.'],
                ['assisted', 'Acompañada', 'Quiero explicaciones paso a paso.'],
              ] as const).map(([value, title, description]) => (
                <label className={`nx-radio-card${accessibility.experience === value ? ' is-selected' : ''}`} key={value}>
                  <input checked={accessibility.experience === value} name="experience" onChange={() => setAccessibility((currentValue) => ({ ...currentValue, experience: value }))} type="radio" />
                  <span><strong>{title}</strong><small>{description}</small></span>
                </label>
              ))}
            </fieldset>
            <section aria-label="Ajustes de accesibilidad" className="nx-accessibility-panel" data-onboarding-tour="preferences">
              <fieldset className="nx-contrast-control">
                <legend>Contraste de pantalla</legend>
                <p>Elige la opción que te ayude a leer mejor.</p>
                <div className="nx-contrast-options">
                  {([false, true] as const).map((highContrast) => (
                    <label className={`nx-contrast-option${accessibility.highContrast === highContrast ? ' is-selected' : ''}`} key={String(highContrast)}>
                      <input checked={accessibility.highContrast === highContrast} name="contrast" onChange={() => setAccessibility((currentValue) => ({ ...currentValue, highContrast }))} type="radio" />
                      <span aria-hidden="true" className={`nx-contrast-disc${highContrast ? ' nx-contrast-disc--high' : ''}`} />
                      <span>{highContrast ? 'Alto' : 'Normal'}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="nx-text-size-control" data-onboarding-tour="text-size">
                <label htmlFor="onboarding-text-size"><strong>Tamaño del texto</strong><small>Desliza para ajustar la lectura.</small></label>
                <div className="nx-text-size-slider">
                  <span aria-hidden="true" className="nx-text-size-slider__small">A−</span>
                  <input aria-label="Tamaño del texto" id="onboarding-text-size" max="2" min="0" onChange={(event) => {
                    const sizes = ['normal', 'large', 'largest'] as const
                    const textSize = sizes[Number(event.currentTarget.value)] ?? 'normal'
                    setAccessibility((currentValue) => ({ ...currentValue, textSize }))
                  }} step="1" type="range" value={['normal', 'large', 'largest'].indexOf(accessibility.textSize)} />
                  <span aria-hidden="true" className="nx-text-size-slider__large">A+</span>
                </div>
                <p aria-live="polite" className={`nx-text-size-preview nx-text-size-preview--${accessibility.textSize}`}>Tu saldo y tus movimientos están aquí.</p>
              </div>
              <label className="nx-preference-switch"><span><strong>Explicaciones sencillas</strong><small>Usar palabras más directas.</small></span><input checked={accessibility.simpleExplanations} onChange={(event) => {
                const simpleExplanations = event.currentTarget.checked
                setAccessibility((currentValue) => ({ ...currentValue, simpleExplanations }))
              }} type="checkbox" /></label>
              <label className="nx-preference-switch"><span><strong>Reducir movimiento</strong><small>Usar menos animaciones en pantalla.</small></span><input checked={accessibility.reducedMotion} onChange={(event) => {
                const reducedMotion = event.currentTarget.checked
                setAccessibility((currentValue) => ({ ...currentValue, reducedMotion }))
              }} type="checkbox" /></label>
            </section>
            <p className="nx-form-note">Vista de demostración: en una app móvil, algunas preferencias pueden depender de los ajustes del teléfono.</p>
            {error && <FormError>{error}</FormError>}
            <div className="nx-form-actions">
              <FlowButton onClick={() => setStep(2)} type="button" variant="secondary">Atrás</FlowButton>
              <FlowButton disabled={isSubmitting} type="submit">{isSubmitting ? 'Activando…' : 'Activar mi cuenta'}</FlowButton>
            </div>
          </>
        )}
      </form>
      <p className="nx-form-note">El avance se conserva solo en memoria durante esta sesión.</p>
      {tourIndex !== null && <div className="nx-tour-backdrop" onClick={closeTour}>
        <TourSpotlight selector={`[data-onboarding-tour="${tour[tourIndex].target}"]`} />
        <section aria-describedby="onboarding-tour-description" aria-labelledby="onboarding-tour-title" aria-modal="true" className="nx-tour-card" id="onboarding-tour-dialog" onClick={(event) => event.stopPropagation()} role="dialog">
          <button aria-label="Cerrar recorrido" className="nx-tour-close" onClick={closeTour} ref={tourCloseRef} type="button">×</button>
          <p className="nx-flow__eyebrow">TOUR GUIADO · PASO {tourIndex + 1} DE {tour.length}</p>
          <h2 id="onboarding-tour-title">{tour[tourIndex].title}</h2>
          <p id="onboarding-tour-description">{tour[tourIndex].body}</p>
          <div aria-label={`Paso ${tourIndex + 1} de ${tour.length}`} className="nx-tour-progress">{tour.map((item, index) => <span aria-current={tourIndex === index ? 'step' : undefined} key={item.target} />)}</div>
          <div className="nx-tour-actions">
            {tourIndex > 0 && <button className="nx-tour-back" onClick={() => setTourIndex((index) => index === null ? 0 : index - 1)} type="button">Atrás</button>}
            <FlowButton onClick={() => tourIndex === tour.length - 1 ? closeTour() : setTourIndex((index) => index === null ? 0 : index + 1)} type="button">{tourIndex === tour.length - 1 ? 'Terminar' : 'Siguiente'}</FlowButton>
          </div>
        </section>
      </div>}
    </FlowPage>
  )
}
