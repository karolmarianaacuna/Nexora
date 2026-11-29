import type {
  BolsilloFamiliar,
  EstadoMiembroMes,
  ResumenMeta,
  SerieCrecimiento,
  SolicitudPago,
} from "../types";

/** Deriva progreso, tiempo restante y participación por miembro a partir de los aportes */
export function resumirMeta(bolsillo: BolsilloFamiliar, metaId: string): ResumenMeta | null {
  const meta = bolsillo.metas.find((m) => m.id === metaId);
  if (!meta) return null;

  const aportes = bolsillo.aportes.filter((a) => a.metaId === metaId);
  const ahorradoUsd = aportes.reduce((s, a) => s + a.montoUsd, 0);
  const faltanteUsd = Math.max(meta.objetivoUsd - ahorradoUsd, 0);
  const porcentaje = meta.objetivoUsd > 0 ? Math.min((ahorradoUsd / meta.objetivoUsd) * 100, 100) : 0;
  const mesesRestantes =
    faltanteUsd === 0 || meta.aporteMensualUsd <= 0
      ? 0
      : Math.max(1, Math.round(faltanteUsd / meta.aporteMensualUsd));

  const aportesPorMiembro = bolsillo.miembros
    .map((miembro) => {
      const propios = aportes.filter((a) => a.miembroId === miembro.id);
      const totalLocal = propios.reduce((s, a) => s + a.montoLocal, 0);
      const totalUsd = propios.reduce((s, a) => s + a.montoUsd, 0);
      return {
        miembro,
        totalLocal,
        totalUsd,
        porcentaje: ahorradoUsd > 0 ? (totalUsd / ahorradoUsd) * 100 : 0,
      };
    })
    // el usuario actual primero, luego por quien más ha aportado
    .sort((a, b) =>
      a.miembro.esUsuarioActual ? -1 : b.miembro.esUsuarioActual ? 1 : b.totalUsd - a.totalUsd,
    );

  return { meta, ahorradoUsd, porcentaje, faltanteUsd, mesesRestantes, aportesPorMiembro };
}

/** Porcentaje entero para mostrar (redondeado hacia abajo: nunca prometer de más) */
export function porcentajeVisible(p: number): number {
  return Math.floor(p);
}

/* ------------------------------------------------------------------ */
/* Estado del mes, crecimiento, hitos y aprobaciones                    */
/* ------------------------------------------------------------------ */

export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Índice absoluto de mes (año*12 + mes) en hora local */
function claveMes(fecha: Date): number {
  return fecha.getFullYear() * 12 + fecha.getMonth();
}

function etiquetaMes(clave: number): string {
  const anio = Math.floor(clave / 12);
  return `${MESES[clave % 12].slice(0, 3)} ${String(anio).slice(-2)}`;
}

/**
 * ¿Quién está al día este mes?
 * - al-dia: aportó en el mes actual
 * - pendiente: no ha aportado este mes, pero sí el anterior
 * - atrasado: tampoco aportó el mes anterior
 */
export function estadoDelMes(bolsillo: BolsilloFamiliar, metaId: string, ahora = new Date()): EstadoMiembroMes[] {
  const actual = claveMes(ahora);
  return bolsillo.miembros.map((miembro) => {
    const propios = bolsillo.aportes
      .filter((a) => a.metaId === metaId && a.miembroId === miembro.id)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
    const delMes = propios.filter((a) => claveMes(new Date(a.fecha)) === actual);
    const mesPasado = propios.some((a) => claveMes(new Date(a.fecha)) === actual - 1);
    return {
      miembro,
      estado: delMes.length > 0 ? "al-dia" : mesPasado ? "pendiente" : "atrasado",
      ultimoAporte: propios[0]?.fecha,
      aportadoMesUsd: delMes.reduce((s, a) => s + a.montoUsd, 0),
    };
  });
}

/** Ahorro acumulado mes a mes + proyección con el aporte mensual acordado */
export function serieCrecimiento(bolsillo: BolsilloFamiliar, metaId: string, ahora = new Date()): SerieCrecimiento {
  const meta = bolsillo.metas.find((m) => m.id === metaId);
  const aportes = bolsillo.aportes.filter((a) => a.metaId === metaId);
  if (!meta || aportes.length === 0) return { puntos: [], lograda: false };

  const claves = aportes.map((a) => claveMes(new Date(a.fecha)));
  const inicio = Math.min(...claves);
  const fin = Math.max(claveMes(ahora), ...claves);

  const puntos: SerieCrecimiento["puntos"] = [];
  let acumulado = 0;
  for (let k = inicio; k <= fin; k++) {
    acumulado = aportes.reduce((s, a, i) => (claves[i] <= k ? s + a.montoUsd : s), 0);
    puntos.push({ etiqueta: etiquetaMes(k), real: Math.round(acumulado) });
  }

  if (acumulado >= meta.objetivoUsd) return { puntos, lograda: true };
  if (meta.aporteMensualUsd <= 0) return { puntos, lograda: false };

  const meses = Math.min(Math.ceil((meta.objetivoUsd - acumulado) / meta.aporteMensualUsd), 60);
  puntos[puntos.length - 1].proyeccion = Math.round(acumulado); // une la línea con el último dato real
  for (let j = 1; j <= meses; j++) {
    puntos.push({
      etiqueta: etiquetaMes(fin + j),
      proyeccion: Math.round(Math.min(acumulado + j * meta.aporteMensualUsd, meta.objetivoUsd)),
    });
  }
  const llegada = fin + meses;
  return { puntos, lograda: false, llegada: { mes: llegada % 12, anio: Math.floor(llegada / 12) } };
}

/** Hitos de progreso que celebramos con confeti */
export const HITOS = [25, 50, 75, 100] as const;

/** Mayor hito que se cruzó al pasar de `antes` a `despues` (porcentajes 0–100), o null */
export function hitoCruzado(antes: number, despues: number): number | null {
  const cruzados = HITOS.filter((h) => Math.floor(antes) < h && Math.floor(despues) >= h);
  return cruzados.length ? cruzados[cruzados.length - 1] : null;
}

/** USD de la meta que aún no están comprometidos en solicitudes de pago */
export function disponibleUsd(bolsillo: BolsilloFamiliar, metaId: string): number {
  const ahorrado = bolsillo.aportes.filter((a) => a.metaId === metaId).reduce((s, a) => s + a.montoUsd, 0);
  const comprometido = bolsillo.solicitudes.filter((s) => s.metaId === metaId).reduce((t, s) => t + s.montoUsd, 0);
  return Math.max(ahorrado - comprometido, 0);
}

/** Suma la aprobación de un miembro; al completarse todos, la solicitud pasa a "enviado" */
export function aplicarAprobacion(solicitud: SolicitudPago, miembroId: string, totalMiembros: number): SolicitudPago {
  if (solicitud.estado === "enviado" || solicitud.aprobaciones.includes(miembroId)) return solicitud;
  const aprobaciones = [...solicitud.aprobaciones, miembroId];
  const completa = aprobaciones.length >= totalMiembros;
  return {
    ...solicitud,
    aprobaciones,
    estado: completa ? "enviado" : "pendiente",
    fechaEnvio: completa ? new Date().toISOString() : undefined,
  };
}
