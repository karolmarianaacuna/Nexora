import type { Aporte, BolsilloFamiliar, Moneda, SolicitudPago } from "../../types";

export interface NuevoAporte {
  metaId: string;
  miembroId: string;
  montoLocal: number;
  moneda: Moneda;
  /** Mensaje opcional para la familia */
  mensaje?: string;
}

export interface NuevaSolicitud {
  metaId: string;
  solicitanteId: string;
  montoUsd: number;
  motivo: string;
  destino: string;
}

/** Contrato del repositorio: simulado y Supabase lo implementan igual */
export interface RepositorioBolsillo {
  obtener(): Promise<BolsilloFamiliar>;
  registrarAporte(input: NuevoAporte): Promise<Aporte>;
  /** Crea la solicitud (el solicitante queda aprobándola) */
  crearSolicitud(input: NuevaSolicitud): Promise<SolicitudPago>;
  aprobarSolicitud(solicitudId: string, miembroId: string): Promise<SolicitudPago>;
}

