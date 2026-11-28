import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { useAuth } from '../../context/AuthContext'
import { NexoraIllustration, NexoraWordmark, type NexoraIllustrationKind } from './NexoraIllustration'
import './FlowPrimitives.css'

interface FlowPageProps {
  readonly eyebrow?: string
  readonly title: string
  readonly description?: string
  readonly hero?: NexoraIllustrationKind
  readonly children: ReactNode
  readonly back?: () => void
}

export function FlowPage({ eyebrow, title, description, hero, children, back }: FlowPageProps) {
  const { account, pendingAccount } = useAuth()
  const accessibility = account?.preferences.accessibility ?? pendingAccount?.preferences.accessibility
  const accessibilityClass = accessibility
    ? ` nx-flow--text-${accessibility.textSize}${accessibility.highContrast ? ' nx-flow--high-contrast' : ''}${accessibility.reducedMotion ? ' nx-flow--reduce-motion' : ''}`
    : ''

  return (
    <main className={`nx-flow${accessibilityClass}`}>
      <header className="nx-flow__topbar">
        {back && <button aria-label="Volver" className="nx-flow__back" onClick={back} type="button">←</button>}
        <NexoraWordmark />
        <span className="nx-flow__topbar-note">by Agentes P</span>
      </header>
      <section className="nx-flow__content">
        {hero && <NexoraIllustration kind={hero} />}
        {eyebrow && <p className="nx-flow__eyebrow">{eyebrow}</p>}
        <h1 className="nx-flow__title">{title}</h1>
        {description && <p className="nx-flow__description">{description}</p>}
        {children}
      </section>
      <footer className="nx-flow__footer">
        <span>Tu plata, tus decisiones.</span>
        <span>Simulación de producto · Sin dinero real</span>
      </footer>
    </main>
  )
}

interface FlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: 'primary' | 'secondary' | 'quiet'
}

export function FlowButton({ variant = 'primary', className = '', ...props }: FlowButtonProps) {
  return <button {...props} className={`nx-button nx-button--${variant}${className ? ` ${className}` : ''}`} />
}

interface FlowFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label: string
  readonly hint?: string
}

export function FlowField({ label, hint, id, ...props }: FlowFieldProps) {
  const fieldId = id ?? props.name
  return (
    <label className="nx-field" htmlFor={fieldId}>
      <span className="nx-field__label">{label}</span>
      <input {...props} className={`nx-field__input${props.className ? ` ${props.className}` : ''}`} id={fieldId} />
      {hint && <span className="nx-field__hint">{hint}</span>}
    </label>
  )
}

export function FormError({ children }: { readonly children: ReactNode }) {
  return <p className="nx-form-error" role="alert">{children}</p>
}
