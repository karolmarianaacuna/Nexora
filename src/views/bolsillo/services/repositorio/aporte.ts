import type { Aporte } from "../../types";
import { TASAS_SIMULADAS } from "../../lib/monedas";
import type { NuevoAporte } from "./tipos";

export function construirAporte(input: NuevoAporte): Aporte {
  // En producción la tasa la entrega el BeloAdapter (cotización real de Belo)
  const tasa = TASAS_SIMULADAS[input.moneda];
  return {
    id: crypto.randomUUID(),
    metaId: input.metaId,
    miembroId: input.miembroId,
    montoLocal: input.montoLocal,
    moneda: input.moneda,
    tasa,
    montoUsd: input.montoLocal / tasa,
    fecha: new Date().toISOString(),
    ...(input.mensaje?.trim() ? { mensaje: input.mensaje.trim() } : {}),
  };
}
