import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | null | undefined;

/** Devuelve el cliente de Supabase, o null si faltan las variables de entorno */
export function obtenerSupabase(): SupabaseClient | null {
  if (cliente !== undefined) return cliente;
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const llave = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  cliente = url && llave ? createClient(url, llave) : null;
  return cliente;
}
