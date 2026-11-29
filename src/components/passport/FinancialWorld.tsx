import { useMemo, useState } from 'react'
import type { CountryCode, CurrencyCode, FinancialPassport, PassportEvent } from '../../features/auth/models'
import { nexoraServices } from '../../lib/nexora-services'

interface CountryInfo { readonly code: CountryCode; readonly name: string; readonly flag: string; readonly latitude: number; readonly longitude: number }

const COUNTRY_INFO: Record<CountryCode, CountryInfo> = {
  AR: { code:'AR', name:'Argentina', flag:'🇦🇷', latitude:-34.6, longitude:-58.4 },
  BR: { code:'BR', name:'Brasil', flag:'🇧🇷', latitude:-15.8, longitude:-47.9 },
  CL: { code:'CL', name:'Chile', flag:'🇨🇱', latitude:-33.4, longitude:-70.7 },
  CO: { code:'CO', name:'Colombia', flag:'🇨🇴', latitude:4.7, longitude:-74.1 },
  ES: { code:'ES', name:'España', flag:'🇪🇸', latitude:40.4, longitude:-3.7 },
  MX: { code:'MX', name:'México', flag:'🇲🇽', latitude:19.4, longitude:-99.1 },
  PE: { code:'PE', name:'Perú', flag:'🇵🇪', latitude:-12.0, longitude:-77.0 },
  US: { code:'US', name:'Estados Unidos', flag:'🇺🇸', latitude:38.9, longitude:-77.0 },
}

const isCountryCode = (value: string | undefined): value is CountryCode => Boolean(value && value in COUNTRY_INFO)
const project = ({ longitude, latitude }: CountryInfo) => ({ x: (longitude + 180) / 360 * 800, y: (90 - latitude) / 180 * 400 })

interface FinancialWorldProps {
  readonly passport: FinancialPassport
  readonly originCountry: CountryCode
  readonly locale: string
  readonly onHistory: () => void
  readonly onGlobalExplorer: () => void
}

export function FinancialWorld({ passport, originCountry, locale, onHistory, onGlobalExplorer }: FinancialWorldProps) {
  const [selectedCountry, setSelectedCountry] = useState<CountryCode | null>(null)
  const operations = useMemo(() => passport.events.filter(event => event.type === 'international_transfer_completed'), [passport.events])
  const foreignCountries = useMemo(() => [...new Set(operations.flatMap(event => [event.metadata?.originCountry, event.metadata?.destinationCountry]).filter(isCountryCode).filter(code => code !== originCountry))], [operations, originCountry])
  const activeCurrencies = nexoraServices.passport.getCurrencies(passport)
  const mapCountries = [originCountry, ...foreignCountries]
  const planningComplete = passport.events.some(event => event.type === 'international_planning_completed')
  const explorerProgress = planningComplete ? 100 : 0
  const selectedOperations = selectedCountry ? operations.filter(event => event.metadata?.originCountry === selectedCountry || event.metadata?.destinationCountry === selectedCountry) : []

  return <div className="financial-world">
    <div className="passport-title financial-world__title"><small>MI MUNDO FINANCIERO</small><h1>Conexiones verificadas</h1><p>{operations.length ? 'Tus operaciones han creado un mapa global de experiencia financiera.' : 'Tu historia financiera comienza aquí. Descubre cómo Nexora conecta tu dinero con el mundo.'}</p></div>
    <FinancialWorldMap originCountry={originCountry} countries={mapCountries} operations={operations} selectedCountry={selectedCountry} onSelect={setSelectedCountry} />
    <WorldStats countries={foreignCountries.length} currencies={activeCurrencies.length} operations={operations.length} />
    <button className="global-explorer" onClick={onGlobalExplorer}>
      <span className="global-explorer__icon">◎</span><span><b>Explorador global</b><small>{planningComplete ? 'Misión de planificación completada' : 'Completa la misión de planificación internacional'}</small><i><em style={{ width:`${explorerProgress}%` }} /></i></span><strong>›</strong><small>{planningComplete ? 'Completada' : 'Pendiente'}</small>
    </button>
    {selectedCountry && <CountryDetail country={COUNTRY_INFO[selectedCountry]} operations={selectedOperations} locale={locale} onHistory={onHistory} onClose={() => setSelectedCountry(null)} />}
    {!operations.length && <section className="world-empty"><div><b>Tu mundo financiero está listo para crecer</b><p>Explora cómo funciona el dinero entre países y descubre las herramientas internacionales de Nexora.</p></div><button type="button" disabled title="Transferencia Global aún no está disponible">Transferencia Global · Próximamente</button></section>}
    <RecentConnections operations={operations} originCountry={originCountry} locale={locale} onHistory={onHistory} onSelect={setSelectedCountry} />
  </div>
}

function FinancialWorldMap({ originCountry, countries, operations, selectedCountry, onSelect }: { originCountry: CountryCode; countries: readonly CountryCode[]; operations: readonly PassportEvent[]; selectedCountry: CountryCode | null; onSelect: (country: CountryCode) => void }) {
  return <div className="financial-map" aria-label="Mapa de conexiones financieras verificadas">
    <svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="world-map-title">
      <title id="world-map-title">Mapa mundial con {countries.length-1} países conectados</title>
      <g className="financial-map__continents" aria-hidden="true">
        <path d="M52 88 92 48l92 8 61 38-20 45-53 10-23 45-40-19-14-47-42-12Z" />
        <path d="m184 208 47 16 34 59-22 81-30-8-18-70-30-42Z" />
        <path d="m350 72 50-23 68 14 35 28-27 21-48-10-22 28-44-14Z" />
        <path d="m382 142 74-19 57 31-15 95-37 74-42-18-15-78-36-43Z" />
        <path d="m475 92 81-45 105 31 80 61-26 43-90-1-47 38-57-32-11-49Z" />
        <path d="m650 282 56-28 60 38-17 46-67 3-38-30Z" />
        <path d="m727 215 21-9 18 16-13 20-24-5Z" />
      </g>
      <g className="financial-map__routes" aria-hidden="true">{operations.map(operation => {
        const from = operation.metadata?.originCountry, to = operation.metadata?.destinationCountry
        if (!isCountryCode(from) || !isCountryCode(to)) return null
        const a = project(COUNTRY_INFO[from]), b = project(COUNTRY_INFO[to]), midY = Math.min(a.y,b.y)-55
        return <path key={operation.id} d={`M ${a.x} ${a.y} Q ${(a.x+b.x)/2} ${midY} ${b.x} ${b.y}`} />
      })}</g>
      <g>{countries.map(code => {
        const country = COUNTRY_INFO[code], point = project(country), origin = code === originCountry, selected = code === selectedCountry
        return <g key={code} className={`financial-marker ${origin ? 'origin' : ''} ${selected ? 'selected' : ''}`} transform={`translate(${point.x} ${point.y})`} role="button" tabIndex={0} aria-label={`${country.name}, ${origin ? 'país de origen' : 'país conectado'}`} onClick={() => onSelect(code)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') onSelect(code) }}><circle r="12"/><circle r="4"/><g transform={`translate(${point.x > 570 ? -112 : 14} ${point.y < 90 ? 8 : -30})`}><rect width="104" height="28" rx="14"/><text x="10" y="19">{country.flag} {country.name}</text></g></g>
      })}</g>
    </svg>
  </div>
}

function WorldStats({ countries, currencies, operations }: { countries:number; currencies:number; operations:number }) {
  return <div className="world-stat-grid"><article><span>◎</span><b>{countries}</b><small>Países<br/>conectados</small></article><article><span>▤</span><b>{currencies}</b><small>Monedas<br/>activas</small></article><article><span>⇄</span><b>{operations}</b><small>Operaciones<br/>internacionales</small></article></div>
}

function CountryDetail({ country, operations, locale, onHistory, onClose }: { country:CountryInfo; operations:readonly PassportEvent[]; locale:string; onHistory:()=>void; onClose:()=>void }) {
  const dates = operations.map(item => Date.parse(item.occurredAt)).sort((a,b)=>a-b)
  const currencies = [...new Set(operations.map(item => item.metadata?.currency).filter((value): value is CurrencyCode => Boolean(value)))]
  return <section className="country-detail" aria-live="polite"><button className="country-detail__close" onClick={onClose} aria-label="Cerrar detalle">×</button><span>{country.flag}</span><div><b>{country.name}</b><p>{operations.length} {operations.length === 1 ? 'operación completada' : 'operaciones completadas'} · {currencies.join(', ') || 'Moneda no registrada'}</p>{dates.length > 0 && <small>Primera: {new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(dates[0])} · Última: {new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(dates.at(-1))}</small>}<button onClick={onHistory}>Consultar historial</button></div></section>
}

function RecentConnections({ operations, originCountry, locale, onHistory, onSelect }: { operations:readonly PassportEvent[]; originCountry:CountryCode; locale:string; onHistory:()=>void; onSelect:(country:CountryCode)=>void }) {
  return <section className="recent-connections"><header><h2>Últimas conexiones</h2><button onClick={onHistory}>Ver historial →</button></header>{operations.length ? <div>{[...operations].sort((a,b)=>Date.parse(b.occurredAt)-Date.parse(a.occurredAt)).slice(0,3).map(operation => { const code = operation.metadata?.destinationCountry === originCountry ? operation.metadata?.originCountry : operation.metadata?.destinationCountry; if (!isCountryCode(code)) return null; const country = COUNTRY_INFO[code]; return <button className="recent-connection" key={operation.id} onClick={()=>onSelect(code)}><span>{country.flag}</span><span><b>{country.name}</b><small>Transferencia internacional</small></span><span><em>✓ Verificada</em><time>{new Intl.DateTimeFormat(locale,{dateStyle:'short',timeStyle:'short'}).format(new Date(operation.occurredAt))}</time></span></button> })}</div> : <div className="recent-connections__empty"><b>Todavía no tienes conexiones internacionales</b><p>Cuando completes una operación internacional verificada, aparecerá en este historial.</p></div>}</section>
}
