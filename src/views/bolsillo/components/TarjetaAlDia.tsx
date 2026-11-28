import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Bell, Check } from "lucide-react";
import { useBolsillo } from "../BolsilloProvider";
import { estadoDelMes, MESES } from "../lib/calculos";
import { formatearMoneda } from "../lib/monedas";
import type { BolsilloFamiliar, EstadoMes, EstadoMiembroMes } from "../types";
import { AvatarMiembro } from "./AvatarMiembro";

const ETIQUETA: Record<EstadoMes, { icono: string; texto: string; clases: string }> = {
  "al-dia": { icono: "✅", texto: "Aportó", clases: "bg-nexus-100 text-nexus-600" },
  pendiente: { icono: "⏳", texto: "Pendiente", clases: "bg-amber-100 text-amber-700" },
  atrasado: { icono: "⚠️", texto: "Atrasado", clases: "bg-coral-suave text-coral" },
};

function detalle(e: EstadoMiembroMes): string {
  if (e.estado === "al-dia") return `Este mes: ${formatearMoneda(e.aportadoMesUsd, "USD")}`;
  if (!e.ultimoAporte) return "Aún no hace su primer aporte";
  const f = new Date(e.ultimoAporte);
  return `Último aporte: ${f.getDate()} de ${MESES[f.getMonth()].slice(0, 3)}`;
}

/** "¿Quién está al día este mes?": estado de cada miembro + recordatorio amable */
export function TarjetaAlDia({ bolsillo, metaId }: { bolsillo: BolsilloFamiliar; metaId: string }) {
  const { avisar } = useBolsillo();
  const [recordados, setRecordados] = useState<Set<string>>(new Set());

  const estados = useMemo(() => estadoDelMes(bolsillo, metaId), [bolsillo, metaId]);
  const mes = MESES[new Date().getMonth()];
  const alDia = estados.filter((e) => e.estado === "al-dia").length;

  function recordar(e: EstadoMiembroMes) {
    setRecordados((prev) => new Set(prev).add(e.miembro.id));
    const nombre = e.miembro.nombre;
    avisar(
      e.estado === "atrasado"
        ? `Recordatorio enviado a ${nombre}: «Hola ${nombre}, te extrañamos en la meta 💛 ¿nos acompañas cuando puedas?»`
        : `Recordatorio enviado a ${nombre}: «Hola ${nombre}, ¿nos acompañas con tu aporte de ${mes}? ¡Falta poquito!»`,
    );
  }

  return (
    <section className="rounded-3xl border border-borde bg-white p-4 shadow-tarjeta">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-bold text-tinta">¿Quién está al día este mes?</h2>
        <span className="text-xs font-semibold text-nexus-600">
          {alDia}/{estados.length}
        </span>
      </div>
      <p className="text-[11px] text-tinta-suave capitalize">{mes}</p>

      <ul className="mt-3 flex flex-col gap-2">
        {estados.map((e, i) => {
          const et = ETIQUETA[e.estado];
          const recordado = recordados.has(e.miembro.id);
          return (
            <motion.li
              key={e.miembro.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.06 * i }}
              className="flex items-center gap-3"
            >
              <AvatarMiembro miembro={e.miembro} size={38} conBandera={false} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-tinta">{e.miembro.parentesco === "Tú" ? "Tú" : e.miembro.nombre}</div>
                <div className="truncate text-[11px] text-tinta-suave">{detalle(e)}</div>
              </div>
              {e.estado === "al-dia" || e.miembro.esUsuarioActual ? (
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${et.clases}`}>
                  {et.icono} {et.texto}
                </span>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${et.clases}`}>
                    {et.icono} {et.texto}
                  </span>
                  <button
                    onClick={() => recordar(e)}
                    disabled={recordado}
                    aria-label={`Recordar a ${e.miembro.nombre}`}
                    className="flex items-center gap-1 rounded-full border border-nexus-200 px-2.5 py-1 text-[11px] font-semibold text-nexus-600 transition hover:bg-nexus-50 disabled:border-borde disabled:text-tinta-suave"
                  >
                    {recordado ? <Check size={12} /> : <Bell size={12} />}
                    {recordado ? "Enviado" : "Recordar"}
                  </button>
                </div>
              )}
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}
