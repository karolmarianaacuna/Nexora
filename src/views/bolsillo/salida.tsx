import { createContext, useContext } from "react";

/** A dónde puede ir la persona desde la barra inferior del bolsillo (lo resuelve la app principal) */
export type DestinoApp = "inicio" | "transferir" | "asistente" | "proteccion";

/**
 * Permite que el módulo del bolsillo navegue por la app principal.
 * Quien monta el módulo (GoalsView) entrega la función; si no hay, los botones no hacen nada.
 */
export const NavegacionApp = createContext<((destino: DestinoApp) => void) | null>(null);

export function useNavegacionApp() {
  return useContext(NavegacionApp);
}
