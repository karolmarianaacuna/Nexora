import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { GUIDE_CONFIG, type GuideModule } from './guideConfig'

interface StoredGuide { readonly step: number; readonly status: 'active' | 'completed' | 'skipped' }

function storageKey(userId: string, module: GuideModule) { return `nexora:guide:${userId}:${module}` }

export function GuideHelpButton({ module, className = '' }: { readonly module:GuideModule;readonly className?:string }) {
  return <button className={`nx-guide-header-button ${className}`.trim()} onClick={() => window.dispatchEvent(new CustomEvent('nexora:open-guide',{ detail:module }))} type="button" aria-label="Abrir ayuda contextual">?</button>
}

export function ContextualGuide({ module, contextNote, suggestedStep = 0 }: { readonly module: GuideModule; readonly contextNote?: string;readonly suggestedStep?:number }) {
  const { account } = useAuth()
  const steps = GUIDE_CONFIG[module]
  const key = account ? storageKey(account.id, module) : ''
  const initial = useMemo<StoredGuide>(() => {
    if (!key || typeof window === 'undefined') return { step:0,status:'active' }
    try { return JSON.parse(window.localStorage.getItem(key) ?? '') as StoredGuide } catch { return { step:0,status:'active' } }
  }, [key])
  const [progress, setProgress] = useState(initial)
  const [open, setOpen] = useState(Boolean(account?.preferences.accessibility.experience === 'assisted' && account.preferences.accessibility.simpleExplanations && initial.status === 'active'))

  useEffect(() => { setProgress(initial);setOpen(Boolean(account?.preferences.accessibility.experience === 'assisted' && account.preferences.accessibility.simpleExplanations && initial.status === 'active')) }, [account?.preferences.accessibility.experience, account?.preferences.accessibility.simpleExplanations, initial])
  useEffect(() => {
    const openGuide = (event:Event) => {
      if ((event as CustomEvent<GuideModule>).detail !== module) return
      const next:StoredGuide = { step:0,status:'active' }
      setProgress(next)
      try { window.localStorage.setItem(key,JSON.stringify(next)) } catch { /* Conserva el avance en memoria. */ }
      setOpen(true)
    }
    window.addEventListener('nexora:open-guide',openGuide)
    return () => window.removeEventListener('nexora:open-guide',openGuide)
  }, [key,module])
  useEffect(() => {
    const safeStep = Math.min(Math.max(0, suggestedStep), steps.length - 1)
    if (progress.status !== 'active' || safeStep <= progress.step) return
    const next: StoredGuide = { step:safeStep,status:'active' }
    setProgress(next)
    try { window.localStorage.setItem(key, JSON.stringify(next)) } catch { /* Conserva el avance durante la sesión. */ }
  }, [key, progress.status, progress.step, steps.length, suggestedStep])
  if (!account) return null

  function save(next: StoredGuide) {
    setProgress(next)
    try { window.localStorage.setItem(key, JSON.stringify(next)) } catch { /* La guía sigue disponible en la sesión. */ }
  }
  const step = steps[Math.min(progress.step, steps.length - 1)]
  const visible = account.preferences.accessibility.simpleExplanations || open
  if (!open || !visible) return null

  return <aside className={`nx-guide nx-guide--${module}${open ? ' is-open' : ''}`} aria-label={`Guía de ${module}`}>
    <div className="nx-guide__card">
      <header><span>GUÍA NEXORA</span><button onClick={() => setOpen(false)} type="button" aria-label="Cerrar guía">×</button></header>
      <div className="nx-guide__progress" aria-label={`Paso ${progress.step + 1} de ${steps.length}`}>{steps.map((_,index)=><i className={index <= progress.step ? 'active' : ''} key={index}/>)}</div>
      <h2>{step.title}</h2><p>{contextNote ?? step.body}</p><strong>{step.action}</strong>
      <footer>
        <button className="nx-guide__skip" onClick={() => { save({ step:progress.step,status:'skipped' });setOpen(false) }} type="button">Omitir guía</button>
        {progress.step > 0 && <button onClick={() => save({ step:progress.step - 1,status:'active' })} type="button">Anterior</button>}
        <button className="nx-guide__next" onClick={() => { if(progress.step === steps.length-1){save({step:progress.step,status:'completed'});setOpen(false)}else save({step:progress.step+1,status:'active'}) }} type="button">{progress.step === steps.length-1 ? 'Entendido' : 'Siguiente'}</button>
      </footer>
    </div>
  </aside>
}
