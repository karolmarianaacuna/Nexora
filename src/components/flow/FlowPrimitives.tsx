import { useEffect, useState, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode } from 'react'
import { useAuth } from '../../context/AuthContext'
import type { AccessibilityPreferences } from '../../features/auth/models'
import { NexoraIllustration, NexoraMark, NexoraWordmark, type NexoraIllustrationKind } from './NexoraIllustration'
import './FlowPrimitives.css'

interface FlowPageProps {
  readonly eyebrow?: string
  readonly progress?: { readonly current: number; readonly total: number; readonly label: string }
  readonly accessibilityOverride?: AccessibilityPreferences
  readonly brandMark?: boolean
  readonly title: ReactNode
  readonly description?: string
  readonly hero?: NexoraIllustrationKind
  readonly children: ReactNode
  readonly back?: () => void
  readonly topAction?: ReactNode
  readonly heroContent?: ReactNode
  readonly className?: string
}

export function FlowPage({ eyebrow, progress, accessibilityOverride, brandMark = false, title, description, hero, children, back, topAction, heroContent, className = '' }: FlowPageProps) {
  const { account, pendingAccount } = useAuth()
  const accessibility = accessibilityOverride ?? account?.preferences.accessibility ?? pendingAccount?.preferences.accessibility
  const accessibilityClass = accessibility
    ? ` nx-flow--text-${accessibility.textSize}${accessibility.highContrast ? ' nx-flow--high-contrast' : ''}${accessibility.reducedMotion ? ' nx-flow--reduce-motion' : ''}`
    : ''

  return (
    <main className={`nx-flow${accessibilityClass}${className ? ` ${className}` : ''}`}>
      <a className="nx-skip-link" href="#nx-flow-content">Saltar al contenido principal</a>
      <header className="nx-flow__topbar">
        {back && <button aria-label="Volver" className="nx-flow__back" onClick={back} type="button">←</button>}
        {brandMark ? <span aria-label="Nexora" className="nx-flow__brand-lockup"><NexoraMark /><span>exora<span>.</span></span></span> : <NexoraWordmark />}
        <span className="nx-flow__topbar-note">by Agentes P</span>
        {topAction}
      </header>
      <section className="nx-flow__content" id="nx-flow-content">
        {heroContent ?? (hero && <NexoraIllustration kind={hero} />)}
        <div className="nx-flow__body">
          {progress ? <div aria-label={`${progress.label}: ${progress.current} de ${progress.total}`} aria-valuemax={progress.total} aria-valuemin={0} aria-valuenow={progress.current} className="nx-flow__progress" role="progressbar"><span style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }} /></div> : eyebrow && <p className="nx-flow__eyebrow">{eyebrow}</p>}
          <h1 className="nx-flow__title">{title}</h1>
          {description && <p className="nx-flow__description">{description}</p>}
          {children}
        </div>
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

export function TourSpotlight({ selector }: { readonly selector: string }) {
  const [rect, setRect] = useState<{ readonly left: number; readonly top: number; readonly width: number; readonly height: number; readonly placement: 'top' | 'bottom' } | null>(null)

  useEffect(() => {
    const target = document.querySelector<HTMLElement>(selector)
    if (!target) return

    const update = () => {
      const targetRect = target.getBoundingClientRect()
      const screen = document.querySelector<HTMLElement>('.nx-screen')
      const screenRect = screen?.getBoundingClientRect()
      const scale = screen && screenRect && screen.offsetWidth ? screenRect.width / screen.offsetWidth : 1
      const originX = screenRect?.left ?? 0
      const originY = screenRect?.top ?? 0
      const top = (targetRect.top - originY) / scale
      const screenHeight = screen && scale ? screen.offsetHeight : window.innerHeight
      setRect({
        left: (targetRect.left - originX) / scale - 7,
        top: top - 7,
        width: targetRect.width / scale + 14,
        height: targetRect.height / scale + 14,
        placement: top + targetRect.height / scale > screenHeight / 2 ? 'top' : 'bottom',
      })
    }

    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    const observer = new ResizeObserver(update)
    observer.observe(target)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
      observer.disconnect()
    }
  }, [selector])

  if (!rect) return null
  return <span aria-hidden="true" className="nx-tour-spotlight" data-placement={rect.placement} style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height } as CSSProperties} />
}

interface FlowFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label: string
  readonly hint?: string
  readonly hintTooltip?: boolean
  readonly hintAlign?: 'start' | 'end'
  readonly leadingIcon?: ReactNode
  readonly trailingAdornment?: ReactNode
}

interface FlowHintTooltipProps {
  readonly id: string
  readonly label: string
  readonly hint: string
  readonly align?: 'start' | 'end'
}

export function FlowHintTooltip({ id, label, hint, align = 'start' }: FlowHintTooltipProps) {
  const [open, setOpen] = useState(false)
  return (
    <span className={`nx-field__help-anchor${open ? ' is-open' : ''}`} onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false) }}>
      <button aria-controls={id} aria-expanded={open} aria-haspopup="dialog" aria-label={`Ayuda sobre ${label}`} className="nx-field__help-trigger" onClick={() => setOpen((current) => !current)} type="button">i</button>
      {open && <aside aria-label={`Ayuda sobre ${label}`} className={`nx-field__help-popover nx-field__help-popover--${align}`} id={id} role="dialog"><p>{hint}</p><button aria-label="Cerrar ayuda" className="nx-field__help-close" onClick={() => setOpen(false)} type="button">×</button></aside>}
    </span>
  )
}

export function FlowField({ label, hint, hintTooltip = false, hintAlign = 'start', id, leadingIcon, trailingAdornment, ...props }: FlowFieldProps) {
  const fieldId = id ?? props.name
  return (
    <div className="nx-field">
      {hint && hintTooltip ? <div className="nx-field__label-row"><label className="nx-field__label" htmlFor={fieldId}>{label}</label><FlowHintTooltip align={hintAlign} hint={hint} id={`${fieldId}-help`} label={label} /></div> : <label className="nx-field__label" htmlFor={fieldId}>{label}</label>}
      <span className={`nx-field__control${leadingIcon ? ' has-leading-icon' : ''}${trailingAdornment ? ' has-trailing-adornment' : ''}`}>
        {leadingIcon && <span aria-hidden="true" className="nx-field__leading-icon">{leadingIcon}</span>}
        <input {...props} aria-describedby={hint ? `${fieldId}-hint` : props['aria-describedby']} className={`nx-field__input${props.className ? ` ${props.className}` : ''}`} id={fieldId} />
        {trailingAdornment && <span className="nx-field__trailing-adornment">{trailingAdornment}</span>}
      </span>
      {hint && (hintTooltip ? <span className="nx-visually-hidden" id={`${fieldId}-hint`}>{hint}</span> : <span className="nx-field__hint" id={`${fieldId}-hint`}>{hint}</span>)}
    </div>
  )
}

export function FormError({ children }: { readonly children: ReactNode }) {
  return <p className="nx-form-error" role="alert">{children}</p>
}
