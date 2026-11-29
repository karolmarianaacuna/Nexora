import { obtenerSupabase } from "../supabase";
import { hayBolsilloCreado, repositorioSimulado } from "./simulado";
import { repositorioSupabase } from "./supabase";
import type { RepositorioBolsillo } from "./tipos";

export type { NuevaSolicitud, NuevoAporte, RepositorioBolsillo } from "./tipos";
export {
  repositorioSimulado,
  reiniciarDemo,
  leerBolsilloCreado,
  guardarBolsilloCreado,
  borrarBolsilloCreado,
  hayBolsilloCreado,
} from "./simulado";
export { repositorioSupabase } from "./supabase";

/**
 * Usa Supabase si hay variables de entorno; si no, los datos simulados.
 * Un bolsillo creado con el asistente vive en el navegador, así que también usa el simulado.
 */
export function elegirRepositorio(): RepositorioBolsillo {
  if (hayBolsilloCreado()) return repositorioSimulado;
  return obtenerSupabase() ? repositorioSupabase : repositorioSimulado;
}
