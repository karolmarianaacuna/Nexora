import type { LucideIcon } from "lucide-react";
import { Globe2, Home, Mic, Send, ShieldCheck } from "lucide-react";
import { useNavegacionApp, type DestinoApp } from "../salida";

/**
 * Barra inferior del bolsillo: mismas opciones y destinos que la del Inicio de la app,
 * con "Mis bolsillos" como pestaña activa.
 */
export function BarraNavegacion() {
  const irA = useNavegacionApp();

  const item = (destino: DestinoApp, etiqueta: string, Icono: LucideIcon) => (
    <button
      type="button"
      onClick={() => irA?.(destino)}
      className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-oceano/75 transition hover:text-petroleo"
    >
      <Icono size={20} strokeWidth={2} />
      <span className="text-[10px] font-bold">{etiqueta}</span>
    </button>
  );

  return (
    <nav
      aria-label="Navegación principal"
      className="sticky bottom-0 z-20 border-t border-petroleo/10 bg-white/95 px-2 pt-1.5 pb-2 backdrop-blur-sm"
    >
      <div className="grid grid-cols-5 items-center">
        {item("inicio", "Inicio", Home)}
        {item("transferir", "Transferir", Send)}

        <div className="flex justify-center">
          <button
            type="button"
            aria-label="Abrir asistente de voz en vivo"
            onClick={() => irA?.("asistente")}
            className="relative -mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-coral to-salmon text-white shadow-lg ring-4 ring-white transition hover:brightness-95 active:scale-95"
          >
            <Mic size={24} strokeWidth={2.3} />
          </button>
        </div>

        <button
          type="button"
          aria-current="page"
          className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-petroleo"
        >
          <Globe2 size={20} strokeWidth={2.4} />
          <span className="text-[10px] font-extrabold">Mis bolsillos</span>
        </button>

        {item("proteccion", "Protección", ShieldCheck)}
      </div>
    </nav>
  );
}
