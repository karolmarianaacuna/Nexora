import { useState } from 'react'
import { ChevronDown, Globe2, Plus } from 'lucide-react'

interface Props {
  onCrear: () => void
  onVer: () => void
}

/** Acceso desde el Inicio: crear un bolsillo multipaís, ver el actual y una explicación corta */
export function TarjetaBolsilloMultipais({ onCrear, onVer }: Props) {
  const [abierta, setAbierta] = useState(false)

  return (
    <section
      aria-label="Bolsillo familiar multipaís"
      className="relative mb-4 overflow-hidden rounded-[26px] border border-petroleo/10 bg-white p-4 shadow-xs"
    >
      <span aria-hidden="true" className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-menta/70 blur-2xl" />

      <div className="relative flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-petroleo to-oceano text-white">
          <Globe2 size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <strong className="block text-[15px] leading-tight font-extrabold tracking-tight text-petroleo">
            Bolsillo familiar multipaís
          </strong>
          <p className="mt-1 text-[11.5px] leading-snug text-oceano/90">
            Ahorra una meta con tu familia en otros países: cada quien aporta en su moneda.
          </p>
        </div>
      </div>

      <div className="relative mt-3.5 grid grid-cols-[1fr_auto] gap-2">
        <button
          onClick={onCrear}
          type="button"
          className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-coral to-salmon px-4 text-[13px] font-extrabold text-white shadow-[0_10px_22px_-10px_rgb(228_91_56/0.75)] transition active:scale-[0.98]"
        >
          <Plus size={17} strokeWidth={2.6} /> Crear bolsillo multipaís
        </button>
        <button
          onClick={onVer}
          type="button"
          className="min-h-[46px] rounded-full border border-petroleo/15 bg-marfil px-4 text-[13px] font-extrabold text-petroleo transition hover:bg-menta/40 active:scale-[0.98]"
        >
          Ver
        </button>
      </div>

      <button
        type="button"
        aria-expanded={abierta}
        onClick={() => setAbierta((v) => !v)}
        className="relative mt-3 flex w-full items-center justify-between text-[12px] font-bold text-oceano"
      >
        ¿Cómo funciona?
        <ChevronDown size={16} className={`transition-transform ${abierta ? 'rotate-180' : ''}`} />
      </button>

      {abierta && (
        <ol className="relative mt-2 space-y-2 text-[12px] leading-snug text-petroleo">
          {[
            ['Defines la meta', 'en dólares (USD), por ejemplo una casa de USD 18.000.'],
            ['Invitas a tu familia', 'de Colombia, Argentina, España y más.'],
            ['Cada quien aporta en su moneda', 'y Nexora lo convierte a USD con la tasa del día.'],
            ['Todos aprueban', 'para usar la plata: nadie la saca solo.'],
          ].map(([titulo, detalle], i) => (
            <li key={titulo} className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-menta text-[10px] font-extrabold">
                {i + 1}
              </span>
              <span>
                <b>{titulo}</b> {detalle}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
