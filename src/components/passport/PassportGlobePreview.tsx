import { useEffect, useMemo, useRef, useState } from 'react'
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { CountryCode, FinancialPassport } from '../../features/auth/models'

const COUNTRY_COORDINATES: Record<CountryCode, readonly [number, number]> = {
  AR: [-58.4, -34.6],
  BR: [-47.9, -15.8],
  CL: [-70.7, -33.4],
  CO: [-74.1, 4.7],
  ES: [-3.7, 40.4],
  MX: [-99.1, 19.4],
  PE: [-77, -12],
  US: [-77, 38.9],
}

function isCountryCode(value: string | undefined): value is CountryCode {
  return Boolean(value && value in COUNTRY_COORDINATES)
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

export function PassportGlobePreview({
  originCountry,
  passport,
}: {
  readonly originCountry: CountryCode
  readonly passport: FinancialPassport
}) {
  const reducedMotion = useReducedMotion()
  const containerRef = useRef<HTMLSpanElement>(null)
  const [rotation, setRotation] = useState<[number, number]>([-74, -8])
  const [countries, setCountries] = useState<ReadonlyArray<never>>([])
  const [loadingState, setLoadingState] = useState<'pending' | 'loading' | 'ready' | 'error'>('pending')
  const projection = useMemo(
    () => geoOrthographic().translate([132, 72]).scale(52).rotate(rotation).clipAngle(90),
    [rotation],
  )
  const path = useMemo(() => geoPath(projection), [projection])
  const operations = passport.events.filter((event) => event.type === 'international_transfer_completed')
  const routes = operations.flatMap((operation) => {
    const origin = operation.metadata?.originCountry
    const destination = operation.metadata?.destinationCountry
    if (!isCountryCode(origin) || !isCountryCode(destination) || origin === destination) return []
    return [{ operation, origin, destination }]
  })
  const connected = [...new Set(routes.flatMap(({ origin, destination }) => [origin, destination]))]
  const markers = [...new Set([originCountry, ...connected])]

  useEffect(() => {
    const node = containerRef.current
    if (!node) return
    let cancelled = false

    async function loadMap() {
      setLoadingState('loading')
      try {
        const { default: mapData } = await import('world-atlas/countries-110m.json')
        const topology = mapData as unknown as { readonly objects: { readonly countries: never } }
        const map = feature(mapData as never, topology.objects.countries) as unknown as {
          readonly features: ReadonlyArray<never>
        }
        if (!cancelled) {
          setCountries(map.features)
          setLoadingState('ready')
        }
      } catch {
        if (!cancelled) setLoadingState('error')
      }
    }

    if (!('IntersectionObserver' in window)) {
      void loadMap()
      return () => { cancelled = true }
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect()
        void loadMap()
      }
    }, {
      root: node.closest('.passport-content'),
      rootMargin: '100px',
    })
    observer.observe(node)
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (reducedMotion) return
    const timer = window.setInterval(() => {
      setRotation(([longitude, latitude]) => [longitude + 0.22, latitude])
    }, 100)
    return () => window.clearInterval(timer)
  }, [reducedMotion])

  return (
    <span ref={containerRef} className="passport-globe-preview-wrap" aria-busy={loadingState === 'loading'}>
      <svg className="passport-globe-preview" viewBox="0 0 220 145" aria-hidden="true">
        <defs>
          <radialGradient id="passport-preview-ocean" cx="35%" cy="28%" r="74%">
            <stop offset="0" stopColor="#54B9B0" />
            <stop offset=".48" stopColor="#24515C" />
            <stop offset="1" stopColor="#102D35" />
          </radialGradient>
        </defs>
        <circle cx="132" cy="72" r="59" fill="#20C9BC" fillOpacity=".08" />
        <circle cx="132" cy="72" r="53" fill="url(#passport-preview-ocean)" stroke="#9EE4D8" strokeOpacity=".65" />
        <path d={path(geoGraticule10()) ?? ''} fill="none" stroke="#D3EBDD" strokeOpacity=".19" strokeWidth=".55" />
        <g className="passport-globe-preview__continents">
          {countries.map((country, index) => <path key={index} d={path(country as never) ?? ''} />)}
        </g>
        <g className="passport-globe-preview__routes">
          {routes.map(({ operation, origin, destination }) => {
            const from = COUNTRY_COORDINATES[origin]
            const to = COUNTRY_COORDINATES[destination]
            const route = {
              type: 'LineString',
              coordinates: [from, to],
            }
            return <path key={operation.id} d={path(route as never) ?? ''} />
          })}
        </g>
        {markers.map((code) => {
          const [longitude, latitude] = COUNTRY_COORDINATES[code]
          const coordinates: [number, number] = [longitude, latitude]
          const point = projection(coordinates)
          if (!point || geoDistance(coordinates, [-rotation[0], -rotation[1]]) > Math.PI / 2) {
            return null
          }
          return <circle key={code} className="passport-globe-preview__marker" cx={point[0]} cy={point[1]} r="2.5" />
        })}
        <ellipse className="passport-globe-preview__orbit" cx="132" cy="72" rx="72" ry="25" transform="rotate(-20 132 72)" />
        <g className="passport-globe-preview__plane" transform="translate(192 47)">
          <path d="m0 0 11-6-4 9 4 4-2 2-6-2-4 4-2-1 2-6-3-2 4-2Z" fill="#FFF2D0" stroke="#E45B38" strokeWidth="1" />
        </g>
      </svg>
      {loadingState === 'error' && <span className="passport-globe-preview-status" role="status">Mapa temporalmente no disponible</span>}
    </span>
  )
}
