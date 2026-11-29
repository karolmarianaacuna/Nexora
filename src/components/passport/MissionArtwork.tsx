const MISSION_TITLES: Readonly<Record<string, string>> = {
  education: 'Paisaje de aprendizaje financiero',
  security: 'Escudo de seguridad financiera',
  budget: 'Gráfica de presupuesto',
  goal: 'Meta financiera con bandera',
  exchange: 'Monedas y conversión internacional',
  planning: 'Globo y ruta de planificación',
}

export function MissionArtwork({ id, className = '' }: { readonly id: string; readonly className?: string }) {
  return (
    <svg
      className={`mission-artwork mission-artwork--${id} ${className}`.trim()}
      viewBox="0 0 160 110"
      role="img"
      aria-label={MISSION_TITLES[id] ?? 'Ilustración de misión financiera'}
    >
      <ellipse cx="83" cy="99" rx="56" ry="7" fill="#193842" fillOpacity=".12" />
      {id === 'education' && <>
        <path d="m18 91 34-51 21 29 20-40 48 62Z" fill="#79CDB9" />
        <path d="m41 91 30-42 17 26 12-15 33 31Z" fill="#D3EBDD" />
        <path d="m44 91 21-29 8 11 8-7 16 25Z" fill="#478DD9" fillOpacity=".64" />
        <path d="M37 78Q77 63 117 79" fill="none" stroke="#E45B38" strokeWidth="2" strokeDasharray="4 4" />
        <path d="M112 20v33" stroke="#193842" strokeWidth="2" />
        <path d="m114 21 21 7-21 8Z" fill="#E45B38" />
        <path d="M47 86h31v8H47z" fill="#193842" />
        <path d="M50 76h28v10H50z" fill="#fff" stroke="#24515C" />
        <path d="M64 77v9" stroke="#E45B38" strokeWidth="1.5" />
        <circle cx="31" cy="58" r="7" fill="#EBC36A" />
        <path d="M29 58h4m-2-2v4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
      </>}
      {id === 'security' && <>
        <path d="m80 15 34 14v25c0 20-14 34-34 44-20-10-34-24-34-44V29Z" fill="#20C9BC" fillOpacity=".25" stroke="#169B72" strokeWidth="2" />
        <path d="m80 25 24 10v19c0 14-9 24-24 33-15-9-24-19-24-33V35Z" fill="#D3EBDD" />
        <path d="m68 54 8 8 17-20" fill="none" stroke="#169B72" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="119" cy="34" r="9" fill="#EBC36A" />
        <path d="M116 34h6m-3-3v6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
      </>}
      {id === 'budget' && <>
        <path d="M31 85V63h17v22zm25 0V47h17v38zm25 0V34h17v51zm25 0V53h17v32z" fill="#20C9BC" />
        <path d="M29 88h96" stroke="#193842" strokeWidth="3" strokeLinecap="round" />
        <path d="m38 55 21-15 17 7 28-23 16 7" fill="none" stroke="#E45B38" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="101" cy="24" r="7" fill="#EBC36A" />
        <path d="M98 24h6m-3-3v6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
      </>}
      {id === 'goal' && <>
        <path d="m20 91 34-48 20 24 18-31 50 55Z" fill="#20C9BC" />
        <path d="m40 91 25-35 15 17 12-13 30 31Z" fill="#D3EBDD" />
        <path d="M44 87Q81 69 117 49" fill="none" stroke="#EBC36A" strokeWidth="3" strokeDasharray="5 4" />
        <path d="M115 23v31" stroke="#193842" strokeWidth="2" />
        <path d="m117 24 23 7-23 8Z" fill="#E45B38" />
        <circle cx="42" cy="85" r="6" fill="#478DD9" stroke="#fff" strokeWidth="2" />
        <circle cx="116" cy="49" r="6" fill="#EBC36A" stroke="#fff" strokeWidth="2" />
      </>}
      {id === 'exchange' && <>
        <circle cx="80" cy="56" r="34" fill="#24515C" fillOpacity=".08" stroke="#24515C" strokeOpacity=".2" />
        <circle cx="66" cy="58" r="19" fill="#EBC36A" stroke="#B48735" strokeWidth="2" />
        <circle cx="96" cy="58" r="19" fill="#20C9BC" stroke="#169B72" strokeWidth="2" />
        <path d="M59 58h14m-7-7v14M89 58h14m-7-7v14" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <path d="M45 32q17-17 35-8l-1-8m1 8-8 3m46 43Q101 88 82 80l1 8m-1-8 8-3" fill="none" stroke="#E45B38" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>}
      {id === 'planning' && <>
        <circle cx="83" cy="53" r="34" fill="#24515C" />
        <path d="M50 53h66M83 19c12 10 17 21 17 34S95 77 83 87M83 19C71 29 66 40 66 53s5 24 17 34" fill="none" stroke="#D3EBDD" strokeOpacity=".72" strokeWidth="1.4" />
        <path d="M55 39q28 13 56 0m-56 28q28-13 56 0" fill="none" stroke="#20C9BC" strokeWidth="1.5" />
        <path d="M29 79Q78 101 128 35" fill="none" stroke="#E45B38" strokeWidth="2.5" strokeDasharray="5 4" />
        <path d="m124 32 12-5-5 12-3-5Z" fill="#EBC36A" />
        <circle cx="31" cy="78" r="4" fill="#EBC36A" />
      </>}
    </svg>
  )
}
