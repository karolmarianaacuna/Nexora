import type { CodigoPais, Moneda } from "../types";

/**
 * Tasas SIMULADAS: unidades de moneda local por 1 USD.
 * En producción vendrían del BeloAdapter (cotización de Belo en tiempo real).
 */
export const TASAS_SIMULADAS: Record<Moneda, number> = {
  USD: 1,
  COP: 4000,
  ARS: 1575,
  EUR: 0.92,
  CLP: 940,
  MXN: 18.4,
};

export const SIMBOLO: Record<Moneda, string> = {
  USD: "USD",
  COP: "$",
  ARS: "$",
  EUR: "€",
  CLP: "$",
  MXN: "$",
};

/** Decimales que tiene sentido mostrar por moneda */
const DECIMALES: Record<Moneda, number> = {
  USD: 0,
  COP: 0,
  ARS: 0,
  EUR: 0,
  CLP: 0,
  MXN: 0,
};

export const NOMBRE_PAIS: Record<CodigoPais, string> = {
  CO: "Colombia",
  AR: "Argentina",
  ES: "España",
  CL: "Chile",
  MX: "México",
  US: "Estados Unidos",
};

export function aUsd(monto: number, moneda: Moneda, tasas = TASAS_SIMULADAS): number {
  return monto / tasas[moneda];
}

export function desdeUsd(montoUsd: number, moneda: Moneda, tasas = TASAS_SIMULADAS): number {
  return montoUsd * tasas[moneda];
}

export function convertir(monto: number, de: Moneda, a: Moneda, tasas = TASAS_SIMULADAS): number {
  return desdeUsd(aUsd(monto, de, tasas), a, tasas);
}

/** Número con separador de miles al estilo colombiano: 5.200.000 */
export function formatearNumero(valor: number, decimales = 0): string {
  return new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(valor);
}

/** Para espacios pequeños: desde 10 millones muestra "$20,8 M" */
export function formatearMonedaCorta(valor: number, moneda: Moneda): string {
  if (valor < 10_000_000) return formatearMoneda(valor, moneda);
  const millones = formatearNumero(valor / 1_000_000, valor % 1_000_000 === 0 ? 0 : 1);
  const simbolo = SIMBOLO[moneda];
  return simbolo === "$" ? `$${millones} M` : `${simbolo} ${millones} M`;
}

/** "$5.200.000", "€ 1.200", "USD 12.400" */
export function formatearMoneda(valor: number, moneda: Moneda): string {
  const numero = formatearNumero(valor, DECIMALES[moneda]);
  const simbolo = SIMBOLO[moneda];
  return simbolo === "$" ? `$${numero}` : `${simbolo} ${numero}`;
}

/** "1 USD = 4.000 COP" */
export function formatearTasa(tasa: number, moneda: Moneda): string {
  return `1 USD = ${formatearNumero(tasa, tasa < 10 ? 2 : 0)} ${moneda}`;
}

/** Desde 1 millón muestra "$6,1 M"; por debajo, el valor completo */
export function formatearMonedaCompacta(valor: number, moneda: Moneda): string {
  if (valor < 1_000_000) return formatearMoneda(valor, moneda);
  const millones = formatearNumero(valor / 1_000_000, valor % 1_000_000 === 0 ? 0 : 1);
  const simbolo = SIMBOLO[moneda];
  return simbolo === "$" ? `$${millones} M` : `${simbolo} ${millones} M`;
}

/** Moneda local de cada país disponible en el bolsillo */
export const MONEDA_DE_PAIS: Record<CodigoPais, Moneda> = {
  CO: "COP",
  AR: "ARS",
  ES: "EUR",
  CL: "CLP",
  MX: "MXN",
  US: "USD",
};
