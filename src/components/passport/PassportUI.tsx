import type { Account, StampId } from '../../features/auth/models'
import type { MissionDefinition, StampDefinition } from '../../features/passport/service'
import type { ReactNode } from 'react'
import { StampArtwork } from './StampArtwork'
import { MissionArtwork } from './MissionArtwork'

export type PassportTab = 'passport' | 'stamps' | 'world' | 'missions' | 'history' | 'levels'

export function PassportHeader({
  account,
  isSubView = false,
  noticeOpen,
  onBack,
  onToggleNotice,
}: {
  readonly account: Account
  readonly isSubView?: boolean
  readonly noticeOpen: boolean
  readonly onBack: () => void
  readonly onToggleNotice: () => void
}) {
  const holderName = `${account.firstName} ${account.lastName}`.trim()
  return (
    <header className="passport-header">
      <button
        className="passport-back"
        onClick={onBack}
        aria-label={isSubView ? 'Volver al pasaporte' : 'Volver al inicio'}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>
      </button>
      <div className="passport-brand">
        <b>Pasaporte Financiero</b>
        <small>{holderName || 'Nexora'}</small>
      </div>
      <button className="passport-bell" onClick={onToggleNotice} aria-label="Notificaciones" aria-expanded={noticeOpen}>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M14 21h-4"/></svg>
      </button>
      <span className="passport-avatar" aria-hidden="true">{account.firstName[0]}{account.lastName[0]}</span>
      {noticeOpen && <div className="passport-notice" role="status"><b>Todo al día</b><p>No tienes notificaciones nuevas.</p></div>}
    </header>
  )
}

const NAV_ITEMS: ReadonlyArray<{ readonly id: PassportTab; readonly path: string; readonly label: string }> = [
  { id:'passport', path:'M6 3h11a2 2 0 0 1 2 2v16H8a2 2 0 0 1-2-2V3Zm4 0v18m3-13h3m-3 4h3', label:'Pasaporte' },
  { id:'stamps', path:'m12 3 2.6 5.3L20 9l-4 4 .9 5.7L12 16l-4.9 2.7L8 13 4 9l5.4-.7L12 3Z', label:'Sellos' },
  { id:'world', path:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c4 4 4 14 0 18M12 3c-4 4-4 14 0 18', label:'Mundo' },
  { id:'missions', path:'M9 4h6l1 3h3v14H5V7h3l1-3Zm0 8 2 2 4-4m-6 8h6', label:'Misiones' },
  { id:'history', path:'M12 8v5l3 2m6-3a9 9 0 1 1-3-6.7M18 3v4h-4', label:'Historia' },
  { id:'levels', path:'M4 19h16M6 16V9h4v7m4 0V5h4v11', label:'Niveles' },
]

export function PassportNavigation({ active, onSelect }: { readonly active: PassportTab; readonly onSelect: (tab: PassportTab) => void }) {
  return <nav className="passport-nav" aria-label="Secciones del pasaporte">{NAV_ITEMS.map(item => <button key={item.id} aria-current={active === item.id ? 'page' : undefined} className={active === item.id ? 'active' : ''} onClick={() => onSelect(item.id)}><svg aria-hidden="true" viewBox="0 0 24 24"><path d={item.path}/></svg>{item.label}</button>)}</nav>
}

export function PassportProgressBar({ value, label }: { readonly value: number; readonly label: string }) {
  const safeValue = Math.max(0, Math.min(100, value))
  return <div className="passport-meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(safeValue)}><i style={{ width:`${safeValue}%` }} /></div>
}

export function StampCard({ definition, earned, onSelect }: { readonly definition: StampDefinition; readonly earned: boolean; readonly onSelect: (id: StampId) => void }) {
  return <button className={`stamp-card ${earned ? 'earned' : ''}`} onClick={() => onSelect(definition.id)}><span><StampArtwork id={definition.id} animated={earned} /></span><i aria-hidden="true">{earned ? '✓' : '⌑'}</i><b>{definition.name}</b><small>{earned ? 'Obtenido' : 'Pendiente'}</small></button>
}

export function MissionCard({ mission, completed, unavailable, onOpen }: { readonly mission: MissionDefinition; readonly completed: boolean; readonly unavailable: boolean; readonly onOpen: (id: string) => void }) {
  return <article className={`mission-card ${completed ? 'completed' : ''} ${unavailable ? 'unavailable' : ''}`}><MissionArtwork id={mission.id} /><div><b>{mission.title}</b><p>{mission.description}</p><small>{completed ? 'Completada · 100%' : unavailable ? 'Integración pendiente' : 'Lista para comenzar'}</small><PassportProgressBar value={completed ? 100 : 0} label={`Progreso de ${mission.title}`} /></div><button disabled={completed || unavailable} onClick={() => onOpen(mission.id)}>{completed ? 'Lista' : unavailable ? 'Próximamente' : 'Abrir'}</button></article>
}

export function PassportEmptyState({ icon = '◎', title, description, action }: { readonly icon?: string; readonly title: string; readonly description: string; readonly action?: ReactNode }) {
  return <div className="passport-empty"><span aria-hidden="true">{icon}</span><b>{title}</b><p>{description}</p>{action}</div>
}
