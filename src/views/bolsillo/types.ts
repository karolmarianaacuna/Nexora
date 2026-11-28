// Tipos del módulo Bolsillo familiar

export type CodigoPais = "CO" | "AR" | "ES" | "CL" | "MX" | "US";
export type Moneda = "COP" | "ARS" | "EUR" | "CLP" | "MXN" | "USD";

export interface Miembro {
  id: string;
  nombre: string;
  /** Cómo lo ve el usuario actual: "Tú", "Hermano", "Primo"... */
  parentesco: string;
  pais: CodigoPais;
  moneda: Moneda;
  /** Color de fondo del avatar (cuando no hay foto) */
  color: string;
  fotoUrl?: string;
  esUsuarioActual?: boolean;
}

export type IconoMeta = "vivienda" | "educacion" | "viaje" | "emergencia" | "emprendimiento";

export interface MetaAhorro {
  id: string;
  nombre: string;
  descripcion: string;
  icono: IconoMeta;
  /** La meta se lleva en USD (dólares digitales) para que sea comparable entre países */
  objetivoUsd: number;
  /** Aporte mensual que el grupo acordó, en USD */
  aporteMensualUsd: number;
}

export interface Aporte {
  id: string;
  metaId: string;
  miembroId: string;
  montoLocal: number;
  moneda: Moneda;
  montoUsd: number;
  /** Unidades de moneda local por 1 USD al momento del aporte */
  tasa: number;
  fecha: string; // ISO
  /** Mensaje opcional para la familia ("¡Vamos por la casa!") */
  mensaje?: string;
}

export type EstadoSolicitud = "pendiente" | "enviado";

/** Solicitud para usar la plata de la meta: la deben aprobar TODOS los miembros */
export interface SolicitudPago {
  id: string;
  metaId: string;
  solicitanteId: string;
  montoUsd: number;
  motivo: string;
  destino: string;
  estado: EstadoSolicitud;
  /** Ids de los miembros que ya aprobaron */
  aprobaciones: string[];
  fecha: string; // ISO
  fechaEnvio?: string; // ISO, cuando se completó la aprobación
}

export type EstadoMes = "al-dia" | "pendiente" | "atrasado";

/** Estado de un miembro respecto a los aportes del mes actual */
export interface EstadoMiembroMes {
  miembro: Miembro;
  estado: EstadoMes;
  /** Fecha ISO de su último aporte (si tiene alguno) */
  ultimoAporte?: string;
  /** Lo aportado este mes, en USD */
  aportadoMesUsd: number;
}

export interface PuntoCrecimiento {
  etiqueta: string; // "nov 26"
  /** Ahorro acumulado real (solo meses ya transcurridos) */
  real?: number;
  /** Proyección según el aporte mensual acordado */
  proyeccion?: number;
}

export interface SerieCrecimiento {
  puntos: PuntoCrecimiento[];
  /** Mes estimado de llegada a la meta (si siguen aportando lo acordado) */
  llegada?: { mes: number; anio: number };
  lograda: boolean;
}

export interface BolsilloFamiliar {
  id: string;
  nombre: string;
  miembros: Miembro[];
  metas: MetaAhorro[];
  aportes: Aporte[];
  solicitudes: SolicitudPago[];
}

/** Resumen calculado de una meta (no se guarda, se deriva de los aportes) */
export interface ResumenMeta {
  meta: MetaAhorro;
  ahorradoUsd: number;
  porcentaje: number; // 0–100
  faltanteUsd: number;
  mesesRestantes: number;
  aportesPorMiembro: Array<{
    miembro: Miembro;
    totalLocal: number;
    totalUsd: number;
    porcentaje: number; // participación sobre lo ahorrado
  }>;
}
