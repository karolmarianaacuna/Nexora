import { obtenerSupabase } from "../supabase";
import { repositorioSimulado } from "./simulado";
import { repositorioSupabase } from "./supabase";
import type { RepositorioBolsillo } from "./tipos";

export type { NuevaSolicitud, NuevoAporte, RepositorioBolsillo } from "./tipos";
export { repositorioSimulado, reiniciarDemo } from "./simulado";
export { repositorioSupabase } from "./supabase";

/** Usa Supabase si hay variables de entorno; si no, los datos simulados */
export function elegirRepositorio(): RepositorioBolsillo {
  return obtenerSupabase() ? repositorioSupabase : repositorioSimulado;
}
