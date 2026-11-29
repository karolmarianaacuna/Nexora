import { useState, type FormEvent } from 'react'
import type { Account, FinancialPassport, PassportEventType, StampId } from '../features/auth/models'
import { MISSIONS, STAMP_DEFINITIONS } from '../features/passport/service'
import { nexoraServices } from '../lib/nexora-services'
import { FinancialWorld } from '../components/passport/FinancialWorld'
import { MissionCard, PassportEmptyState, PassportHeader, PassportNavigation, PassportProgressBar, StampCard, type PassportTab } from '../components/passport/PassportUI'
import './PassportView.css'
import { StampArtwork } from '../components/passport/StampArtwork'

type StampFilter = 'all' | 'earned' | 'pending'

const eventLabels: Record<PassportEventType, string> = {
  account_activated: 'Cuenta activada', wallet_activated: 'Billetera creada', security_configured: 'Seguridad configurada', budget_organized: 'Presupuesto organizado', savings_goal_created: 'Meta de ahorro creada', savings_goal_completed: 'Meta de ahorro completada', education_completed: 'Lección financiera completada', exchange_lesson_completed: 'Lección de tasas completada', international_planning_completed: 'Plan internacional creado', international_transfer_completed: 'Operación internacional completada', protection_activated: 'Protección activada', family_home_started: 'Plan de vivienda iniciado', smart_route_used: 'Smart Route utilizado',
  currency_exchange_completed: 'Conversión de moneda completada', transfer_received: 'Transferencia recibida',
}

export function PassportView({ account, onBack }: { readonly account: Account; readonly onBack: () => void }) {
  const [passport, setPassport] = useState(() => nexoraServices.passport.getInitialPassport(account.id))
  const [tab, setTab] = useState<PassportTab>('passport')
  const [selectedStamp, setSelectedStamp] = useState<StampId | null>(null)
  const [celebrationQueue, setCelebrationQueue] = useState<StampId[]>([])
  const [filter, setFilter] = useState<StampFilter>('all')
  const [activeMission, setActiveMission] = useState<string | null>(null)
  const [noticeOpen, setNoticeOpen] = useState(false)
  if (!passport) return <main className="nx-passport passport-shell"><button className="passport-back" onClick={onBack}>← Volver</button><PassportEmptyState title="Tu pasaporte aún no está listo" description="Finaliza la activación de tu cuenta para crearlo." /></main>
  const level = nexoraServices.passport.getLevel(passport)
  const countries = nexoraServices.passport.getCountries(passport)
  const currencies = nexoraServices.passport.getCurrencies(passport)
  const earned = new Map(passport.stamps.map(s => [s.id, s]))
  const activeEarnedCount = STAMP_DEFINITIONS.filter(definition => earned.has(definition.id)).length
  const visibleStamps = STAMP_DEFINITIONS.filter(def => filter === 'all' || (filter === 'earned') === earned.has(def.id))
  const nextMission = MISSIONS.find(m => !passport.events.some(e => e.type === m.eventType))

  function completeMission(id: string, eventType: PassportEventType, metadata?: Record<string, string>) {
    if (!passport) return
    const before = new Set(passport.stamps.map(s => s.id))
    const updated = nexoraServices.passport.recordVerifiedEvent(account.id, eventType, `mission:${id}`, metadata)
    setPassport(updated)
    setActiveMission(null)
    const unlocked = updated.stamps.filter(stamp => !before.has(stamp.id)).map(stamp => stamp.id)
    if (unlocked.length) setCelebrationQueue(queue => [...queue, ...unlocked.filter(id => !queue.includes(id))])
  }

  return <main className={`nx-passport passport-shell passport-text-${account.preferences.accessibility.textSize} ${account.preferences.accessibility.highContrast ? 'passport-contrast' : ''}`}>
    <PassportHeader account={account} noticeOpen={noticeOpen} onBack={onBack} onToggleNotice={() => setNoticeOpen(value => !value)} />
    <section className="passport-content">
      {tab === 'passport' && <>
        <div className="passport-title passport-title--hero"><small>MI ESPACIO</small><h1>Tu pasaporte financiero</h1><p>Tu evolución financiera, sin fronteras.</p></div>
        <article className="passport-cover">
          <div className="passport-orbit" aria-hidden="true">◎</div><small>PASAPORTE FINANCIERO DIGITAL</small><h1>{account.displayName}</h1><p>{account.nexoraTag}</p>
          <div className="passport-cover-grid"><span>NIVEL <b>{level.level} · {level.name}</b></span><span>SELLOS <b>{activeEarnedCount} / 15</b></span><span>PAÍSES <b>{countries.length}</b></span><span>MONEDAS <b>{currencies.length}</b></span></div>
          <div className="passport-code">NXR · {passport.id.slice(0, 10).toUpperCase()}</div>
        </article>
        <article className="passport-progress"><div><small>Hacia el próximo nivel · {level.nextAt} sellos</small><b>{level.progress}%</b></div><PassportProgressBar value={level.progress} label="Progreso hacia el próximo nivel" /><small>Progreso total del pasaporte: {level.totalProgress}%</small></article>
        <article className="passport-next"><span>PRÓXIMA MISIÓN</span><b>{nextMission?.title ?? 'Todas las misiones completadas'}</b><p>{nextMission?.description ?? 'Has terminado el recorrido educativo actual.'}</p>{nextMission && <button onClick={() => { setTab('missions'); setActiveMission(nextMission.id) }}>Abrir misión →</button>}</article>
        <section className="passport-latest" aria-labelledby="latest-stamps-title">
          <div><h2 id="latest-stamps-title">Últimos sellos</h2><button onClick={() => setTab('stamps')}>Ver colección →</button></div>
          <div>{passport.stamps.length > 0 ? [...passport.stamps].slice(-3).reverse().map(stamp => { const definition = STAMP_DEFINITIONS.find(item => item.id === stamp.id); return definition ? <button key={stamp.id} onClick={() => setSelectedStamp(stamp.id)}><span><StampArtwork id={definition.id} animated /></span><b>{definition.name}</b></button> : null }) : <p>Tu primer sello aparecerá después de una actividad verificada.</p>}</div>
        </section>
        <section className="passport-shortcuts" aria-label="Accesos rápidos del pasaporte">
          <button onClick={() => setTab('stamps')}><span>✦</span><b>Sellos</b></button>
          <button onClick={() => setTab('world')}><span>◎</span><b>Mundo</b></button>
          <button onClick={() => setTab('history')}><span>⌁</span><b>Historia</b></button>
        </section>
      </>}
      {tab === 'stamps' && <>
        <div className="passport-title"><small>COLECCIÓN</small><h1>Mis sellos</h1><p>Cada sello nace de una actividad verificada.</p></div>
        <article className="collection-progress" aria-label={`${earned.size} de 12 sellos obtenidos`}>
          <div><b>{activeEarnedCount} de 15 sellos</b><span>{Math.round(activeEarnedCount / 15 * 100)}%</span></div>
          <PassportProgressBar value={activeEarnedCount / 15 * 100} label="Progreso de la colección" />
        </article>
        <div className="stamp-filters" role="group" aria-label="Filtrar sellos">
          {(['all','earned','pending'] as const).map(value => {
            const count = value === 'all' ? 15 : value === 'earned' ? activeEarnedCount : 15-activeEarnedCount
            return <button className={filter === value ? 'active' : ''} onClick={() => setFilter(value)} key={value}><span>{value === 'all' ? 'Todos' : value === 'earned' ? 'Obtenidos' : 'Pendientes'}</span><b>{count}</b></button>
          })}
        </div>
        {visibleStamps.length > 0 ? <div className="stamp-grid">{visibleStamps.map(def => {
          const item = earned.get(def.id)
          return <StampCard key={def.id} definition={def} earned={Boolean(item)} onSelect={setSelectedStamp} />
        })}</div> : <PassportEmptyState icon="✦" title="No hay sellos en esta vista" description="Prueba otro filtro para continuar explorando." />}
      </>}
      {tab === 'world' && <FinancialWorld passport={passport} originCountry={account.preferences.countryCode} locale={account.preferences.locale} onHistory={() => setTab('history')} onGlobalExplorer={() => setSelectedStamp('global-explorer')} />}
      {tab === 'missions' && <Missions passport={passport} onOpen={setActiveMission} />}
      {tab === 'history' && <><div className="passport-title"><small>HISTORIA</small><h1>Tu línea de tiempo</h1><p>Solo actividades registradas en esta cuenta.</p></div><ol className="passport-timeline">{[...passport.events].sort((a,b) => Date.parse(b.occurredAt)-Date.parse(a.occurredAt)).map(event => <li key={event.id}><i /><div><b>{eventLabels[event.type]}</b><time>{new Intl.DateTimeFormat(account.preferences.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(event.occurredAt))}</time></div></li>)}</ol></>}
    </section>
    <PassportNavigation active={tab} onSelect={setTab} />
    {selectedStamp && <StampDialog id={selectedStamp} passport={passport} onClose={() => setSelectedStamp(null)} />}
    {celebrationQueue[0] && <Celebration id={celebrationQueue[0]} passport={passport} onPassport={() => { setCelebrationQueue(queue => queue.slice(1)); setTab('passport') }} onClose={() => setCelebrationQueue(queue => queue.slice(1))} />}
    {activeMission && <MissionFlow id={activeMission} currency={account.preferences.primaryCurrency} onClose={() => setActiveMission(null)} onComplete={completeMission} />}
  </main>
}

function Missions({ passport, onOpen }: { passport: FinancialPassport; onOpen: (id: string) => void }) {
  const completed = MISSIONS.filter(m => passport.events.some(e => e.type === m.eventType)).length
  const progress = Math.round(completed / MISSIONS.length * 100)
  return <><div className="passport-title"><small>MISIONES</small><h1>Misiones financieras</h1><p>Aprende, practica y gana nuevos sellos.</p></div><article className="mission-summary"><div><span>{completed} de {MISSIONS.length}</span><b>{progress}% completado</b></div><PassportProgressBar value={progress} label="Progreso general de misiones" /></article><div className="mission-list">{MISSIONS.map(m => { const done = passport.events.some(e => e.type === m.eventType), unavailable = m.id === 'security'; return <MissionCard key={m.id} mission={m} completed={done} unavailable={unavailable} onOpen={onOpen} /> })}</div></>
}

function MissionFlow({ id, currency, onClose, onComplete }: { id: string; currency: string; onClose: () => void; onComplete: (id: string, type: PassportEventType, metadata?: Record<string,string>) => void }) {
  const mission = MISSIONS.find(m => m.id === id)!
  const [error, setError] = useState('')
  const [answer, setAnswer] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('')
    const data = new FormData(event.currentTarget)
    if (id === 'education' && answer !== 'save') return setError('Revisa la lección: ahorrar significa reservar parte del ingreso antes de gastar.')
    if (id === 'budget') {
      const income = Number(data.get('income')), needs = Number(data.get('needs')), personal = Number(data.get('personal')), savings = Number(data.get('savings'))
      if (income <= 0 || [needs,personal,savings].some(x => x < 0) || needs+personal+savings !== income) return setError('La distribución debe ser positiva y sumar exactamente el ingreso virtual.')
      return onComplete(id, mission.eventType, { income:String(income), needs:String(needs), personal:String(personal), savings:String(savings), currency })
    }
    if (id === 'goal') {
      const name = String(data.get('name') ?? '').trim(), amount = Number(data.get('amount'))
      if (name.length < 3 || amount <= 0) return setError('Escribe un nombre válido y un monto objetivo mayor que cero.')
      return onComplete(id, mission.eventType, { name, amount:String(amount), category:String(data.get('category')), currency })
    }
    if (id === 'exchange') {
      const amount = Number(data.get('amount'))
      if (amount <= 0) return setError('Ingresa un monto mayor que cero para completar la comparación.')
      return onComplete(id, mission.eventType, { amount:String(amount), from:currency, to:'USD', simulatedRate:'4000' })
    }
    if (id === 'planning') {
      const amount = Number(data.get('amount')), country = String(data.get('country') ?? '')
      if (amount <= 0 || !country) return setError('Selecciona un destino y asigna un presupuesto virtual.')
      return onComplete(id, mission.eventType, { amount:String(amount), destinationCountry:country, purpose:String(data.get('purpose')), currency })
    }
    onComplete(id, mission.eventType)
  }
  return <div className="passport-modal mission-modal" role="dialog" aria-modal="true" aria-labelledby="mission-title"><div><button className="modal-close" onClick={onClose} aria-label="Cerrar">×</button><small>MISIÓN INTERACTIVA</small><h2 id="mission-title">{mission.title}</h2><form onSubmit={submit}>
    {id === 'education' && <><div className="lesson-card"><b>La base de un presupuesto</b><p>El ingreso es lo que recibes. Los gastos son lo que utilizas. Ahorrar es reservar una parte para una meta o imprevisto. Un presupuesto te ayuda a decidir antes de gastar.</p></div><fieldset><legend>¿Qué acción construye un ahorro responsable?</legend><label><input type="radio" name="quiz" onChange={() => setAnswer('spend')} /> Gastar primero y guardar lo que sobre</label><label><input type="radio" name="quiz" onChange={() => setAnswer('save')} /> Separar una parte del ingreso según el presupuesto</label></fieldset></>}
    {id === 'budget' && <><p>Distribuye un ingreso virtual. No se moverá dinero real.</p><label>Ingreso virtual <input name="income" type="number" min="1" required /></label><div className="form-grid"><label>Necesidades <input name="needs" type="number" min="0" required /></label><label>Gastos personales <input name="personal" type="number" min="0" required /></label><label>Ahorro <input name="savings" type="number" min="0" required /></label></div></>}
    {id === 'goal' && <><p>Esta meta se registra en el prototipo; el módulo Bolsillo aún no está disponible.</p><label>Nombre de la meta <input name="name" required /></label><label>Categoría <select name="category"><option>Viaje</option><option>Educación</option><option>Vivienda</option><option>Emergencia</option></select></label><label>Monto objetivo ({currency}) <input name="amount" type="number" min="1" required /></label><label>Fecha estimada (opcional) <input name="date" type="date" /></label></>}
    {id === 'exchange' && <><p>Simulación educativa: 1 USD = 4.000 {currency}. No es una cotización real.</p><label>Monto en {currency}<input name="amount" type="number" min="1" required /></label><div className="rate-note">La conversión estimada se calcula antes de comisiones. Una operación real puede variar.</div></>}
    {id === 'planning' && <><p>Construye un presupuesto internacional virtual.</p><label>Propósito <select name="purpose"><option value="travel">Viaje</option><option value="study">Estudios</option><option value="home">Vivienda</option><option value="family">Apoyo familiar</option></select></label><label>Destino <select name="country" required><option value="">Selecciona</option><option value="ES">España</option><option value="MX">México</option><option value="US">Estados Unidos</option><option value="BR">Brasil</option></select></label><label>Presupuesto ({currency}) <input name="amount" type="number" min="1" required /></label></>}
    {error && <p className="mission-error" role="alert">{error}</p>}<button className="mission-submit" type="submit">Validar y completar</button>
  </form></div></div>
}

function StampDialog({ id, passport, onClose }: { id: StampId; passport: FinancialPassport; onClose: () => void }) {
  const def = STAMP_DEFINITIONS.find(x => x.id === id)!, stamp = passport.stamps.find(x => x.id === id)
  const outgoingCount = new Set(passport.events.filter(event => event.type === 'international_transfer_completed').map(event => event.referenceId)).size
  const currencyCount = new Set(passport.events.filter(event => event.type === 'wallet_activated').map(event => event.metadata?.currency).filter(Boolean)).size
  const target = id === 'frequent-sender' ? 11 : id === 'global-legend' ? 101 : id === 'multicurrency' ? 3 : 1
  const current = id === 'frequent-sender' || id === 'global-legend' ? outgoingCount : id === 'multicurrency' ? currencyCount : stamp ? 1 : 0
  const percent = Math.min(100, current / target * 100)
  return <div className="passport-modal" role="dialog" aria-modal="true" aria-labelledby="stamp-title"><div><button className="modal-close" onClick={onClose} aria-label="Cerrar">×</button><span className={`stamp-large ${stamp ? 'earned' : ''}`}><StampArtwork id={def.id} animated={Boolean(stamp)} /></span><small>{def.category.toUpperCase()}</small><h2 id="stamp-title">{def.name}</h2><p>{def.description}</p><div className="stamp-detail-status"><b>{stamp ? 'Obtenido' : 'Pendiente'}</b><span>{current} de {target}</span></div><PassportProgressBar value={percent} label={`Progreso de ${def.name}`} /><hr/><b>Cómo se obtiene</b><p>{def.condition}</p><small>{stamp ? `Obtenido el ${new Date(stamp.earnedAt).toLocaleDateString('es-CO')}` : 'Completa la actividad relacionada para avanzar'}</small><button className="stamp-detail-back" onClick={onClose}>Volver a la colección</button></div></div>
}

function Celebration({ id, passport, onPassport, onClose }: { id: StampId; passport: FinancialPassport; onPassport: () => void; onClose: () => void }) {
  const def = STAMP_DEFINITIONS.find(x => x.id === id)!, stamp = passport.stamps.find(x => x.id === id)!, level = nexoraServices.passport.getLevel(passport)
  return <div className={`passport-modal celebration ${id === 'global-legend' ? 'celebration--legend' : ''}`} role="dialog" aria-modal="true" aria-live="polite"><div><span className="stamp-large earned"><StampArtwork id={def.id} animated /></span><small>NUEVO SELLO</small><h2>{def.name}</h2><p>{def.description}</p><small>{new Date(stamp.earnedAt).toLocaleDateString('es-CO')} · Nivel {level.level}</small><PassportProgressBar value={level.totalProgress} label="Progreso total del pasaporte"/><div className="celebration-actions"><button onClick={onPassport}>Ver mi pasaporte</button><button onClick={onClose}>Continuar</button></div></div></div>
}
