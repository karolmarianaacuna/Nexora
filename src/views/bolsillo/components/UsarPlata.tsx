import { HandCoins, ShieldCheck } from "lucide-react";
import { useSolicitudPago } from "../hooks/useSolicitudPago";
import { formatearMoneda, formatearNumero } from "../lib/monedas";
import type { BolsilloFamiliar, ResumenMeta } from "../types";
import { HojaInferior } from "./HojaInferior";
import { TarjetaSolicitud } from "./TarjetaSolicitud";

const CAMPO =
  "mt-1 w-full rounded-2xl border-2 border-nexus-200 px-4 py-3 text-sm text-tinta outline-none placeholder:text-tinta-suave/60 focus:border-nexus-600";

/** Sección "Usar la plata": lista de solicitudes + formulario. La lógica vive en useSolicitudPago. */
export function UsarPlata({ bolsillo, resumen }: { bolsillo: BolsilloFamiliar; resumen: ResumenMeta }) {
  const s = useSolicitudPago(bolsillo, resumen);

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-base font-bold text-tinta">Usar la plata</h2>
        <span className="text-[11px] text-tinta-suave">Disponible: {formatearMoneda(s.disponible, "USD")}</span>
      </div>

      {s.solicitudes.length > 0 && (
        <ul className="mb-3 flex flex-col gap-2">
          {s.solicitudes.map((sol) => (
            <TarjetaSolicitud key={sol.id} solicitud={sol} miembros={bolsillo.miembros} />
          ))}
        </ul>
      )}

      <button
        onClick={s.abrir}
        disabled={s.disponible <= 0}
        className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-nexus-600 py-3 font-semibold text-nexus-600 transition hover:bg-nexus-50 active:scale-[0.98] disabled:opacity-40"
      >
        <HandCoins size={18} /> Usar la plata
      </button>
      <p className="mt-1.5 text-center text-[11px] text-tinta-suave">Nada sale sin la aprobación de todos los miembros.</p>

      <HojaInferior
        abierta={s.abierta}
        onCerrar={s.cerrar}
        titulo={`Usar la plata de ${resumen.meta.nombre}`}
        etiqueta="Solicitar uso de la plata"
      >
        <div className="flex flex-col gap-3">
          <label className="block">
            <span className="text-xs text-tinta-suave">Monto (USD) · disponible {formatearMoneda(s.disponible, "USD")}</span>
            <div className="mt-1 flex items-center gap-2 rounded-2xl border-2 border-nexus-200 px-4 py-3 focus-within:border-nexus-600">
              <span className="text-xl font-bold text-tinta-suave">USD</span>
              <input
                inputMode="numeric"
                value={s.montoUsd ? formatearNumero(s.montoUsd) : ""}
                onChange={(e) => s.setMonto(e.target.value)}
                placeholder="0"
                className="w-full bg-transparent text-2xl font-extrabold text-tinta outline-none placeholder:text-borde"
              />
            </div>
            {s.montoUsd > s.disponible && <span className="mt-1 block text-xs text-red-600">Supera lo disponible en la meta.</span>}
          </label>

          <label className="block">
            <span className="text-xs text-tinta-suave">Motivo</span>
            <input value={s.motivo} onChange={(e) => s.setMotivo(e.target.value)} maxLength={80} placeholder="Ej. Cuota inicial de la casa" className={CAMPO} />
          </label>

          <label className="block">
            <span className="text-xs text-tinta-suave">Destino del pago</span>
            <input value={s.destino} onChange={(e) => s.setDestino(e.target.value)} maxLength={80} placeholder="Ej. Inmobiliaria Los Andes" className={CAMPO} />
          </label>

          <div className="flex gap-2 rounded-2xl bg-coral-suave p-3 text-xs text-tinta">
            <ShieldCheck size={18} className="shrink-0 text-coral" />
            <span>
              <b>Aprobación familiar.</b> El pago solo se envía cuando los {bolsillo.miembros.length} miembros lo aprueban.
            </span>
          </div>

          {s.error && <p className="text-sm text-red-600">{s.error}</p>}

          <button
            onClick={s.enviar}
            disabled={!s.valido || s.enviando}
            className="rounded-full bg-nexus-600 py-3.5 font-semibold text-white transition hover:bg-nexus-700 disabled:opacity-40"
          >
            {s.enviando ? "Creando solicitud…" : "Pedir aprobación a la familia"}
          </button>
        </div>
      </HojaInferior>
    </section>
  );
}
