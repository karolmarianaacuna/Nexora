import { useEffect, useMemo, useState, type PointerEvent } from 'react'
import {
  geoDistance,
  geoGraticule,
  geoGraticule10,
  geoNaturalEarth1,
  geoOrthographic,
  geoPath,
} from 'd3-geo'
import { feature } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'
import type { CountryCode, CurrencyCode, FinancialPassport, PassportEvent } from '../../features/auth/models'
import { STAMP_DEFINITIONS } from '../../features/passport/service'
import { nexoraServices } from '../../lib/nexora-services'

interface CountryInfo {
  readonly code: CountryCode
  readonly name: string
  readonly flag: string
  readonly currency: CurrencyCode
  readonly latitude: number
  readonly longitude: number
}

const COUNTRY_INFO: Record<CountryCode, CountryInfo> = {
  AR: { code: 'AR', name: 'Argentina', flag: '🇦🇷', currency: 'ARS', latitude: -34.6, longitude: -58.4 },
  BR: { code: 'BR', name: 'Brasil', flag: '🇧🇷', currency: 'BRL', latitude: -15.8, longitude: -47.9 },
  CL: { code: 'CL', name: 'Chile', flag: '🇨🇱', currency: 'CLP', latitude: -33.4, longitude: -70.7 },
  CO: { code: 'CO', name: 'Colombia', flag: '🇨🇴', currency: 'COP', latitude: 4.7, longitude: -74.1 },
  ES: { code: 'ES', name: 'España', flag: '🇪🇸', currency: 'EUR', latitude: 40.4, longitude: -3.7 },
  MX: { code: 'MX', name: 'México', flag: '🇲🇽', currency: 'MXN', latitude: 19.4, longitude: -99.1 },
  PE: { code: 'PE', name: 'Perú', flag: '🇵🇪', currency: 'PEN', latitude: -12, longitude: -77 },
  US: { code: 'US', name: 'Estados Unidos', flag: '🇺🇸', currency: 'USD', latitude: 38.9, longitude: -77 },
}

const COUNTRY_CODES = Object.keys(COUNTRY_INFO) as CountryCode[]
const isCountryCode = (value: string | undefined): value is CountryCode =>
  Boolean(value && value in COUNTRY_INFO)

const topology = world as unknown as { readonly objects: { readonly countries: never } }
const worldFeatures = feature(world as never, topology.objects.countries) as unknown as {
  readonly features: ReadonlyArray<never>
}

function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(preference.matches)
    update()
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  return reducedMotion
}

function verifiedOperations(passport: FinancialPassport) {
  return passport.events.filter((event) => event.type === 'international_transfer_completed')
}

function routeGeometry(operation: PassportEvent) {
  const origin = operation.metadata?.originCountry
  const destination = operation.metadata?.destinationCountry
  if (!isCountryCode(origin) || !isCountryCode(destination) || origin === destination) return null

  const from = COUNTRY_INFO[origin]
  const to = COUNTRY_INFO[destination]
  return {
    origin,
    destination,
    line: {
      type: 'LineString',
      coordinates: [
        [from.longitude, from.latitude],
        [to.longitude, to.latitude],
      ],
    },
  }
}

export interface FinancialWorldProps {
  readonly passport: FinancialPassport
  readonly originCountry: CountryCode
  readonly locale: string
  readonly onHistory: () => void
}

export function FinancialWorld({ passport, originCountry, locale, onHistory }: FinancialWorldProps) {
  const [selectedCountry, setSelectedCountry] = useState<CountryCode | null>(null)
  const [view, setView] = useState<'globe' | 'map'>('globe')
  const [countryMode, setCountryMode] = useState<'connections' | 'explore'>('connections')
  const operations = useMemo(() => verifiedOperations(passport), [passport])
  const foreignCountries = useMemo(
    () => [...new Set(operations.flatMap((event) => [
      event.metadata?.originCountry,
      event.metadata?.destinationCountry,
    ]).filter(isCountryCode).filter((code) => code !== originCountry))],
    [operations, originCountry],
  )
  const currencies = nexoraServices.passport.getCurrencies(passport)
  const connectedCountries = foreignCountries
  const visibleCountries = countryMode === 'explore'
    ? COUNTRY_CODES
    : [...new Set([originCountry, ...connectedCountries])]
  const selectedOperations = selectedCountry
    ? operations.filter((event) =>
      event.metadata?.originCountry === selectedCountry || event.metadata?.destinationCountry === selectedCountry)
    : []
  const activeStampCount = passport.stamps.filter((stamp) =>
    STAMP_DEFINITIONS.some((definition) => definition.id === stamp.id)).length

  return (
    <div className="financial-world">
      <div className="passport-title financial-world__title">
        <small>MI MUNDO NEXORA</small>
        <h1>Tus conexiones globales</h1>
        <p>{operations.length
          ? 'Explora los países de tu recorrido financiero verificado.'
          : 'Tu historia financiera comienza aquí. Explora el mundo sin rutas ficticias.'}</p>
      </div>
      <div className="world-view-switch" role="group" aria-label="Tipo de mapa">
        <button className={view === 'globe' ? 'active' : ''} onClick={() => setView('globe')}>Globo 3D</button>
        <button className={view === 'map' ? 'active' : ''} onClick={() => setView('map')}>Mapa global</button>
      </div>
      {view === 'globe'
        ? <FinancialGlobe
          originCountry={originCountry}
          countries={visibleCountries}
          connectedCountries={connectedCountries}
          operations={operations}
          selectedCountry={selectedCountry}
          onSelect={setSelectedCountry}
        />
        : <FinancialWorldMap
          originCountry={originCountry}
          countries={visibleCountries}
          connectedCountries={connectedCountries}
          operations={operations}
          selectedCountry={selectedCountry}
          onSelect={setSelectedCountry}
        />}
      <WorldStats
        countries={foreignCountries.length}
        currencies={currencies.length}
        operations={operations.length}
        stamps={activeStampCount}
      />
      <ConnectionsCard
        operations={operations}
        originCountry={originCountry}
        mode={countryMode}
        onModeChange={setCountryMode}
        onSelect={setSelectedCountry}
        onHistory={onHistory}
      />
      {selectedCountry && (
        <CountryDetail
          country={COUNTRY_INFO[selectedCountry]}
          operations={selectedOperations}
          originCountry={originCountry}
          locale={locale}
          onHistory={onHistory}
          onClose={() => setSelectedCountry(null)}
        />
      )}
      <RecentConnections
        operations={operations}
        originCountry={originCountry}
        locale={locale}
        onHistory={onHistory}
        onSelect={setSelectedCountry}
      />
    </div>
  )
}

function FinancialGlobe({
  originCountry,
  countries,
  connectedCountries,
  operations,
  selectedCountry,
  onSelect,
}: {
  readonly originCountry: CountryCode
  readonly countries: readonly CountryCode[]
  readonly connectedCountries: readonly CountryCode[]
  readonly operations: readonly PassportEvent[]
  readonly selectedCountry: CountryCode | null
  readonly onSelect: (code: CountryCode) => void
}) {
  const reducedMotion = useReducedMotion()
  const [rotation, setRotation] = useState<[number, number]>([-74, -8])
  const [scale, setScale] = useState(112)
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const routes = useMemo(
    () => operations.map((operation) => ({ operation, route: routeGeometry(operation) }))
      .filter((entry): entry is { operation: PassportEvent; route: NonNullable<ReturnType<typeof routeGeometry>> } => Boolean(entry.route)),
    [operations],
  )
  const geoCountries = worldFeatures.features
  const projection = useMemo(
    () => geoOrthographic().translate([180, 150]).scale(scale).rotate(rotation).clipAngle(90),
    [rotation, scale],
  )
  const path = useMemo(() => geoPath(projection), [projection])

  useEffect(() => {
    if (reducedMotion || drag) return
    const timer = window.setInterval(() => {
      setRotation(([longitude, latitude]) => [longitude + 0.22, latitude])
    }, 100)
    return () => window.clearInterval(timer)
  }, [drag, reducedMotion])

  function onGlobeDown(event: PointerEvent<SVGSVGElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ x: event.clientX, y: event.clientY })
  }

  function onGlobeMove(event: PointerEvent<SVGSVGElement>) {
    if (!drag) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    setRotation(([longitude, latitude]) => [
      longitude + (dx / bounds.width) * 360,
      Math.max(-85, Math.min(85, latitude - (dy / bounds.height) * 180)),
    ])
    setDrag({ x: event.clientX, y: event.clientY })
  }

  function selectCountry(code: CountryCode) {
    const country = COUNTRY_INFO[code]
    setRotation([-country.longitude, -country.latitude])
    onSelect(code)
  }

  return (
    <div className="financial-globe" aria-label="Globo mundial geográfico de conexiones financieras">
      <span className="financial-globe__atmosphere" aria-hidden="true" />
      <div className="financial-globe__controls">
        <button onClick={() => setScale((value) => Math.min(150, value + 8))} aria-label="Acercar globo">+</button>
        <button onClick={() => setScale((value) => Math.max(92, value - 8))} aria-label="Alejar globo">−</button>
        <button onClick={() => { setScale(112); setRotation([-74, -8]) }} aria-label="Restablecer globo">↺</button>
      </div>
      <svg
        viewBox="0 0 360 300"
        role="img"
        aria-label="Globo tridimensional Nexora; arrastra para girar"
        onPointerDown={onGlobeDown}
        onPointerMove={onGlobeMove}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
      >
        <defs>
          <radialGradient id="nxp-real-ocean" cx="35%" cy="27%" r="72%">
            <stop offset="0" stopColor="#56B8B2" />
            <stop offset=".38" stopColor="#24515C" />
            <stop offset="1" stopColor="#102E36" />
          </radialGradient>
        </defs>
        <circle cx="180" cy="150" r={scale} fill="url(#nxp-real-ocean)" stroke="#80DDD1" strokeWidth="2" />
        <path d={path(geoGraticule10()) ?? ''} fill="none" stroke="#D3EBDD" strokeOpacity=".18" strokeWidth=".7" />
        <g className="financial-globe__continents">
          {geoCountries.map((country, index) => <path key={index} d={path(country as never) ?? ''} />)}
        </g>
        <g className="financial-globe__routes">
          {routes.map(({ operation, route }) => {
            const routePath = path(route.line as never) ?? ''
            return (
              <g key={operation.id}>
                <path d={routePath} />
                {!reducedMotion && <circle r="3">
                  <animateMotion dur="4.5s" repeatCount="indefinite" path={routePath} />
                </circle>}
              </g>
            )
          })}
        </g>
        {countries.map((code) => {
          const country = COUNTRY_INFO[code]
          const point = projection([country.longitude, country.latitude])
          const visible = geoDistance(
            [country.longitude, country.latitude],
            [-rotation[0], -rotation[1]],
          ) <= Math.PI / 2
          if (!point || !visible) return null
          const connected = connectedCountries.includes(code)
          return (
            <g
              key={code}
              className={`financial-globe__marker ${code === originCountry ? 'origin' : ''} ${connected ? 'connected' : 'available'} ${code === selectedCountry ? 'selected' : ''}`}
              transform={`translate(${point[0]} ${point[1]})`}
              role="button"
              tabIndex={0}
              onClick={() => selectCountry(code)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  selectCountry(code)
                }
              }}
              aria-label={`${country.name}${code === originCountry ? ', país de origen' : connected ? ', con conexión verificada' : ', aún sin conexión'}`}
            >
              <circle r="9" />
              <circle r="3" />
            </g>
          )
        })}
        <ellipse className="financial-globe__orbit" cx="180" cy="150" rx={scale * 1.18} ry={scale * .48} transform="rotate(-18 180 150)" />
      </svg>
      {drag && <span className="financial-globe__hint" role="status">Rotación manual activa</span>}
    </div>
  )
}

function FinancialWorldMap({
  originCountry,
  countries,
  connectedCountries,
  operations,
  selectedCountry,
  onSelect,
}: {
  readonly originCountry: CountryCode
  readonly countries: readonly CountryCode[]
  readonly connectedCountries: readonly CountryCode[]
  readonly operations: readonly PassportEvent[]
  readonly selectedCountry: CountryCode | null
  readonly onSelect: (code: CountryCode) => void
}) {
  const reducedMotion = useReducedMotion()
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const projection = useMemo(
    () => geoNaturalEarth1().fitExtent([[18, 18], [782, 382]], { type: 'Sphere' }),
    [],
  )
  const path = useMemo(() => geoPath(projection), [projection])
  const graticule = useMemo(() => geoGraticule().step([20, 20])(), [])
  const routes = useMemo(
    () => operations.map((operation) => ({ operation, route: routeGeometry(operation) }))
      .filter((entry): entry is { operation: PassportEvent; route: NonNullable<ReturnType<typeof routeGeometry>> } => Boolean(entry.route)),
    [operations],
  )

  function pointerDown(event: PointerEvent<SVGSVGElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ x: event.clientX - offset.x, y: event.clientY - offset.y })
  }

  function pointerMove(event: PointerEvent<SVGSVGElement>) {
    if (drag) setOffset({ x: event.clientX - drag.x, y: event.clientY - drag.y })
  }

  function resetView() {
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }

  return (
    <div className="financial-map" aria-label="Mapa financiero mundial geográfico">
      <div className="financial-map__controls">
        <button onClick={() => setZoom((value) => Math.min(2.5, value + .25))} aria-label="Acercar mapa">+</button>
        <button onClick={() => setZoom((value) => Math.max(1, value - .25))} aria-label="Alejar mapa">−</button>
        <button onClick={resetView} aria-label="Restablecer mapa">↺</button>
      </div>
      <svg
        viewBox="0 0 800 400"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Mapa mundial; arrastra para desplazar"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
      >
        <g transform={`translate(${offset.x} ${offset.y}) scale(${zoom})`} style={{ transformOrigin: '400px 200px' }}>
          <path className="financial-map__sphere" d={path({ type: 'Sphere' }) ?? ''} />
          <path className="financial-map__graticule" d={path(graticule) ?? ''} />
          <g className="financial-map__continents">
            {worldFeatures.features.map((country, index) => <path key={index} d={path(country as never) ?? ''} />)}
          </g>
          <g className="financial-map__routes">
            {routes.map(({ operation, route }) => {
              const routePath = path(route.line as never) ?? ''
              return (
                <g key={operation.id}>
                  <path d={routePath} />
                  {!reducedMotion && <circle r="4">
                    <animateMotion dur="3.6s" repeatCount="indefinite" path={routePath} />
                  </circle>}
                </g>
              )
            })}
          </g>
          {countries.map((code) => {
            const country = COUNTRY_INFO[code]
            const point = projection([country.longitude, country.latitude])
            if (!point) return null
            const connected = connectedCountries.includes(code)
            const labelX = point[0] > 570 ? -116 : 14
            const labelY = point[1] < 90 ? 8 : -30
            return (
              <g
                key={code}
                className={`financial-marker ${code === originCountry ? 'origin' : ''} ${connected ? 'connected' : 'available'} ${code === selectedCountry ? 'selected' : ''}`}
                transform={`translate(${point[0]} ${point[1]})`}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(code)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onSelect(code)
                  }
                }}
                aria-label={`${country.name}${code === originCountry ? ', país de origen' : connected ? ', con conexión verificada' : ', aún sin conexión'}`}
              >
                <circle r="12" />
                <circle r="4" />
                <g transform={`translate(${labelX} ${labelY})`}>
                  <rect width="108" height="28" rx="14" />
                  <text x="10" y="19">{country.flag} {country.name}</text>
                </g>
              </g>
            )
          })}
        </g>
      </svg>
      <div className="financial-map__legend" aria-label="Leyenda del mapa">
        <span><i className="origin" />País de origen</span>
        <span><i className="connected" />Conexión verificada</span>
        <span><i className="available" />País por explorar</span>
        {drag && <span role="status">Arrastre activo</span>}
      </div>
    </div>
  )
}

function WorldStats({
  countries,
  currencies,
  operations,
  stamps,
}: {
  readonly countries: number
  readonly currencies: number
  readonly operations: number
  readonly stamps: number
}) {
  return (
    <div className="world-stat-grid">
      <article><span aria-hidden="true">◎</span><b>{countries}</b><small>Países<br />conectados</small></article>
      <article><span aria-hidden="true">⇄</span><b>{operations}</b><small>Operaciones<br />internacionales</small></article>
      <article><span aria-hidden="true">▤</span><b>{currencies}</b><small>Monedas<br />activas</small></article>
      <article><span aria-hidden="true">✦</span><b>{stamps}</b><small>Sellos<br />globales</small></article>
    </div>
  )
}

function ConnectionsCard({
  operations,
  originCountry,
  mode,
  onModeChange,
  onSelect,
  onHistory,
}: {
  readonly operations: readonly PassportEvent[]
  readonly originCountry: CountryCode
  readonly mode: 'connections' | 'explore'
  readonly onModeChange: (mode: 'connections' | 'explore') => void
  readonly onSelect: (code: CountryCode) => void
  readonly onHistory: () => void
}) {
  const codes = [...new Set(operations.flatMap((event) => [
    event.metadata?.originCountry,
    event.metadata?.destinationCountry,
  ]).filter(isCountryCode).filter((code) => code !== originCountry))]
  const visibleCodes = mode === 'connections' ? codes : COUNTRY_CODES.filter((code) => code !== originCountry)

  return (
    <section className="world-connections-card">
      <header>
        <div><small>EXPLORADOR FINANCIERO</small><b>{mode === 'connections' ? `${codes.length} conexiones verificadas` : 'Países disponibles'}</b></div>
        <button onClick={onHistory}>Ver historial</button>
      </header>
      <div className="world-connections-tabs" role="group" aria-label="Países del mapa">
        <button className={mode === 'connections' ? 'active' : ''} onClick={() => onModeChange('connections')}>Mis conexiones</button>
        <button className={mode === 'explore' ? 'active' : ''} onClick={() => onModeChange('explore')}>Explorar países</button>
      </div>
      {visibleCodes.length
        ? <div className="world-connections-list">
          {visibleCodes.map((code) => {
            const country = COUNTRY_INFO[code]
            const count = operations.filter((event) =>
              event.metadata?.originCountry === code || event.metadata?.destinationCountry === code).length
            return (
              <button key={code} onClick={() => onSelect(code)}>
                <span aria-hidden="true">{country.flag}</span>
                <div><b>{country.name}</b><small>{country.currency} · {count ? `${count} operación${count === 1 ? '' : 'es'} verificada${count === 1 ? '' : 's'}` : 'Aún sin conexión'}</small></div>
                <strong aria-hidden="true">›</strong>
              </button>
            )
          })}
        </div>
        : <div className="world-empty">
          <b>Tu mundo está listo para crecer</b>
          <p>Las conexiones aparecerán después de una operación internacional verificada.</p>
        </div>}
    </section>
  )
}

function CountryDetail({
  country,
  operations,
  originCountry,
  locale,
  onHistory,
  onClose,
}: {
  readonly country: CountryInfo
  readonly operations: readonly PassportEvent[]
  readonly originCountry: CountryCode
  readonly locale: string
  readonly onHistory: () => void
  readonly onClose: () => void
}) {
  const dates = operations.map((event) => Date.parse(event.occurredAt)).sort((a, b) => a - b)
  const currencies = [...new Set(operations
    .map((event) => event.metadata?.currency)
    .filter((value): value is CurrencyCode => Boolean(value)))]
  const status = country.code === originCountry
    ? 'País de origen'
    : operations.length ? 'Conexión verificada' : 'Disponible para explorar'

  return (
    <section className="country-detail" aria-live="polite">
      <button className="country-detail__close" onClick={onClose} aria-label="Cerrar detalle">×</button>
      <span aria-hidden="true">{country.flag}</span>
      <div>
        <small>{status}</small>
        <b>{country.name}</b>
        <p>{country.currency} · {operations.length} operación{operations.length === 1 ? '' : 'es'}</p>
        {dates.length > 0 && <small>Primera conexión: {new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(dates[0])}</small>}
        {currencies.length > 0 && <small>Monedas registradas: {currencies.join(', ')}</small>}
        <button onClick={onHistory}>Consultar historial</button>
      </div>
    </section>
  )
}

function RecentConnections({
  operations,
  originCountry,
  locale,
  onHistory,
  onSelect,
}: {
  readonly operations: readonly PassportEvent[]
  readonly originCountry: CountryCode
  readonly locale: string
  readonly onHistory: () => void
  readonly onSelect: (code: CountryCode) => void
}) {
  const recent = [...operations]
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))
    .slice(0, 3)
    .flatMap((operation) => {
      const code = operation.metadata?.destinationCountry === originCountry
        ? operation.metadata?.originCountry
        : operation.metadata?.destinationCountry
      return isCountryCode(code) ? [{ operation, country: COUNTRY_INFO[code] }] : []
    })

  return (
    <section className="recent-connections">
      <header><h2>Últimas operaciones</h2><button onClick={onHistory}>Ver historial →</button></header>
      {recent.length
        ? <div>{recent.map(({ operation, country }) => (
          <button className="recent-connection" key={operation.id} onClick={() => onSelect(country.code)}>
            <span aria-hidden="true">{country.flag}</span>
            <span><b>{country.name}</b><small>{country.currency} · Operación verificada</small></span>
            <span><em>✓ Verificada</em><time>{new Intl.DateTimeFormat(locale, { dateStyle: 'short' }).format(new Date(operation.occurredAt))}</time></span>
          </button>
        ))}</div>
        : <div className="recent-connections__empty">
          <b>Todavía no tienes conexiones internacionales</b>
          <p>Las operaciones verificadas aparecerán aquí.</p>
        </div>}
    </section>
  )
}
