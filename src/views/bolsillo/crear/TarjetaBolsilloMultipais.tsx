import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, Globe2, Plus } from 'lucide-react'
import { AvatarMiembro } from '../components/AvatarMiembro'
import { ICONO_META } from '../components/IlustracionMeta'
import { porcentajeVisible, resumirMeta } from '../lib/calculos'
import { formatearMoneda } from '../lib/monedas'
import { elegirRepositorio, repositorioSimulado } from '../services/repositorio'
import type { BolsilloFamiliar, ResumenMeta } from '../types'

interface Props {
  onCrear: () => void
  onVer: () => void
}

/**
 * Sección "Mis bolsillos multipaís" del Inicio: muestra el bolsillo de la persona
 * (avance, familia) para abrirlo, permite crear otro y explica cómo funciona.
 */
export function TarjetaBolsilloMultipais({ onCrear, onVer }: Props) {
  const [abierta, setAbierta] = useState(false)
  const [bolsillo, setBolsillo] = useState<BolsilloFamiliar | null>(null)

  useEffect(() => {
    let activo = true
    elegirRepositorio()
      .obtener()
      .catch(() => repositorioSimulado.obtener())
      .then((datos) => activo && setBolsillo(datos))
    return () => {
      activo = false
    }
  }, [])

  const resumen: ResumenMeta | null = bolsillo && bolsillo.metas[0] ? resumirMeta(bolsillo, bolsillo.metas[0].id) : null
  const Icono = resumen ? ICONO_META[resumen.meta.icono] : Globe2
  const pct = resumen ? porcentajeVisible(resumen.porcentaje) : 0

  return (
    <section aria-label="Mis bolsillos multipaís" className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-[15px] font-extrabold tracking-tight text-petroleo">
          <Globe2 size={18} className="text-oceano" /> Mis bolsillos multipaís
        </h2>
        <button
          onClick={onCrear}
          type="button"
          className="flex items-center gap-1 rounded-full bg-coral/12 px-3 py-1.5 text-[12px] font-extrabold text-coral transition active:scale-[0.97]"
        >
          <Plus size={14} strokeWidth={3} /> Crear
        </button>
      </div>

      {bolsillo && resumen ? (
        <button
          onClick={onVer}
          type="button"
          className="group relative block w-full overflow-hidden rounded-[26px] bg-gradient-to-br from-petroleo via-oceano to-[#142d36] p-4 text-left text-white shadow-sm transition hover:brightness-105 active:scale-[0.99]"
        >
          <span aria-hidden="true" className="pointer-events-none absolute -top-8 -right-6 h-32 w-32 rounded-full bg-coral/25 blur-2xl" />

          <div className="relative flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Icono size={26} />
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-[16px] leading-tight font-extrabold">{resumen.meta.nombre}</strong>
              <span className="block truncate text-[11px] text-white/75">
                {bolsillo.nombre} · {bolsillo.miembros.length} {bolsillo.miembros.length === 1 ? 'persona' : 'personas'}
              </span>
            </div>
            <ChevronRight size={20} className="shrink-0 text-white/70 transition-transform group-hover:translate-x-0.5" />
          </div>

          <div className="relative mt-3.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-coral to-salmon"
                style={{ width: `${resumen.porcentaje}%` }}
              />
            </div>
            <div className="mt-2 flex items-end justify-between">
              <div>
                <strong className="block text-xl leading-none font-extrabold tabular-nums">
                  {formatearMoneda(resumen.ahorradoUsd, 'USD')}
                </strong>
                <span className="text-[11px] text-white/70">de {formatearMoneda(resumen.meta.objetivoUsd, 'USD')} · {pct}%</span>
              </div>
              <ul className="flex -space-x-2">
                {bolsillo.miembros.slice(0, 4).map((m) => (
                  <li key={m.id}>
                    <AvatarMiembro miembro={m} size={30} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </button>
      ) : (
        <div className="h-[132px] animate-pulse rounded-[26px] bg-petroleo/8" aria-busy="true" />
      )}

      <button
        type="button"
        aria-expanded={abierta}
        onClick={() => setAbierta((v) => !v)}
        className="mt-2.5 flex w-full items-center justify-between px-1 text-[12px] font-bold text-oceano"
      >
        ¿Cómo funciona?
        <ChevronDown size={16} className={`transition-transform ${abierta ? 'rotate-180' : ''}`} />
      </button>

      {abierta && (
        <ol className="mt-2 space-y-2 rounded-2xl border border-petroleo/10 bg-white p-3.5 text-[12px] leading-snug text-petroleo">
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
