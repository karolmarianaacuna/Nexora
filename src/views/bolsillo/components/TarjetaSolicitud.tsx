import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Clock, Send } from "lucide-react";
import { useBolsillo } from "../BolsilloProvider";
import { formatearMoneda } from "../lib/monedas";
import type { Miembro, SolicitudPago } from "../types";
import { AvatarMiembro } from "./AvatarMiembro";
import { BarraProgreso } from "./Tarjetas";

/** Una solicitud de pago con su estado de aprobaciones */
export function TarjetaSolicitud({ solicitud, miembros }: { solicitud: SolicitudPago; miembros: Miembro[] }) {
  const { aprobarSolicitud, modoDemo, avisar } = useBolsillo();
  const [aprobando, setAprobando] = useState<string | null>(null);
  const total = miembros.length;
  const enviado = solicitud.estado === "enviado";
  const solicitante = miembros.find((m) => m.id === solicitud.solicitanteId);
  const usuario = miembros.find((m) => m.esUsuarioActual);

  // En demo se puede simular la aprobación de cualquiera; con datos reales solo aprueba el usuario
  const puedenAprobar = miembros.filter((m) => !solicitud.aprobaciones.includes(m.id) && (modoDemo || m.id === usuario?.id));

  async function aprobar(m: Miembro) {
    setAprobando(m.id);
    try {
      const nueva = await aprobarSolicitud(solicitud.id, m.id);
      avisar(
        nueva.estado === "enviado"
          ? `¡Todos aprobaron! Pago enviado al destino: ${solicitud.destino}.`
          : `${m.parentesco === "Tú" ? "Tu aprobación" : `La aprobación de ${m.nombre}`} quedó registrada (${nueva.aprobaciones.length}/${total}).`,
      );
    } catch {
      avisar("No pudimos registrar la aprobación. Inténtalo de nuevo.");
    } finally {
      setAprobando(null);
    }
  }

  return (
    <motion.li layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-borde bg-white p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-tinta">{solicitud.motivo}</div>
          <div className="truncate text-[11px] text-tinta-suave">
            Para {solicitud.destino} · pide {solicitante?.parentesco === "Tú" ? "Tú" : (solicitante?.nombre ?? "—")}
          </div>
        </div>
        <span className="text-sm font-extrabold whitespace-nowrap text-tinta">{formatearMoneda(solicitud.montoUsd, "USD")}</span>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <BarraProgreso porcentaje={(solicitud.aprobaciones.length / total) * 100} grosor={6} />
        <span className="text-xs font-bold whitespace-nowrap text-nexus-600">
          {solicitud.aprobaciones.length}/{total} aprobaciones
        </span>
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        {miembros.map((m) => {
          const ok = solicitud.aprobaciones.includes(m.id);
          return (
            <span
              key={m.id}
              title={`${m.nombre}: ${ok ? "aprobó" : "pendiente"}`}
              className={`flex items-center gap-1 rounded-full py-0.5 pr-2 pl-0.5 text-[11px] font-medium ${ok ? "bg-nexus-100 text-nexus-600" : "bg-borde/60 text-tinta-suave"}`}
            >
              <AvatarMiembro miembro={m} size={20} conBandera={false} />
              {ok ? <Check size={12} strokeWidth={3} /> : <Clock size={12} />}
            </span>
          );
        })}
      </div>

      {enviado ? (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-nexus-50 px-3 py-2 text-xs font-bold text-nexus-600">
          <Send size={14} /> Pago enviado al destino
        </p>
      ) : (
        puedenAprobar.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {puedenAprobar.map((m) => (
              <button
                key={m.id}
                disabled={aprobando !== null}
                onClick={() => aprobar(m)}
                className="rounded-full border border-nexus-600 px-3 py-1.5 text-xs font-semibold text-nexus-600 transition hover:bg-nexus-50 disabled:opacity-50"
              >
                {modoDemo ? `Aprobar como ${m.parentesco === "Tú" ? "Tú" : m.nombre}` : "Aprobar"}
              </button>
            ))}
          </div>
        )
      )}
    </motion.li>
  );
}
