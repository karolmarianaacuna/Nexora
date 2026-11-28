import type { Aporte, BolsilloFamiliar, Miembro, Moneda } from "../types";
import { TASAS_SIMULADAS } from "../lib/monedas";

// Datos SIMULADOS para la demo. Ningún dato real de usuarios (regla del reto).

export const MIEMBROS_DEMO: Miembro[] = [
  { id: "m-tu", nombre: "Mariana", parentesco: "Tú", pais: "CO", moneda: "COP", color: "#F4B69C", esUsuarioActual: true },
  { id: "m-hermano", nombre: "Diego", parentesco: "Hermano", pais: "AR", moneda: "ARS", color: "#9FD3CB" },
  { id: "m-primo", nombre: "Andrés", parentesco: "Primo", pais: "ES", moneda: "EUR", color: "#B9C7F2" },
];

const META_ID = "meta-vivienda";

/** Genera aportes mensuales iguales en USD para un miembro, convertidos a su moneda */
function aportesMensuales(
  miembroId: string,
  moneda: Moneda,
  usdPorMes: number,
  meses: number,
  /** Meses a saltar desde el actual (para simular a quien aún no aporta este mes) */
  saltar = 0,
): Aporte[] {
  const tasa = TASAS_SIMULADAS[moneda];
  return Array.from({ length: meses }, (_, k) => {
    const i = k + saltar;
    const fecha = new Date(Date.UTC(2026, 10 - i, 5)); // hacia atrás desde nov 2026
    return {
      id: `ap-${miembroId}-${i}`,
      metaId: META_ID,
      miembroId,
      moneda,
      montoUsd: usdPorMes,
      montoLocal: Math.round(usdPorMes * tasa),
      tasa,
      fecha: fecha.toISOString(),
    };
  });
}

export const BOLSILLO_DEMO: BolsilloFamiliar = {
  id: "bolsillo-familia-demo",
  nombre: "Familia Rodríguez",
  miembros: MIEMBROS_DEMO,
  metas: [
    {
      id: META_ID,
      nombre: "Vivienda familiar",
      descripcion: "Nuestro hogar, sin fronteras.",
      icono: "vivienda",
      objetivoUsd: 18000,
      aporteMensualUsd: 930,
    },
  ],
  // Total: 5.200 + 3.900 + 3.300 = USD 12.400 (68% de USD 18.000)
  // Mariana está al día; Diego aún no aporta en noviembre (pendiente); Andrés lleva 2 meses sin aportar (atrasado).
  aportes: [
    ...aportesMensuales("m-tu", "COP", 650, 8),
    ...aportesMensuales("m-hermano", "ARS", 650, 6, 1),
    ...aportesMensuales("m-primo", "EUR", 550, 6, 2),
  ],
  solicitudes: [],
};
