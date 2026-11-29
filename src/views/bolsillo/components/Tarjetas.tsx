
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
      className="w-full overflow-hidden rounded-full bg-white/80 shadow-[inset_0_1px_2px_rgb(25_56_66/0.08)]"
      style={{ height: grosor }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={porcentajeVisible(porcentaje)}
    >
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-[#2fdca0] to-[#08cfd0] shadow-[0_0_10px_rgb(47_220_160/0.55)]"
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
      className="flex gap-4 rounded-[28px] border border-white/80 bg-white/55 p-3.5 shadow-[0_14px_36px_-16px_rgb(25_56_66/0.3),inset_0_0_0_1px_rgb(160_230_220/0.35)] backdrop-blur-xl transition hover:-translate-y-0.5"
    >
      <IlustracionMeta icono={meta.icono} className="h-[104px] w-[104px] shrink-0 rounded-[20px] shadow-[0_8px_18px_-10px_rgb(25_56_66/0.5)]" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
        <span className="text-xs text-tinta-suave">Meta de ahorro</span>
        <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-tinta">
          <Icono size={20} strokeWidth={2.2} /> {meta.nombre}
        </span>
        <div className="flex items-center gap-2.5">
          <BarraProgreso porcentaje={resumen.porcentaje} grosor={10} />
          <span className="text-sm font-semibold text-tinta">{porcentajeVisible(resumen.porcentaje)}%</span>
        </div>
        <span className="text-xs text-tinta-suave">
          {formatearMoneda(resumen.ahorradoUsd, "USD")} / {formatearMoneda(meta.objetivoUsd, "USD")}
        </span>
      </div>
    </Link>
  );
}

/** Degradado pastel por país: cada moneda se reconoce de un vistazo */
const TONO_MONEDA: Record<string, string> = {
  CO: "from-[#fdf0e6] to-[#fbe0d0]",
  AR: "from-[#eef5ff] to-[#dbe8fb]",
  ES: "from-[#eeefff] to-[#d9dcf7]",
};
const TONO_POR_DEFECTO = "from-[#f1f8f4] to-[#dcefe5]";

/** Lo que ha aportado cada miembro, en SU moneda */
export function SaldosPorMoneda({ resumen }: { resumen: ResumenMeta }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {resumen.aportesPorMiembro.map(({ miembro, totalLocal }) => (
        <div
          key={miembro.id}
          className={`rounded-3xl border border-white/80 bg-gradient-to-br px-3.5 py-3.5 shadow-[0_10px_24px_-14px_rgb(25_56_66/0.35)] ${TONO_MONEDA[miembro.pais] ?? TONO_POR_DEFECTO}`}
        >
          <div className="flex items-center gap-2 text-xs font-medium text-tinta-suave">
            <Bandera pais={miembro.pais} size={18} /> {miembro.moneda}
          </div>
          <div className="mt-1.5 truncate text-[17px] font-extrabold tracking-tight text-tinta" title={formatearMoneda(totalLocal, miembro.moneda)}>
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
    <section className="rounded-[28px] border border-white/80 bg-white/55 p-5 shadow-[0_14px_36px_-16px_rgb(25_56_66/0.3),inset_0_0_0_1px_rgb(160_230_220/0.3)] backdrop-blur-xl">
      <span className="text-sm text-tinta-suave">Progreso general</span>
      <div className="mt-1 flex items-end justify-between">
        <motion.span
          key={porcentajeVisible(resumen.porcentaje)}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[52px] leading-none font-extrabold tracking-tight text-tinta"
        >
          {porcentajeVisible(resumen.porcentaje)}%
        </motion.span>
        <div className="text-right leading-tight">
          <div className="text-lg font-extrabold text-tinta">{formatearMoneda(resumen.ahorradoUsd, "USD")}</div>
          <div className="text-sm text-tinta-suave">/ {formatearMoneda(resumen.meta.objetivoUsd, "USD")}</div>
        </div>
      </div>
      <div className="mt-3">
        <BarraProgreso porcentaje={resumen.porcentaje} grosor={10} />
      </div>
      <div className="mt-4 grid grid-cols-3 divide-x divide-nexus-200/70">
        {datos.map(({ icono: Icono, etiqueta, valor }) => (
          <div key={etiqueta} className="flex flex-col items-center gap-1 px-1 text-center">
            <Icono size={20} className="text-tinta" />
            <span className="text-[11px] text-tinta-suave">{etiqueta}</span>
            <span className="text-[13px] font-extrabold text-tinta">{valor}</span>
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
      <h2 className="mb-3 text-xl font-extrabold tracking-tight text-tinta">Aportes por país</h2>
      <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {resumen.aportesPorMiembro.map(({ miembro, totalLocal, totalUsd, porcentaje }, i) => (
          <motion.li
            key={miembro.id}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 * i }}
            className={`relative flex w-[184px] shrink-0 snap-start flex-col gap-2 rounded-3xl border border-white/80 bg-gradient-to-br p-3.5 shadow-[0_10px_24px_-14px_rgb(25_56_66/0.35)] ${TONO_MONEDA[miembro.pais] ?? TONO_POR_DEFECTO}`}
          >
            <span className="absolute top-3 right-3 rounded-full bg-[#dff3e8] px-2.5 py-0.5 text-xs font-bold text-[#1f6b4a]">
              {Math.round(porcentaje)}%
            </span>
            <div className="flex items-center gap-2.5">
              <AvatarMiembro miembro={miembro} size={44} conBandera={false} />
              <div className="min-w-0 pt-4 text-[13px] leading-tight font-bold text-tinta">
                {miembro.parentesco} <span className="font-normal">· {NOMBRE_PAIS[miembro.pais]}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Bandera pais={miembro.pais} size={26} />
              <div className="min-w-0 text-xs leading-tight text-tinta-suave">
                {miembro.moneda} <span className="font-extrabold text-tinta">{formatearMoneda(totalLocal, miembro.moneda)}</span>
                <div>(~ {formatearMoneda(totalUsd, "USD")})</div>
              </div>
            </div>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
