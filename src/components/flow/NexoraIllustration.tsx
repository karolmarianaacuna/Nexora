export type NexoraIllustrationKind = 'card' | 'wallet' | 'envelope' | 'success' | 'passport'

export function NexoraIllustration({ kind }: { readonly kind: NexoraIllustrationKind }) {
  return (
    <svg aria-hidden="true" className={`nx-illustration nx-illustration--${kind}`} fill="none" viewBox="0 0 320 190">
      <ellipse cx="160" cy="100" fill="#D3EBDD" rx="112" ry="70" />
      <circle cx="244" cy="54" r="5" fill="#E45B38" />
      <circle cx="67" cy="132" r="25" stroke="#8BCDB8" strokeDasharray="3 5" />
      {kind === 'envelope' ? (
        <g transform="rotate(-5 160 99)">
          <rect x="83" y="48" width="154" height="100" rx="16" fill="#24515C" />
          <path d="m88 62 72 52 72-52v76H88V62Z" fill="#F8F7F3" />
          <circle cx="223" cy="134" r="21" fill="#E45B38" />
          <path d="m213 134 7 7 13-15" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : kind === 'success' ? (
        <g>
          <circle cx="160" cy="94" r="58" fill="#EAF6EE" />
          <rect x="91" y="61" width="113" height="68" rx="15" fill="#24515C" />
          <circle cx="199" cy="119" r="23" fill="#E45B38" />
          <path d="m188 119 8 8 15-17" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : kind === 'passport' ? (
        <g transform="rotate(-7 158 98)">
          <rect x="96" y="45" width="129" height="104" rx="16" fill="#24515C" />
          <circle cx="160" cy="91" r="25" stroke="#D3EBDD" strokeWidth="2" />
          <path d="M135 91h50m-25-25a39 39 0 0 1 0 50m0-50a39 39 0 0 0 0 50M126 126h68" stroke="#D3EBDD" strokeWidth="2" />
        </g>
      ) : (
        <g transform="rotate(-8 158 98)">
          <rect x="82" y="57" width="164" height="86" rx="17" fill="#24515C" />
          <rect x="176" y="87" width="76" height="45" rx="12" fill="#193842" />
          <rect x="213" y="99" width="23" height="20" rx="9" fill="#E45B38" />
          <text x="101" y="94" fill="white" fontFamily="Arial, sans-serif" fontSize="15" fontWeight="700">nexora.</text>
          <rect x="102" y="105" width="27" height="19" rx="4" fill="#D3EBDE" />
        </g>
      )}
    </svg>
  )
}

export function NexoraWordmark() {
  return <span aria-label="Nexora" className="nx-wordmark">nexora<span>.</span></span>
}

export function NexoraMark() {
  return (
    <svg aria-hidden="true" className="nx-brand-mark" fill="none" viewBox="12 14 40 36">
      <path d="M15 47V17l34 30V17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="7" />
    </svg>
  )
}
