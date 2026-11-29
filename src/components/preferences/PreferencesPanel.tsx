import type { AccessibilityPreferences } from '../../features/auth/models'

interface PreferencesPanelProps {
  readonly value: AccessibilityPreferences
  readonly onChange: (value: AccessibilityPreferences) => void
  readonly compact?: boolean
}

const MODES = [
  { id: 'essential', icon: '◒', title: 'Esencial', description: 'Lo importante, sin complicaciones.' },
  { id: 'advanced', icon: '▥', title: 'Avanzada', description: 'Más información y mayor control de tus finanzas.' },
  { id: 'assisted', icon: '✧', title: 'Guiada', description: 'Aprende y recibe acompañamiento paso a paso.' },
] as const

const TEXT_SIZES = [
  ['small', 'Pequeño'],
  ['normal', 'Normal'],
  ['large', 'Grande'],
  ['largest', 'Muy grande'],
] as const

export function PreferencesPanel({ value, onChange, compact = false }: PreferencesPanelProps) {
  function patch(next: Partial<AccessibilityPreferences>) {
    onChange({ ...value, ...next })
  }

  function selectMode(experience: AccessibilityPreferences['experience']) {
    patch({ experience, simpleExplanations: experience === 'assisted' })
  }

  return <div className={`nx-preferences${compact ? ' nx-preferences--compact' : ''}`}>
    <fieldset className="nx-preferences__modes" data-onboarding-tour="experience">
      <legend>¿Cómo prefieres usar Nexora?</legend>
      {MODES.map(mode => <label className={`nx-preference-mode nx-preference-mode--${mode.id}${value.experience === mode.id ? ' is-selected' : ''}`} key={mode.id}>
        <input checked={value.experience === mode.id} name={compact ? 'profile-experience' : 'experience'} onChange={() => selectMode(mode.id)} type="radio" />
        <span className="nx-preference-mode__icon" aria-hidden="true">{mode.icon}</span>
        <span><strong>{mode.title}</strong><small>{mode.description}</small></span>
        <i aria-hidden="true">{value.experience === mode.id ? '✓' : ''}</i>
      </label>)}
    </fieldset>

    <section className="nx-preferences__controls" aria-label="Accesibilidad" data-onboarding-tour="preferences">
      <fieldset className="nx-preferences__contrast">
        <legend>Contraste de pantalla</legend>
        <div>{([false, true] as const).map(highContrast => <label className={value.highContrast === highContrast ? 'is-selected' : ''} key={String(highContrast)}>
          <input checked={value.highContrast === highContrast} name={compact ? 'profile-contrast' : 'contrast'} onChange={() => patch({ highContrast })} type="radio" />
          <span aria-hidden="true" className={highContrast ? 'is-high' : ''} />{highContrast ? 'Alto' : 'Normal'}
        </label>)}</div>
      </fieldset>

      <fieldset className="nx-preferences__text-size" data-onboarding-tour="text-size">
        <legend>Tamaño del texto</legend>
        <div>{TEXT_SIZES.map(([id, label]) => <label className={value.textSize === id ? 'is-selected' : ''} key={id}>
          <input checked={value.textSize === id} name={compact ? 'profile-text-size' : 'text-size'} onChange={() => patch({ textSize: id })} type="radio" />
          <span>{label}</span>
        </label>)}</div>
      </fieldset>

      <label className="nx-preference-switch"><span><strong>Mostrar ayudas financieras</strong><small>Activa explicaciones educativas adicionales.</small></span><input checked={value.simpleExplanations} onChange={event => patch({ simpleExplanations: event.currentTarget.checked })} type="checkbox" /></label>
      <label className="nx-preference-switch"><span><strong>Reducir movimiento</strong><small>Detiene animaciones decorativas y transiciones.</small></span><input checked={value.reducedMotion} onChange={event => patch({ reducedMotion: event.currentTarget.checked })} type="checkbox" /></label>
    </section>

    <section className={`nx-preferences-preview nx-preferences-preview--${value.experience}${value.highContrast ? ' is-high-contrast' : ''} nx-preferences-preview--text-${value.textSize}${value.reducedMotion ? ' is-reduced-motion' : ''}`} aria-label="Vista previa de tus preferencias" aria-live="polite">
      <header><span>VISTA PREVIA</span><i aria-hidden="true" /></header>
      <small>Saldo ilustrativo</small><strong>$ 1.250.000</strong>
      <div><span>Indicador financiero</span><b>En orden</b></div>
      {value.experience === 'advanced' && <p>Detalle disponible: movimientos, costos y comparaciones verificadas.</p>}
      {value.simpleExplanations && <p className="nx-preferences-preview__help">💡 Tu saldo disponible es el dinero que puedes utilizar ahora.</p>}
      <button type="button" tabIndex={-1}>Transferir</button>
    </section>
  </div>
}
