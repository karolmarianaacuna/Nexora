/**
 * Paneles laterales de marca (solo se ven en computador).
 * Izquierda: estilo oscuro "El dinero ya puede cruzar fronteras".
 * Derecha: estilo claro con la curva coral.
 */

export function LeftPanel() {
  return (
    <div className="nx-panel nx-panel--dark">
      {/* anillos decorativos */}
      <svg className="nx-rings" viewBox="0 0 600 600" aria-hidden="true">
        <circle cx="300" cy="300" r="250" />
        <circle cx="300" cy="300" r="190" />
      </svg>

      <div className="nx-panel__body">
        <h1 className="nx-headline text-white">
          El dinero ya puede <span className="text-coral">cruzar fronteras.</span>
        </h1>
        <p className="nx-lead text-white/85">
          ¿Y si la tecnología financiera también pudiera superar las barreras que nos separan?
        </p>
        <span className="nx-pill">Algo está por cambiar.</span>
      </div>

      <img src="/agentes-logo-blanco.png" alt="Agentes P" className="nx-panel__logo-chip" />
    </div>
  )
}

export function RightPanel() {
  return (
    <div className="nx-panel nx-panel--light">
      <img src="/agentes-logo.png" alt="Agentes P" className="nx-panel__logo-img" />

      <div className="nx-panel__body">
        <p className="nx-statement">
          La innovación no es solo pagar digitalmente. Es lograr que más personas puedan{' '}
          <span className="text-coral">entender</span>, <span className="text-coral">confiar</span> y usar su{' '}
          <span className="text-coral">dinero sin miedo</span>.
        </p>
      </div>

      {/* curva coral */}
      <svg className="nx-swoosh" viewBox="0 0 400 400" aria-hidden="true">
        <path d="M-40 360 C 40 120, 230 90, 250 220 C 268 340, 120 380, 140 250 C 160 130, 330 170, 380 420" />
      </svg>

      <span className="nx-panel__tag">Plata sin fronteras</span>
    </div>
  )
}
