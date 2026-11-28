import type { Aporte, SolicitudPago } from "../../types";
import { BOLSILLO_DEMO } from "../../data/mock";
import { aplicarAprobacion } from "../../lib/calculos";
import { construirAporte } from "./aporte";
import type { RepositorioBolsillo } from "./tipos";

/* Repositorio simulado: datos de demo + lo que se hace en el navegador (localStorage) */

const CLAVE_APORTES = "nexus:bolsillo:aportes-extra";
const CLAVE_SOLICITUDES = "nexus:bolsillo:solicitudes";

function leer<T>(clave: string): T[] {
  try {
    const crudo = window.localStorage.getItem(clave);
    return crudo ? (JSON.parse(crudo) as T[]) : [];
  } catch {
    return [];
  }
}

function guardar<T>(clave: string, valores: T[]) {
  try {
    window.localStorage.setItem(clave, JSON.stringify(valores));
  } catch {
    /* sin almacenamiento disponible: el dato vive solo en memoria */
  }
}

export const repositorioSimulado: RepositorioBolsillo = {
  async obtener() {
    return {
      ...BOLSILLO_DEMO,
      aportes: [...BOLSILLO_DEMO.aportes, ...leer<Aporte>(CLAVE_APORTES)],
      solicitudes: [...BOLSILLO_DEMO.solicitudes, ...leer<SolicitudPago>(CLAVE_SOLICITUDES)],
    };
  },
  async registrarAporte(input) {
    const aporte = construirAporte(input);
    guardar(CLAVE_APORTES, [...leer<Aporte>(CLAVE_APORTES), aporte]);
    return aporte;
  },
  async crearSolicitud(input) {
    const solicitud: SolicitudPago = {
      id: crypto.randomUUID(),
      ...input,
      estado: "pendiente",
      aprobaciones: [input.solicitanteId],
      fecha: new Date().toISOString(),
    };
    guardar(CLAVE_SOLICITUDES, [...leer<SolicitudPago>(CLAVE_SOLICITUDES), solicitud]);
    return solicitud;
  },
  async aprobarSolicitud(solicitudId, miembroId) {
    const todas = leer<SolicitudPago>(CLAVE_SOLICITUDES);
    const actual = todas.find((s) => s.id === solicitudId);
    if (!actual) throw new Error("No existe la solicitud");
    const nueva = aplicarAprobacion(actual, miembroId, BOLSILLO_DEMO.miembros.length);
    guardar(CLAVE_SOLICITUDES, todas.map((s) => (s.id === solicitudId ? nueva : s)));
    return nueva;
  },
};

/** Borra los aportes hechos durante la demo (útil antes de presentar) */
export function reiniciarDemo() {
  try {
    window.localStorage.removeItem(CLAVE_APORTES);
    window.localStorage.removeItem(CLAVE_SOLICITUDES);
  } catch {
    /* nada que borrar */
  }
}
