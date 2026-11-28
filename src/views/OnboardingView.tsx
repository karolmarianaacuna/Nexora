import { useEffect, useState, type FormEvent } from 'react'
import type {
  AccessibilityPreferences,
  Account,
  CountryCode,
  CurrencyCode,
  FinancialInterest,
  OnboardingInput,
} from '../features/auth/models'
import { useAuth } from '../context/AuthContext'
import { FlowButton, FlowPage, FormError } from '../components/flow/FlowPrimitives'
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
    3: { title: 'A tu manera.', description: 'Ajusta algunas preferencias de lectura y experiencia.' },
  } as const
  const current = titles[step]
  const hero = step === 1 ? 'wallet' : step === 2 ? 'passport' : 'success'

  return (
    <FlowPage eyebrow={`Configuración · Paso ${step} de 3`} title={current.title} description={current.description} hero={hero}>
      <div className="nx-stepper" aria-label={`Paso ${step} de 3`}>
        {[1, 2, 3].map((item) => (
          <span className={`nx-stepper__step${item <= step ? ' is-active' : ''}`} key={item}>
            <span className="nx-stepper__number">{item}</span>
            <small>{item === 1 ? 'Región' : item === 2 ? 'Intereses' : 'Preferencias'}</small>
          </span>
        ))}
      </div>
      <form className="nx-form nx-onboarding-form" onSubmit={(event) => void activate(event)}>
        {step === 1 && (
          <>
            <label className="nx-field">
              <span className="nx-field__label">País o región</span>
              <select className="nx-field__input" onChange={(event) => chooseCountry(event.currentTarget.value)} value={countryCode}>
                {REGIONS.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
              </select>
            </label>
            <label className="nx-field">
              <span className="nx-field__label">Moneda principal</span>
              <select className="nx-field__input" onChange={(event) => setPrimaryCurrency(event.currentTarget.value as CurrencyCode)} value={primaryCurrency}>
                {REGIONS.map((region) => <option key={region.currency} value={region.currency}>{region.currency}</option>)}
              </select>
            </label>
            <label className="nx-field">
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
            <fieldset className="nx-interest-grid">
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
            <button className="nx-link nx-link--center" disabled={isSubmitting} onClick={() => {
              setInterests([])
              void saveStep(3, { financialInterests: [] })
            }} type="button">Omitir por ahora</button>
          </>
        )}
        {step === 3 && (
          <>
            <fieldset className="nx-choice-group">
              <legend className="nx-field__label">Mi experiencia</legend>
              {([
                ['essential', 'Esencial', 'Quiero una experiencia sencilla.'],
                ['advanced', 'Avanzada', 'Prefiero ver más detalle.'],
                ['assisted', 'Acompañada', 'Quiero explicaciones paso a paso.'],
              ] as const).map(([value, title, description]) => (
                <label className="nx-radio-card" key={value}>
                  <input checked={accessibility.experience === value} name="experience" onChange={() => setAccessibility((currentValue) => ({ ...currentValue, experience: value }))} type="radio" />
                  <span><strong>{title}</strong><small>{description}</small></span>
                </label>
              ))}
            </fieldset>
            <label className="nx-field">
              <span className="nx-field__label">Tamaño de texto</span>
              <select className="nx-field__input" onChange={(event) => setAccessibility((currentValue) => ({ ...currentValue, textSize: event.currentTarget.value as AccessibilityPreferences['textSize'] }))} value={accessibility.textSize}>
                <option value="normal">Estándar</option>
                <option value="large">Grande</option>
                <option value="largest">Muy grande</option>
              </select>
            </label>
            <label className="nx-toggle"><span><strong>Alto contraste</strong><small>Preferencia de visualización.</small></span><input checked={accessibility.highContrast} onChange={(event) => setAccessibility((currentValue) => ({ ...currentValue, highContrast: event.currentTarget.checked }))} type="checkbox" /></label>
            <label className="nx-toggle"><span><strong>Explicaciones sencillas</strong><small>Usar lenguaje más directo.</small></span><input checked={accessibility.simpleExplanations} onChange={(event) => setAccessibility((currentValue) => ({ ...currentValue, simpleExplanations: event.currentTarget.checked }))} type="checkbox" /></label>
            <label className="nx-toggle"><span><strong>Reducir animaciones</strong><small>Respeta también el ajuste de tu dispositivo.</small></span><input checked={accessibility.reducedMotion} onChange={(event) => setAccessibility((currentValue) => ({ ...currentValue, reducedMotion: event.currentTarget.checked }))} type="checkbox" /></label>
            <p className="nx-form-note">La asistencia por voz no está disponible en esta versión.</p>
            {error && <FormError>{error}</FormError>}
            <div className="nx-form-actions">
              <FlowButton onClick={() => setStep(2)} type="button" variant="secondary">Atrás</FlowButton>
              <FlowButton disabled={isSubmitting} type="submit">{isSubmitting ? 'Activando…' : 'Activar mi cuenta'}</FlowButton>
            </div>
          </>
        )}
      </form>
      <p className="nx-form-note">El avance se conserva solo en memoria durante esta sesión.</p>
    </FlowPage>
  )
}
