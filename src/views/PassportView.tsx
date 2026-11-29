import { lazy, Suspense, useState, type CSSProperties, type FormEvent } from 'react'
import type { Account, FinancialPassport, PassportEventType, StampId } from '../features/auth/models'
import { MISSIONS, STAMP_DEFINITIONS } from '../features/passport/service'
import { nexoraServices } from '../lib/nexora-services'
import { MissionCard, PassportEmptyState, PassportHeader, PassportNavigation, PassportProgressBar, StampCard, type PassportTab } from '../components/passport/PassportUI'
import './PassportView.css'
import { StampArtwork } from '../components/passport/StampArtwork'
import { PassportBookCover } from '../components/passport/PassportBookCover'
import { MissionArtwork } from '../components/passport/MissionArtwork'
import { ContextualGuide } from '../components/preferences/ContextualGuide'

const FinancialWorld = lazy(async () => {
  const module = await import('../components/passport/FinancialWorld')
  return { default: module.FinancialWorld }
})

const PassportGlobePreview = lazy(async () => {
  const module = await import('../components/passport/PassportGlobePreview')
  return { default: module.PassportGlobePreview }
})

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
  const [historyFilter, setHistoryFilter] = useState<'all'|'stamps'|'missions'|'operations'>('all')
  if (!passport) return <main className="nx-passport passport-shell"><button className="passport-back" onClick={onBack}>← Volver</button><PassportEmptyState title="Tu pasaporte aún no está listo" description="Finaliza la activación de tu cuenta para crearlo." /></main>
  const level = nexoraServices.passport.getLevel(passport)
  const countries = nexoraServices.passport.getCountries(passport)
  const currencies = nexoraServices.passport.getCurrencies(passport)
  const earned = new Map(passport.stamps.map(s => [s.id, s]))
  const activeEarnedCount = STAMP_DEFINITIONS.filter(definition => earned.has(definition.id)).length
  const visibleStamps = STAMP_DEFINITIONS.filter(def => filter === 'all' || (filter === 'earned') === earned.has(def.id))
  const nextMission = MISSIONS.find(m => m.id !== 'security' && !passport.events.some(e => e.type === m.eventType))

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
    <ContextualGuide module="passport" suggestedStep={tab === 'passport' ? 0 : tab === 'stamps' ? 1 : tab === 'world' ? 2 : 3} contextNote={tab === 'passport' ? `Tu pasaporte tiene ${activeEarnedCount} de 20 sellos verificados.` : tab === 'stamps' ? 'Compara sellos obtenidos y bloqueados; abre cualquiera para consultar su requisito.' : tab === 'world' ? 'El mapa muestra únicamente países y rutas de operaciones registradas.' : tab === 'missions' ? 'Selecciona una misión disponible y completa sus pasos para registrar el aprendizaje.' : tab === 'history' ? 'Filtra los acontecimientos registrados por tipo.' : 'Revisa tu nivel actual y los sellos necesarios para avanzar.'} />
    <PassportHeader account={account} noticeOpen={noticeOpen} onBack={onBack} onToggleNotice={() => setNoticeOpen(value => !value)} />
    <section className="passport-content">
      {tab === 'passport' && <>
        <article className="passport-cover">
          <div className="passport-cover__copy">
            <small>PASAPORTE FINANCIERO</small>
            <h1>Tu Pasaporte<br/>Financiero</h1>
            <p>Conecta, transfiere y crece sin fronteras.</p>
            <span className="passport-status"><i />{passport.status === 'initialized' ? 'Activo' : 'Pendiente'}</span>
          </div>
          <div className="passport-object" aria-label="Pasaporte Nexora tridimensional">
            <span className="passport-object__globe" aria-hidden="true"><i /><i /><i /></span>
            <span className="passport-object__orbit passport-object__orbit--one" aria-hidden="true" />
            <span className="passport-object__orbit passport-object__orbit--two" aria-hidden="true" />
            <PassportBookCover />
          </div>
          <div className="passport-cover-grid">
            <span><b>★</b><small>NIVEL</small><strong>{level.level}</strong></span>
            <span><b>✦</b><small>SELLOS</small><strong>{activeEarnedCount} / 20</strong></span>
            <span><b>◎</b><small>PAÍSES</small><strong>{countries.length}</strong></span>
            <span><b>▥</b><small>MONEDAS</small><strong>{currencies.length}</strong></span>
          </div>
        </article>
        <article className="passport-progress passport-progress--premium">
          <div className="passport-progress__ring" style={{ '--passport-progress': `${level.totalProgress * 3.6}deg` } as CSSProperties}><span className="passport-progress__value">{level.totalProgress}%</span></div>
          <div className="passport-progress__copy">
            <b>Progreso del pasaporte</b>
            <small>{activeEarnedCount} de 20 sellos obtenidos</small>
            <PassportProgressBar value={level.totalProgress} label="Progreso total del pasaporte" />
            <small>{level.level >= 6 ? 'Has alcanzado el máximo nivel' : `${level.nextAt - activeEarnedCount} sellos para ${level.level === 5 ? 'Leyenda Nexora' : 'el próximo nivel'}`}</small>
            <button className="passport-evolution-link" onClick={() => setTab('levels')}>Ver evolución financiera ›</button>
          </div>
        </article>
        <section className="passport-home-explore" aria-label="Explora tu pasaporte">
          <button className="passport-world-entry" onClick={() => setTab('world')} aria-label="Explorar tus conexiones globales en el mapa">
            <span className="passport-home-entry__heading"><small>MI MUNDO NEXORA</small><b>Explora tus conexiones</b></span>
            <span className="passport-feature-artwork">
              <Suspense fallback={<span className="passport-globe-preview-placeholder" aria-hidden="true" />}>
                <PassportGlobePreview originCountry={account.preferences.countryCode} passport={passport} />
              </Suspense>
            </span>
            <span className="passport-feature-description">Descubre tu mapa financiero global</span>
            <strong className="passport-feature-action">Ver mapa <i aria-hidden="true">→</i></strong>
          </button>
          {nextMission
            ? <button className="passport-mission-entry" onClick={() => { setTab('missions'); setActiveMission(nextMission.id) }} aria-label={`Comenzar misión: ${nextMission.title}`}>
              <span className="passport-home-entry__heading"><small>PRÓXIMA MISIÓN</small><b>{nextMission.title}</b></span>
              <span className="passport-feature-artwork"><MissionArtwork id={nextMission.id} /></span>
              <span className="passport-feature-description">{nextMission.description}</span>
              <strong className="passport-feature-action passport-feature-action--coral">Abrir misión <i aria-hidden="true">→</i></strong>
            </button>
            : <article className="passport-mission-entry passport-mission-entry--complete">
              <span className="passport-home-entry__heading"><small>PRÓXIMA MISIÓN</small><b>Recorrido completado</b></span>
              <span className="passport-feature-artwork"><MissionArtwork id="education" /></span>
              <span className="passport-feature-description">Has terminado todas las misiones disponibles.</span>
              <strong className="passport-feature-action">¡Gran trabajo!</strong>
            </article>}
        </section>
        <section className="passport-latest" aria-labelledby="latest-stamps-title">
          <div><h2 id="latest-stamps-title">Mis Sellos <span>{activeEarnedCount} / 20</span></h2><button onClick={() => setTab('stamps')}>Ver todos ›</button></div>
          <div>{[...STAMP_DEFINITIONS].slice(0,4).map(definition => {
            const earned = passport.stamps.some(stamp => stamp.id === definition.id)
            return <button className={earned ? 'earned' : ''} key={definition.id} onClick={() => setSelectedStamp(definition.id)}><span><StampArtwork id={definition.id} animated={earned} /></span><b>{definition.name}</b>{!earned && <i aria-label="Pendiente">⌑</i>}</button>
          })}</div>
        </section>
      </>}
      {tab === 'stamps' && <>
        <div className="passport-title"><small>COLECCIÓN</small><h1>Colección de sellos</h1><p>Cada sello nace de una actividad verificada.</p></div>
        <article className="stamp-collection-hero"><div><small>NEXORA</small><b>Mis sellos financieros</b><span>{activeEarnedCount} <em>/ 20 obtenidos</em></span></div><StampArtwork id="global-legend" animated={activeEarnedCount>0}/><i className="stamp-hero-spark stamp-hero-spark--one"/><i className="stamp-hero-spark stamp-hero-spark--two"/></article>
        <article className="collection-progress" aria-label={`${earned.size} de 20 sellos obtenidos`}>
          <div><b>{activeEarnedCount} de 20 sellos</b><span>{Math.round(activeEarnedCount / 20 * 100)}%</span></div>
          <PassportProgressBar value={activeEarnedCount / 20 * 100} label="Progreso de la colección" />
        </article>
        <div className="stamp-filters" role="group" aria-label="Filtrar sellos">
          {(['all','earned','pending'] as const).map(value => {
            const count = value === 'all' ? 20 : value === 'earned' ? activeEarnedCount : 20-activeEarnedCount
            return <button className={filter === value ? 'active' : ''} onClick={() => setFilter(value)} key={value}><span>{value === 'all' ? 'Todos' : value === 'earned' ? 'Obtenidos' : 'Bloqueados'}</span><b>{count}</b></button>
          })}
        </div>
        {visibleStamps.length > 0 ? <div className="stamp-grid">{visibleStamps.map(def => {
          const item = earned.get(def.id)
          return <StampCard key={def.id} definition={def} earned={Boolean(item)} onSelect={setSelectedStamp} />
        })}</div> : <PassportEmptyState icon="✦" title="No hay sellos en esta vista" description="Prueba otro filtro para continuar explorando." />}
      </>}
      {tab === 'world' && <Suspense fallback={<PassportEmptyState title="Cargando tu mundo" description="Estamos preparando el mapa financiero." />}><FinancialWorld passport={passport} originCountry={account.preferences.countryCode} locale={account.preferences.locale} onHistory={() => setTab('history')} /></Suspense>}
      {tab === 'missions' && <><div className="mission-hero"><div><small>MISIONES FINANCIERAS</small><h1>Completa retos y avanza</h1><p>Tu recorrido financiero tiene nuevos horizontes.</p></div><svg viewBox="0 0 170 110" aria-hidden="true"><path d="M8 98 42 58l20 18 38-60 62 82Z"/><path d="M42 98 68 70l24 28Z"/><path d="M96 37l8-18 8 17-8 7Z"/><path className="mission-hero-path" d="M20 102Q72 74 122 44"/></svg></div><Missions passport={passport} onOpen={setActiveMission}/></>}
      {tab === 'history' && <>
        <div className="passport-title"><small>HISTORIA</small><h1>Mi historia financiera</h1><p>Tu recorrido y logros en Nexora Passport.</p></div>
        <div className="history-filters" role="group" aria-label="Filtrar historia">{(['all','stamps','missions','operations'] as const).map(value=><button key={value} className={historyFilter===value?'active':''} onClick={()=>setHistoryFilter(value)}>{value==='all'?'Todo':value==='stamps'?'Sellos':value==='missions'?'Misiones':'Operaciones'}</button>)}</div>
        <ol className="passport-timeline">{[...passport.events].filter(event=>historyFilter==='all'||(historyFilter==='missions'&&MISSIONS.some(m=>m.eventType===event.type))||(historyFilter==='operations'&&['international_transfer_completed','transfer_received','currency_exchange_completed'].includes(event.type))||(historyFilter==='stamps'&&passport.stamps.some(stamp=>stamp.sourceEventId===event.id))).sort((a,b) => Date.parse(b.occurredAt)-Date.parse(a.occurredAt)).map(event => <li key={event.id}><i /><div><b>{eventLabels[event.type]}</b><time>{new Intl.DateTimeFormat(account.preferences.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(event.occurredAt))}</time></div></li>)}</ol>
        {passport.events.length===0&&<PassportEmptyState icon="◎" title="Tu historia está por comenzar" description="Las actividades verificadas aparecerán aquí." />}
      </>}
      {tab === 'levels' && <PassportLevels passport={passport}/>}
    </section>
    <PassportNavigation active={tab} onSelect={setTab} />
    {selectedStamp && <StampDialog id={selectedStamp} passport={passport} onClose={() => setSelectedStamp(null)} />}
    {celebrationQueue[0] && <Celebration id={celebrationQueue[0]} passport={passport} onPassport={() => { setCelebrationQueue(queue => queue.slice(1)); setTab('passport') }} onClose={() => setCelebrationQueue(queue => queue.slice(1))} />}
    {activeMission && <MissionFlow id={activeMission} currency={account.preferences.primaryCurrency} onClose={() => setActiveMission(null)} onComplete={completeMission} />}
  </main>
}

function PassportLevels({ passport }: { passport: FinancialPassport }) {
  const level=nexoraServices.passport.getLevel(passport)
  const count=nexoraServices.passport.getInitialPassport(passport.ownerId)?.stamps.filter(stamp=>STAMP_DEFINITIONS.some(def=>def.id===stamp.id)).length ?? passport.stamps.length
  const levels=[
    {n:1,name:'Viajero inicial',range:'0–3',class:'mint',symbol:'◆'},
    {n:2,name:'Explorador financiero',range:'4–7',class:'turquoise',symbol:'◈'},
    {n:3,name:'Viajero internacional',range:'8–11',class:'coral',symbol:'✈'},
    {n:4,name:'Ciudadano sin fronteras',range:'12–15',class:'violet',symbol:'◎'},
    {n:5,name:'Embajador Nexora',range:'16–19',class:'gold',symbol:'♛'},
    {n:6,name:'Leyenda Nexora',range:'20',class:'legend',symbol:'♕'},
  ] as const
  return <>
    <div className="passport-title"><small>EVOLUCIÓN FINANCIERA</small><h1>Tu recorrido Nexora</h1><p>Conoce los niveles de tu pasaporte y sigue avanzando.</p></div>
    <article className="level-current"><div className={`level-medal level-medal--${levels[level.level-1].class}`}><span>{levels[level.level-1].symbol}</span></div><div><small>NIVEL ACTUAL · {level.level}</small><h2>{level.name}</h2><b>{count} de 20 sellos</b><PassportProgressBar value={level.totalProgress} label="Progreso de evolución"/><small>{level.level===6?'Nivel máximo alcanzado':`${level.nextAt-count} sellos para el siguiente nivel`}</small></div></article>
    <section className="level-list">{levels.map(item=>{
      const state=item.n<level.level?'earned':item.n===level.level?'current':'pending'
      return <article className={`level-card level-card--${state}`} key={item.n}><div className={`level-medal level-medal--${item.class}`}><span>{item.symbol}</span></div><div><small>NIVEL {item.n}</small><b>{item.name}</b><span>{item.range} sellos</span></div><i>{state==='earned'?'✓':state==='current'?'Actual':'⌑'}</i></article>
    })}</section>
    <div className="level-landscape" aria-hidden="true"><svg viewBox="0 0 360 120"><path d="M0 120 72 50l38 36 74-72 54 64 42-38 80 80Z"/><path d="M0 120 72 50l38 36 74-72 54 64 42-38 80 80Z" fill="none" stroke="#b4dcd2" strokeWidth="2"/><path d="M78 110Q150 74 202 46t86-28" fill="none" stroke="#e45b38" strokeWidth="3" strokeDasharray="7 6"/><path d="m288 18 25 7-14 15Z" fill="#e45b38"/></svg></div>
  </>
}

function Missions({ passport, onOpen }: { passport: FinancialPassport; onOpen: (id: string) => void }) {
  const completed = MISSIONS.filter(m => passport.events.some(e => e.type === m.eventType)).length
  const progress = Math.round(completed / MISSIONS.length * 100)
  const [filter,setFilter]=useState<'available'|'upcoming'|'completed'>('available')
  const visible=MISSIONS.filter(m=>{
    const done=passport.events.some(e=>e.type===m.eventType)
    if(filter==='completed')return done
    if(filter==='upcoming')return !done&&m.id==='security'
    return !done&&m.id!=='security'
  })
  const availableCount=MISSIONS.filter(m=>m.id!=='security'&&!passport.events.some(e=>e.type===m.eventType)).length
  const upcomingCount=MISSIONS.filter(m=>m.id==='security'&&!passport.events.some(e=>e.type===m.eventType)).length
  return <><div className="passport-title"><small>MISIONES</small><h1>Misiones financieras</h1><p>Aprende, practica y gana nuevos sellos.</p></div><article className="mission-summary"><div><span>{completed} de {MISSIONS.length}</span><b>{progress}% completado</b></div><PassportProgressBar value={progress} label="Progreso general de misiones" /></article><div className="mission-filters" role="group" aria-label="Filtrar misiones">{(['available','upcoming','completed'] as const).map(value=><button key={value} className={filter===value?'active':''} onClick={()=>setFilter(value)}>{value==='available'?`Disponibles (${availableCount})`:value==='upcoming'?`Próximamente (${upcomingCount})`:`Completadas (${completed})`}</button>)}</div><div className="mission-list">{visible.map(m=>{const done=passport.events.some(e=>e.type===m.eventType),unavailable=m.id==='security';return <MissionCard key={m.id} mission={m} completed={done} unavailable={unavailable} onOpen={onOpen}/>})}{visible.length===0&&<PassportEmptyState icon="◎" title="No hay misiones en este estado" description="Completa una actividad para actualizar tu recorrido."/>}</div></>
}

function MissionFlow({ id, currency, onClose, onComplete }: { id: string; currency: string; onClose: () => void; onComplete: (id: string, type: PassportEventType, metadata?: Record<string,string>) => void }) {
  const mission = MISSIONS.find(m => m.id === id)!
  const [error, setError] = useState('')
  const [answer, setAnswer] = useState('')
  const [quizValidated, setQuizValidated] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('')
    const data = new FormData(event.currentTarget)
    if (id === 'education') {
      if (!answer) return setError('Selecciona una respuesta para continuar.')
      setQuizValidated(true)
      if (answer !== 'save') return setError('La respuesta no es correcta. Recuerda que ahorrar significa separar una parte antes de gastar.')
      onComplete(id, mission.eventType)
      return
    }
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
  return <div className="passport-modal mission-modal" role="dialog" aria-modal="true" aria-labelledby="mission-title"><div><button className="modal-close" onClick={onClose} aria-label="Cerrar">×</button><div className="mission-modal__header"><span aria-hidden="true">◉</span><div><small>MISIÓN {id === 'education' ? 'EDUCATIVA' : 'FINANCIERA'}</small><h2 id="mission-title">{mission.title}</h2></div></div><div className="mission-modal__progress"><span>Pregunta 1 de 1</span><i><b /></i></div><form onSubmit={submit}>
    {id === 'education' && <>
      <div className="lesson-card"><span aria-hidden="true">▰</span><div><b>La base de un presupuesto</b><p>El ingreso es lo que recibes. Los gastos son lo que utilizas. Ahorrar significa separar una parte para una meta o imprevisto antes de gastar.</p></div></div>
      <fieldset className="mission-answers"><legend>¿Qué acción construye un ahorro responsable?</legend>
        <label className={`mission-answer ${answer === 'spend' ? 'selected' : ''} ${quizValidated && answer === 'spend' ? 'incorrect' : ''}`}>
          <input type="radio" name="quiz" value="spend" checked={answer === 'spend'} onChange={() => { setAnswer('spend'); setQuizValidated(false); setError('') }} />
          <i aria-hidden="true">A</i><span>Gastar primero y guardar lo que sobre</span>{quizValidated && answer === 'spend' && <b aria-hidden="true">×</b>}
        </label>
        <label className={`mission-answer ${answer === 'save' ? 'selected' : ''} ${quizValidated && answer === 'save' ? 'correct' : ''}`}>
          <input type="radio" name="quiz" value="save" checked={answer === 'save'} onChange={() => { setAnswer('save'); setQuizValidated(false); setError('') }} />
          <i aria-hidden="true">B</i><span>Separar una parte del ingreso según el presupuesto</span>{quizValidated && answer === 'save' && <b aria-hidden="true">✓</b>}
        </label>
      </fieldset>
    </>}
    {id === 'budget' && <><p>Distribuye un ingreso virtual. No se moverá dinero real.</p><label>Ingreso virtual <input name="income" type="number" min="1" required /></label><div className="form-grid"><label>Necesidades <input name="needs" type="number" min="0" required /></label><label>Gastos personales <input name="personal" type="number" min="0" required /></label><label>Ahorro <input name="savings" type="number" min="0" required /></label></div></>}
    {id === 'goal' && <><p>Esta meta se registra en el prototipo; el módulo Bolsillo aún no está disponible.</p><label>Nombre de la meta <input name="name" required /></label><label>Categoría <select name="category"><option>Viaje</option><option>Educación</option><option>Vivienda</option><option>Emergencia</option></select></label><label>Monto objetivo ({currency}) <input name="amount" type="number" min="1" required /></label><label>Fecha estimada (opcional) <input name="date" type="date" /></label></>}
    {id === 'exchange' && <><p>Simulación educativa: 1 USD = 4.000 {currency}. No es una cotización real.</p><label>Monto en {currency}<input name="amount" type="number" min="1" required /></label><div className="rate-note">La conversión estimada se calcula antes de comisiones. Una operación real puede variar.</div></>}
    {id === 'planning' && <><p>Construye un presupuesto internacional virtual.</p><label>Propósito <select name="purpose"><option value="travel">Viaje</option><option value="study">Estudios</option><option value="home">Vivienda</option><option value="family">Apoyo familiar</option></select></label><label>Destino <select name="country" required><option value="">Selecciona</option><option value="ES">España</option><option value="MX">México</option><option value="US">Estados Unidos</option><option value="BR">Brasil</option></select></label><label>Presupuesto ({currency}) <input name="amount" type="number" min="1" required /></label></>}
    {error && <p className="mission-error" role="alert">{error}</p>}<button className="mission-submit" type="submit" disabled={id === 'education' && !answer}>{id === 'education' ? 'Validar respuesta' : 'Validar y completar'}</button>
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
