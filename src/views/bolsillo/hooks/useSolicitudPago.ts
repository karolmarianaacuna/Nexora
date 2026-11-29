import { useState } from "react";
import { useBolsillo } from "../BolsilloProvider";
import { disponibleUsd } from "../lib/calculos";
import type { BolsilloFamiliar, ResumenMeta } from "../types";

/** Estado y reglas del formulario "Usar la plata". El componente solo dibuja. */
export function useSolicitudPago(bolsillo: BolsilloFamiliar, resumen: ResumenMeta) {
  const { crearSolicitud, avisar } = useBolsillo();
  const [abierta, setAbierta] = useState(false);
  const [monto, setMonto] = useState("");
  const [motivo, setMotivo] = useState("");
  const [destino, setDestino] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usuario = bolsillo.miembros.find((m) => m.esUsuarioActual) ?? bolsillo.miembros[0];
  const disponible = disponibleUsd(bolsillo, resumen.meta.id);
  const solicitudes = bolsillo.solicitudes
    .filter((s) => s.metaId === resumen.meta.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  const montoUsd = Number(monto.replace(/\D/g, "")) || 0;
  const valido = montoUsd > 0 && montoUsd <= disponible && motivo.trim().length > 2 && destino.trim().length > 2;

  function cerrar() {
    setAbierta(false);
    setTimeout(() => {
      setMonto("");
      setMotivo("");
      setDestino("");
      setError(null);
    }, 250);
  }

  async function enviar() {
    setEnviando(true);
    setError(null);
    try {
      await crearSolicitud({
        metaId: resumen.meta.id,
        solicitanteId: usuario.id,
        montoUsd,
        motivo: motivo.trim(),
        destino: destino.trim(),
      });
      avisar(`Solicitud creada. Esperamos la aprobación de ${bolsillo.miembros.length - 1} familiares más.`);
      cerrar();
    } catch {
      setError("No pudimos crear la solicitud. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return {
    abierta,
    abrir: () => setAbierta(true),
    cerrar,
    enviar,
    disponible,
    solicitudes,
    montoUsd,
    valido,
    enviando,
    error,
    motivo,
    setMotivo,
    destino,
    setDestino,
    setMonto,
  };
}
