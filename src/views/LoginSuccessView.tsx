import { useEffect } from 'react'
import type { Account } from '../features/auth/models'

interface LoginSuccessViewProps {
  readonly account: Account
  readonly onContinue: () => void
}

export function LoginSuccessView({ account, onContinue }: LoginSuccessViewProps) {
  useEffect(() => {
    const timeout = window.setTimeout(onContinue, 1800)
    return () => window.clearTimeout(timeout)
  }, [onContinue])

  return (
    <main aria-label="Ingreso exitoso" className="nx-login-success" role="status" aria-live="polite">
      <span className="nx-login-success__demo">DEMO</span>
      <div className="nx-login-success__content">
        <div aria-hidden="true" className="nx-login-success__check"><svg fill="none" viewBox="0 0 48 48"><path d="m12 25 8 8 17-18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" /></svg></div>
        <h1>¡Ingreso exitoso!</h1>
        <p>Hola, {account.firstName}. Tu billetera está lista para enviar plata sin fronteras.</p>
        <span className="nx-login-success__verified"><span aria-hidden="true">✓</span> Acceso verificado</span>
      </div>
      <div className="nx-login-success__footer">
        <div aria-hidden="true" className="nx-login-success__progress"><span /></div>
        <p>Abriendo tu billetera…</p>
        <button onClick={onContinue} type="button">Ir a mi billetera <span aria-hidden="true">→</span></button>
      </div>
    </main>
  )
}
