import type { ReactNode } from 'react'

type CountryCode = 'BO' | 'CO' | 'PY' | 'VE' | 'AR' | 'UY' | 'PE' | 'CL' | 'BR'

const flagArt: Record<CountryCode, ReactNode> = {
  BO: <><path fill="#d52b1e" d="M0 0h40v13H0z"/><path fill="#f9e300" d="M0 13h40v14H0z"/><path fill="#007934" d="M0 27h40v13H0z"/></>,
  CO: <><path fill="#fcd116" d="M0 0h40v20H0z"/><path fill="#003893" d="M0 20h40v10H0z"/><path fill="#ce1126" d="M0 30h40v10H0z"/></>,
  PY: <><path fill="#d52b1e" d="M0 0h40v13H0z"/><path fill="#fff" d="M0 13h40v14H0z"/><path fill="#0038a8" d="M0 27h40v13H0z"/><circle cx="20" cy="20" r="3" fill="#e5b335"/></>,
  VE: <><path fill="#fce300" d="M0 0h40v13H0z"/><path fill="#0038a8" d="M0 13h40v14H0z"/><path fill="#cf142b" d="M0 27h40v13H0z"/><path fill="#fff" d="m11 17 1 2 2-1-1 2 2 1h-2l-1 2-1-2h-2l2-1zM17 15l1 2 2-1-1 2 2 1h-2l-1 2-1-2h-2l2-1zM23 15l1 2 2-1-1 2 2 1h-2l-1 2-1-2h-2l2-1zM29 17l1 2 2-1-1 2 2 1h-2l-1 2-1-2h-2l2-1z"/></>,
  AR: <><path fill="#74acdf" d="M0 0h40v13H0z"/><path fill="#fff" d="M0 13h40v14H0z"/><path fill="#74acdf" d="M0 27h40v13H0z"/><circle cx="20" cy="20" r="3" fill="#f6b40e"/></>,
  UY: <><path fill="#fff" d="M0 0h40v40H0z"/><path stroke="#0038a8" strokeWidth="3" d="M0 10h40M0 18h40M0 26h40M0 34h40"/><circle cx="8" cy="7" r="5" fill="#fff"/><circle cx="8" cy="7" r="3" fill="#f6b40e"/></>,
  PE: <><path fill="#d91023" d="M0 0h13v40H0z"/><path fill="#fff" d="M13 0h14v40H13z"/><path fill="#d91023" d="M27 0h13v40H27z"/></>,
  CL: <><path fill="#fff" d="M0 0h40v20H0z"/><path fill="#d52b1e" d="M0 20h40v20H0z"/><path fill="#0039a6" d="M0 0h17v20H0z"/><path fill="#fff" d="m8.5 4 1.4 4.1h4.3l-3.5 2.5 1.4 4.1-3.6-2.5-3.5 2.5 1.3-4.1-3.5-2.5h4.4z"/></>,
  BR: <><path fill="#009b3a" d="M0 0h40v40H0z"/><path fill="#ffdf00" d="m20 4 16 16-16 16L4 20z"/><circle cx="20" cy="20" r="8" fill="#002776"/><path fill="none" stroke="#fff" strokeWidth="1.3" d="M12.8 18.7c4-2 9-1.7 14.1.5"/></>,
}

export function CountryFlag({ country, label }: { readonly country: CountryCode; readonly label: string }) {
  const clipId = `flag-${country}`
  return (
    <svg aria-label={label} className="nx-country-flag" role="img" viewBox="0 0 40 40">
      <defs><clipPath id={clipId}><circle cx="20" cy="20" r="17" /></clipPath></defs>
      <circle cx="20" cy="20" r="19" fill="#fff" stroke="#c9b6cc" strokeWidth="1.5" />
      <g clipPath={`url(#${clipId})`}>{flagArt[country]}</g>
      <circle cx="20" cy="20" r="17" fill="none" stroke="#d6e0df" strokeWidth=".8" />
    </svg>
  )
}
