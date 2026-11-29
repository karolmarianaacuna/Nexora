import type { StampId } from '../../features/auth/models'

export function StampArtwork({ id, animated = false }: { readonly id: StampId; readonly animated?: boolean }) {
  const common = { fill:'none', stroke:'currentColor', strokeWidth:1.8, strokeLinecap:'round' as const, strokeLinejoin:'round' as const }
  return <svg className={`stamp-art stamp-art--${id}${animated ? ' is-animated' : ''}`} viewBox="0 0 64 64" role="img" aria-label={`Ilustración ${id}`}>
    {['protected','future-home','global-legend'].includes(id) ? <path className="stamp-art__ring" d="M32 3 56 13v20c0 14-10 23-24 28C18 56 8 47 8 33V13L32 3Z"/> : ['organized','learner','first-step'].includes(id) ? <rect className="stamp-art__ring" x="5" y="5" width="54" height="54" rx="13"/> : <circle className="stamp-art__ring" cx="32" cy="32" r="28" />}
    {id === 'first-step' && <><path {...common} d="M17 24h30v22H17zM22 19h20v5M23 31h18M26 38h12"/><circle cx="40" cy="35" r="3" fill="currentColor"/></>}
    {id === 'borderless' && <><circle {...common} cx="30" cy="32" r="15"/><path {...common} d="M15 32h30M30 17c7 7 7 23 0 30M30 17c-7 7-7 23 0 30M39 19l8-5-2 9"/></>}
    {id === 'first-exchange' && <><circle {...common} cx="23" cy="31" r="10"/><circle {...common} cx="41" cy="35" r="10"/><path {...common} d="m31 20 7-5 6 5M38 15v8M33 45l-7 4-6-5M26 49v-8"/></>}
    {id === 'money-received' && <><path {...common} d="M16 29h32v19H16zM21 23h22v6M32 13v13m-6-6 6 6 6-6"/><circle cx="40" cy="38" r="4" fill="currentColor"/></>}
    {id === 'frequent-sender' && <><path {...common} d="m13 31 38-16-13 34-8-12-17-6Z"/><path {...common} d="m30 37 21-22M17 46c7 4 13 4 19 1"/></>}
    {id === 'global-legend' && <><path {...common} d="m16 24 8 8 8-16 8 16 8-8-4 23H20l-4-23Z"/><path {...common} d="M21 41h22"/><circle cx="16" cy="22" r="2" fill="currentColor"/><circle cx="32" cy="14" r="2" fill="currentColor"/><circle cx="48" cy="22" r="2" fill="currentColor"/></>}
    {id === 'multicurrency' && <><circle {...common} cx="22" cy="35" r="10"/><circle {...common} cx="32" cy="24" r="10"/><circle {...common} cx="43" cy="37" r="10"/><path {...common} d="M19 35h6M29 24h6M40 37h6"/></>}
    {id === 'saver' && <><path {...common} d="M16 34c0-10 8-17 19-17 10 0 17 6 17 15 0 7-5 13-12 15v5h-7v-4h-8v4h-7v-8c-2-2-3-6-2-10Z"/><circle cx="40" cy="29" r="2" fill="currentColor"/><path {...common} d="M26 19c2-5 8-7 13-4"/></>}
    {id === 'protected' && <><path {...common} d="M32 12 48 19v13c0 10-7 17-16 21-9-4-16-11-16-21V19l16-7Z"/><path {...common} d="m24 32 6 6 11-13"/></>}
    {id === 'future-home' && <><path {...common} d="m13 31 19-16 19 16M18 28v22h28V28M27 50V37h10v13"/><path {...common} d="M42 18v8"/></>}
    {id === 'united-family' && <><circle {...common} cx="22" cy="26" r="6"/><circle {...common} cx="42" cy="26" r="6"/><circle {...common} cx="32" cy="20" r="6"/><path {...common} d="M12 48c1-10 6-15 13-15M52 48c-1-10-6-15-13-15M21 48c1-11 5-17 11-17s10 6 11 17"/></>}
    {id === 'learner' && <><path {...common} d="M12 20c8-3 14-1 20 4v27c-6-5-12-7-20-4V20Zm40 0c-8-3-14-1-20 4v27c6-5 12-7 20-4V20Z"/><path {...common} d="M19 29h7M19 35h7M38 29h7M38 35h7"/></>}
    {id === 'goal-achieved' && <><circle {...common} cx="32" cy="32" r="18"/><circle {...common} cx="32" cy="32" r="10"/><circle cx="32" cy="32" r="3" fill="currentColor"/><path {...common} d="m34 29 14-14M42 15h6v6"/></>}
    {id === 'organized' && <><path {...common} d="M15 15h34v34H15zM15 39h34M25 39V27M34 39V20M43 39V31"/><path {...common} d="m20 23 7 4 7-7 9 6"/></>}
    {id === 'global-explorer' && <><circle {...common} cx="32" cy="32" r="20"/><path {...common} d="m39 22-4 13-13 7 5-14 12-6Z"/><circle cx="32" cy="32" r="3" fill="currentColor"/><path {...common} d="M32 8v5M32 51v5M8 32h5M51 32h5"/></>}
    {id === 'smart-route' && <><path {...common} d="M13 45c8-20 18-24 38-27M42 13l9 5-6 8"/><circle cx="17" cy="44" r="4" fill="currentColor"/></>}
  </svg>
}
