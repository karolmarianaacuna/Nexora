import type { Aporte, BolsilloFamiliar, SolicitudPago } from "../../types";
import { BOLSILLO_DEMO } from "../../data/mock";
import { aplicarAprobacion } from "../../lib/calculos";
import { construirAporte } from "./aporte";
import type { RepositorioBolsillo } from "./tipos";

/* Repositorio simulado: datos de demo + lo que se hace en el navegador (localStorage) */

const CLAVE_APORTES = "nexus:bolsillo:aportes-extra";
const CLAVE_SOLICITUDES = "nexus:bolsillo:solicitudes";
const CLAVE_CREADO = "nexus:bolsillo:creado";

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

/* ---- Bolsillo creado por el usuario con el asistente "Crear bolsillo multipaís" ---- */

export function leerBolsilloCreado(): BolsilloFamiliar | null {
  try {
    const crudo = window.localStorage.getItem(CLAVE_CREADO);
    return crudo ? (JSON.parse(crudo) as BolsilloFamiliar) : null;
  } catch {
    return null;
  }
}

export function hayBolsilloCreado(): boolean {
  return leerBolsilloCreado() !== null;
}

/** Guarda el bolsillo nuevo y deja en blanco los aportes/solicitudes simulados anteriores */
export function guardarBolsilloCreado(bolsillo: BolsilloFamiliar) {
  try {
    window.localStorage.setItem(CLAVE_CREADO, JSON.stringify(bolsillo));
  } catch {
    /* sin almacenamiento disponible: el bolsillo vive solo en esta sesión */
  }
}

export function borrarBolsilloCreado() {
  try {
    window.localStorage.removeItem(CLAVE_CREADO);
  } catch {
    /* nada que borrar */
  }
}

/** Aportes y solicitudes guardados que pertenecen a las metas de este bolsillo */
function delBolsillo(base: BolsilloFamiliar): BolsilloFamiliar {
  const metas = new Set(base.metas.map((m) => m.id));
  return {
    ...base,
    aportes: [...base.aportes, ...leer<Aporte>(CLAVE_APORTES).filter((a) => metas.has(a.metaId))],
    solicitudes: [...base.solicitudes, ...leer<SolicitudPago>(CLAVE_SOLICITUDES).filter((s) => metas.has(s.metaId))],
  };
}

export const repositorioSimulado: RepositorioBolsillo = {
  async obtener() {
    return delBolsillo(leerBolsilloCreado() ?? BOLSILLO_DEMO);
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
    const total = (leerBolsilloCreado() ?? BOLSILLO_DEMO).miembros.length;
    const nueva = aplicarAprobacion(actual, miembroId, total);
    guardar(CLAVE_SOLICITUDES, todas.map((s) => (s.id === solicitudId ? nueva : s)));
    return nueva;
  },
};

/** Borra lo hecho durante la demo (aportes, solicitudes y el bolsillo creado) antes de presentar */
export function reiniciarDemo() {
  try {
    window.localStorage.removeItem(CLAVE_APORTES);
    window.localStorage.removeItem(CLAVE_SOLICITUDES);
    window.localStorage.removeItem(CLAVE_CREADO);
  } catch {
    /* nada que borrar */
  }
}
