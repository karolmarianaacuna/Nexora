
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarDays, PiggyBank, Users } from "lucide-react";
import type { ResumenMeta } from "../types";
import { porcentajeVisible } from "../lib/calculos";
import { formatearMoneda, formatearMonedaCorta, NOMBRE_PAIS } from "../lib/monedas";
import { AvatarMiembro } from "./AvatarMiembro";
import { Bandera } from "./Bandera";
import { ICONO_META, IlustracionMeta } from "./IlustracionMeta";

export function BarraProgreso({ porcentaje, grosor = 10 }: { porcentaje: number; grosor?: number }) {
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-nexus-100"
      style={{ height: grosor }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={porcentajeVisible(porcentaje)}
    >
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-nexus-600 to-nexus-500"
        initial={{ width: 0 }}
        animate={{ width: `${porcentaje}%` }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
    </div>
  );
}

/** Tarjeta de la meta en la pantalla principal (lleva al detalle) */
export function TarjetaMeta({ resumen }: { resumen: ResumenMeta }) {
  const { meta } = resumen;
  const Icono = ICONO_META[meta.icono];
  return (
    <Link
      to={`/bolsillo-familiar/${meta.id}`}
      className="flex gap-3 rounded-3xl border border-borde bg-white p-3 shadow-tarjeta transition hover:-translate-y-0.5"
    >
      <IlustracionMeta icono={meta.icono} className="h-[92px] w-[92px] shrink-0 rounded-2xl" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
        <span className="text-[11px] text-tinta-suave">Meta de ahorro</span>
        <span className="flex items-center gap-1.5 text-base font-bold text-tinta">
          <Icono size={18} strokeWidth={2.2} /> {meta.nombre}
        </span>
        <div className="flex items-center gap-2">
          <BarraProgreso porcentaje={resumen.porcentaje} grosor={8} />
          <span className="text-xs font-semibold text-tinta">{porcentajeVisible(resumen.porcentaje)}%</span>
        </div>
        <span className="text-[11px] text-tinta-suave">
          {formatearMoneda(resumen.ahorradoUsd, "USD")} / {formatearMoneda(meta.objetivoUsd, "USD")}
        </span>
      </div>
    </Link>
  );
}

/** Lo que ha aportado cada miembro, en SU moneda */
export function SaldosPorMoneda({ resumen }: { resumen: ResumenMeta }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {resumen.aportesPorMiembro.map(({ miembro, totalLocal }) => (
        <div key={miembro.id} className="rounded-2xl border border-borde bg-nexus-50/60 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-tinta-suave">
            <Bandera pais={miembro.pais} size={14} /> {miembro.moneda}
          </div>
          <div className="mt-1 truncate text-sm font-bold text-tinta" title={formatearMoneda(totalLocal, miembro.moneda)}>
            {formatearMonedaCorta(totalLocal, miembro.moneda)}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Bloque "Progreso general" del detalle */
export function ProgresoGeneral({ resumen }: { resumen: ResumenMeta }) {
  const datos = [
    { icono: CalendarDays, etiqueta: "Tiempo restante", valor: resumen.mesesRestantes === 0 ? "¡Meta lograda!" : `${resumen.mesesRestantes} ${resumen.mesesRestantes === 1 ? "mes" : "meses"}` },
    { icono: PiggyBank, etiqueta: "Aporte mensual", valor: formatearMoneda(resumen.meta.aporteMensualUsd, "USD") },
    { icono: Users, etiqueta: "Participantes", valor: `${resumen.aportesPorMiembro.length} miembros` },
  ];
  return (
    <section className="rounded-3xl border border-borde bg-white p-4 shadow-tarjeta">
      <span className="text-xs text-tinta-suave">Progreso general</span>
      <div className="mt-1 flex items-end justify-between">
        <motion.span
          key={porcentajeVisible(resumen.porcentaje)}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-extrabold tracking-tight text-tinta"
        >
          {porcentajeVisible(resumen.porcentaje)}%
        </motion.span>
        <div className="text-right leading-tight">
          <div className="text-sm font-bold text-tinta">{formatearMoneda(resumen.ahorradoUsd, "USD")}</div>
          <div className="text-[11px] text-tinta-suave">de {formatearMoneda(resumen.meta.objetivoUsd, "USD")}</div>
        </div>
      </div>
      <div className="mt-3">
        <BarraProgreso porcentaje={resumen.porcentaje} grosor={10} />
      </div>
      <div className="mt-4 grid grid-cols-3 divide-x divide-borde">
        {datos.map(({ icono: Icono, etiqueta, valor }) => (
          <div key={etiqueta} className="flex flex-col items-center gap-1 px-1 text-center">
            <Icono size={18} className="text-nexus-600" />
            <span className="text-[10px] text-tinta-suave">{etiqueta}</span>
            <span className="text-xs font-bold text-tinta">{valor}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Lista "Aportes por país" del detalle */
export function AportesPorPais({ resumen }: { resumen: ResumenMeta }) {
  return (
    <section>
      <h2 className="mb-2 text-base font-bold text-tinta">Aportes por país</h2>
      <ul className="flex flex-col gap-2">
        {resumen.aportesPorMiembro.map(({ miembro, totalLocal, totalUsd, porcentaje }, i) => (
          <motion.li
            key={miembro.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 * i }}
            className="flex items-center gap-3 rounded-2xl border border-borde bg-white px-3 py-2.5"
          >
            <AvatarMiembro miembro={miembro} size={42} conBandera={false} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-tinta">
                {miembro.parentesco} <span className="font-normal text-tinta-suave">· {NOMBRE_PAIS[miembro.pais]}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-tinta-suave">
                <Bandera pais={miembro.pais} size={13} />
                {miembro.moneda} <span className="font-semibold text-tinta">{formatearMoneda(totalLocal, miembro.moneda)}</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="rounded-full bg-nexus-100 px-2.5 py-1 text-xs font-bold text-nexus-600">
                {Math.round(porcentaje)}%
              </span>
              <span className="text-[10px] whitespace-nowrap text-tinta-suave">≈ {formatearMoneda(totalUsd, "USD")}</span>
            </div>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
