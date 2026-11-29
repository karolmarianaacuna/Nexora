import { createContext, useContext } from "react";

/**
 * Permite que el módulo del bolsillo regrese a la app principal (Inicio).
 * Quien monta el módulo (GoalsView) entrega la función; si no hay, el botón no hace nada.
 */
export const SalidaBolsillo = createContext<(() => void) | null>(null);

export function useSalidaBolsillo() {
  return useContext(SalidaBolsillo);
}
