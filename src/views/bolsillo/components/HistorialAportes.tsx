import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MESES } from "../lib/calculos";
import { formatearMoneda, formatearTasa } from "../lib/monedas";
import type { BolsilloFamiliar } from "../types";
import { AvatarMiembro } from "./AvatarMiembro";

const VISIBLES = 5;

function fechaCorta(iso: string) {
  const f = new Date(iso);
  return `${f.getDate()} ${MESES[f.getMonth()].slice(0, 3)} ${f.getFullYear()}`;
}

/** Historial de aportes: fecha, quién, monto en su moneda y tasa usada */
export function HistorialAportes({ bolsillo, metaId }: { bolsillo: BolsilloFamiliar; metaId: string }) {
  const [verTodo, setVerTodo] = useState(false);

  const aportes = useMemo(
    () => bolsillo.aportes.filter((a) => a.metaId === metaId).sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [bolsillo.aportes, metaId],
  );
  if (aportes.length === 0) return null;
  const mostrados = verTodo ? aportes : aportes.slice(0, VISIBLES);

  return (
    <section>
      <h2 className="mb-3 text-xl font-extrabold tracking-tight text-tinta">Historial de aportes</h2>
      <ul className="flex flex-col gap-3">
        {mostrados.map((a, i) => {
          const miembro = bolsillo.miembros.find((m) => m.id === a.miembroId);
          if (!miembro) return null;
          return (
            <motion.li
              key={a.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 8) * 0.03 }}
              className="flex items-start gap-3.5 rounded-[20px] border border-white bg-white px-4 py-3 shadow-[0_10px_24px_-16px_rgb(25_56_66/0.35)]"
            >
              <AvatarMiembro miembro={miembro} size={40} conBandera={false} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-base font-extrabold text-tinta">{miembro.parentesco === "Tú" ? "Tú" : miembro.nombre}</span>
                  <span className="text-base font-extrabold whitespace-nowrap text-tinta">{formatearMoneda(a.montoLocal, a.moneda)}</span>
                </div>
                <div className="flex items-baseline justify-between gap-2 text-xs text-tinta">
                  <span>{fechaCorta(a.fecha)}</span>
                  <span className="text-right">
                    ≈ {formatearMoneda(a.montoUsd, "USD")} · {formatearTasa(a.tasa, a.moneda)}
                  </span>
                </div>
                {a.mensaje && <p className="mt-1 rounded-xl bg-nexus-50 px-2.5 py-1.5 text-xs text-tinta">“{a.mensaje}”</p>}
              </div>
            </motion.li>
          );
        })}
      </ul>
      {aportes.length > VISIBLES && (
        <button onClick={() => setVerTodo((v) => !v)} className="mt-2 w-full rounded-full py-2 text-sm font-semibold text-nexus-600 hover:bg-nexus-50">
          {verTodo ? "Ver menos" : `Ver todos (${aportes.length})`}
        </button>
      )}
    </section>
  );
}
