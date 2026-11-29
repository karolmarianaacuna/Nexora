import { useEffect, useState, type FormEvent } from 'react'
import type { Account, VerificationChallenge } from '../features/auth/models'
import { useAuth } from '../context/AuthContext'
import { FlowButton, FlowField, FlowPage, FormError } from '../components/flow/FlowPrimitives'
import { getErrorMessage } from '../utils/errors'

interface LoginViewProps {
  readonly onBack: () => void
  readonly onLogin: (account: Account) => void
  readonly onRegister: () => void
}

export function LoginView({ onBack, onLogin, onRegister }: LoginViewProps) {
  const { login } = useAuth()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      onLogin(await login(identifier, password))
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo iniciar sesión. Revisa tus datos e inténtalo de nuevo.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <FlowPage back={onBack} eyebrow="Bienvenido de nuevo" title="Tu dinero. Tu mundo." description="Ingresa con tu correo o nombre de usuario y contraseña." hero="card">
      <form className="nx-form" onSubmit={(event) => void submit(event)}>
        <FlowField autoComplete="username" label="Correo o nombre de usuario" name="username" onChange={(event) => setIdentifier(event.currentTarget.value)} placeholder="tu.usuario" required value={identifier} />
        <FlowField autoComplete="current-password" label="Contraseña" name="password" onChange={(event) => setPassword(event.currentTarget.value)} required type={showPassword ? 'text' : 'password'} value={password} />
        <button aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="nx-link nx-password-toggle" onClick={() => setShowPassword((visible) => !visible)} type="button">
          {showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        </button>
        {error && <FormError>{error}</FormError>}
        <FlowButton disabled={isSubmitting} type="submit">{isSubmitting ? 'Ingresando…' : 'Iniciar sesión'}</FlowButton>
      </form>
      <p className="nx-switch-copy">
        ¿Primera vez por aquí?{' '}
        <button className="nx-link" onClick={onRegister} type="button">Crear mi cuenta</button>
      </p>
      <p className="nx-form-note">La recuperación de contraseña todavía no está disponible en esta versión.</p>
    </FlowPage>
  )
}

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
  const [alias, setAlias] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const passwordsMatch = password === confirmation

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!passwordsMatch) {
      setError('Las contraseñas no coinciden.')
      return
    }
    if (!accepted) {
      setError('Acepta las condiciones para continuar.')
      return
    }
    setIsSubmitting(true)
    try {
      onRegistered(await register({ firstName, lastName, alias, email, password }))
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo crear tu cuenta. Revisa los datos e inténtalo de nuevo.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <FlowPage
      back={step === 1 ? onBack : () => {
        setError(null)
        setStep(1)
      }}
      eyebrow={`Crear cuenta · Paso ${step} de 2`}
      title={step === 1 ? 'Empecemos por ti.' : 'Protege tu acceso.'}
      description={step === 1 ? 'Completa tus datos para crear tu identidad Nexora.' : 'Elige una contraseña segura para tu cuenta de prueba.'}
      hero={step === 1 ? 'wallet' : 'success'}
    >
      <div className="nx-stepper nx-stepper--two" aria-label={`Paso ${step} de 2`}>
        {[1, 2].map((item) => (
          <span className={`nx-stepper__step${item <= step ? ' is-active' : ''}`} key={item}>
            <span className="nx-stepper__number">{item}</span>
            <small>{item === 1 ? 'Tus datos' : 'Contraseña'}</small>
          </span>
        ))}
      </div>
      <form className="nx-form" onSubmit={(event) => void submit(event)}>
        {step === 1 ? (
          <>
            <FlowField autoComplete="given-name" label="Nombres" maxLength={50} name="firstName" onChange={(event) => setFirstName(event.currentTarget.value)} required value={firstName} />
            <FlowField autoComplete="family-name" label="Apellidos" maxLength={50} name="lastName" onChange={(event) => setLastName(event.currentTarget.value)} required value={lastName} />
            <FlowField autoComplete="username" label="Nombre de usuario" maxLength={24} name="alias" onChange={(event) => setAlias(event.currentTarget.value)} placeholder="tu.usuario" required value={alias} />
            <FlowField autoComplete="email" label="Correo electrónico" name="email" onChange={(event) => setEmail(event.currentTarget.value)} placeholder="tu.nombre@example.test" required type="email" value={email} />
            {error && <FormError>{error}</FormError>}
            <p className="nx-form-note">El proveedor de prueba acepta correos ficticios terminados en <code>@example.test</code>.</p>
            <FlowButton disabled={firstName.trim().length < 2 || lastName.trim().length < 2 || alias.trim().length < 3 || !email} onClick={() => setStep(2)} type="button">
              Continuar
            </FlowButton>
          </>
        ) : (
          <>
            <FlowField autoComplete="new-password" hint="Mínimo 8 caracteres, con mayúscula, minúscula, número y símbolo." label="Contraseña" maxLength={128} minLength={8} name="password" onChange={(event) => setPassword(event.currentTarget.value)} required type={showPassword ? 'text' : 'password'} value={password} />
            <FlowField autoComplete="new-password" label="Confirmar contraseña" maxLength={128} minLength={8} name="confirmation" onChange={(event) => setConfirmation(event.currentTarget.value)} required type={showPassword ? 'text' : 'password'} value={confirmation} />
            <button aria-label={showPassword ? 'Ocultar contraseñas' : 'Mostrar contraseñas'} className="nx-link nx-password-toggle" onClick={() => setShowPassword((visible) => !visible)} type="button">
              {showPassword ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
            </button>
            {confirmation && !passwordsMatch && <FormError>Las contraseñas no coinciden.</FormError>}
            <label className="nx-check">
              <input checked={accepted} onChange={(event) => setAccepted(event.currentTarget.checked)} required type="checkbox" />
              <span>Acepto las condiciones de uso y entiendo que esta cuenta de prueba usa datos ficticios.</span>
            </label>
            <p className="nx-form-note">La contraseña se deriva y conserva solo en memoria; no se guarda en el navegador ni se envía por correo.</p>
            {error && <FormError>{error}</FormError>}
            <FlowButton disabled={isSubmitting || !passwordsMatch || !accepted} type="submit">
              {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
            </FlowButton>
          </>
        )}
      </form>
      <p className="nx-switch-copy">
        ¿Ya tienes cuenta? <button className="nx-link" onClick={onLogin} type="button">Iniciar sesión</button>
      </p>
    </FlowPage>
  )
}

interface VerificationViewProps {
  readonly account: Account
  readonly onVerified: () => void
  readonly onBack: () => void
}

export function VerificationView({ account, onVerified, onBack }: VerificationViewProps) {
  const { requestVerificationCode, verifyAccount } = useAuth()
  const [challenge, setChallenge] = useState<VerificationChallenge | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    void requestVerificationCode()
      .then((result) => { if (active) setChallenge(result) })
      .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason, 'No se pudo generar el código de prueba.')) })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [requestVerificationCode])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await verifyAccount(code)
      onVerified()
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo verificar la cuenta. Revisa el código e inténtalo de nuevo.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function resendCode() {
    setError(null)
    setIsLoading(true)
    try {
      setChallenge(await requestVerificationCode())
      setCode('')
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo generar otro código de prueba.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <FlowPage className="nx-flow--verification" back={onBack} progress={{ current: 1, total: 2, label: 'Progreso de verificación' }} title="Confirma tu cuenta" description={`Ingresa el código de seis dígitos para ${account.email}.`}>
      <div className="nx-info-card">
        <div><strong>Código de prueba</strong><p>Se genera localmente, vence en 10 minutos y no se envía ningún correo.</p></div>
      </div>
      {challenge && (
        <div className="nx-verification-code">
          <span>Tu código temporal</span>
          <output aria-label="Código temporal de prueba">{challenge.code}</output>
          <small>Vence a las {new Date(challenge.expiresAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</small>
          <button className="nx-code-fill" onClick={() => setCode(challenge.code)} type="button">Completar el campo con este código</button>
        </div>
      )}
      <form className="nx-form" onSubmit={(event) => void submit(event)}>
        <FlowField
          autoComplete="one-time-code"
          className="nx-verification-input"
          hint="Escribe los 6 números o usa el botón para completar el código de prueba."
          inputMode="numeric"
          label="Código temporal (6 números)"
          maxLength={6}
          name="verificationCode"
          onChange={(event) => setCode(event.currentTarget.value.replace(/\D/g, '').slice(0, 6))}
          pattern="[0-9]{6}"
          placeholder="000000"
          required
          value={code}
        />
        {error && <FormError>{error}</FormError>}
        <FlowButton disabled={isLoading || isSubmitting || code.length !== 6} type="submit">
          {isSubmitting ? 'Verificando…' : 'Verificar cuenta'}
        </FlowButton>
      </form>
      <button className="nx-link nx-link--center" disabled={isLoading} onClick={() => void resendCode()} type="button">
        {isLoading ? 'Generando código…' : 'Generar otro código'}
      </button>
      <p className="nx-form-note">Este prototipo no envía mensajes de correo ni realiza verificación externa.</p>
    </FlowPage>
  )
}
