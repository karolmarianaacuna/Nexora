import { Link } from "react-router-dom";
import { ArrowLeftRight, Home, LineChart, Target, MoreHorizontal } from "lucide-react";
import { useSalidaBolsillo } from "../salida";

type Activa = "inicio" | "invertir" | "metas" | "mas";

/**
 * Barra inferior de la app. Probablemente el equipo ya tenga una compartida:
 * si es así, reemplaza este componente por la del layout general.
 */
export function BarraNavegacion({ activa = "metas" }: { activa?: Activa }) {
  const salir = useSalidaBolsillo();
  const clases = `flex flex-col items-center gap-0.5 text-[11px]`;
  const item = (id: Activa, href: string, etiqueta: string, Icono: typeof Home) => {
    const estilo = `${clases} ${activa === id ? "font-bold text-nexus-600" : "text-tinta-suave"}`;
    const contenido = (
      <>
        <Icono size={22} strokeWidth={activa === id ? 2.4 : 1.9} />
        {etiqueta}
      </>
    );
    // "Inicio" vuelve a la app principal cuando el módulo se monta dentro de ella
    if (id === "inicio" && salir) {
      return (
        <button type="button" onClick={salir} className={estilo}>
          {contenido}
        </button>
      );
    }
    return (
      <Link to={href} className={estilo}>
        {contenido}
      </Link>
    );
  };

  return (
    <nav className="sticky bottom-0 z-20 border-t border-white/70 bg-[#f1f7f5]/90 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
      <div className="grid grid-cols-5 items-end">
        {item("inicio", "/", "Inicio", Home)}
        {item("invertir", "/", "Invertir", LineChart)}
        <div className="flex flex-col items-center gap-0.5 text-[11px] text-tinta-suave">
          <Link
            to="/"
            aria-label="Transferir"
            className="-mt-8 flex h-16 w-16 items-center justify-center rounded-full border-[5px] border-white bg-gradient-to-br from-nexus-500 to-nexus-700 text-white shadow-[0_12px_24px_-8px_rgb(25_56_66/0.6)]"
          >
            <ArrowLeftRight size={24} />
          </Link>
          Transferir
        </div>
        {item("metas", "/bolsillo-familiar", "Metas", Target)}
        {item("mas", "/", "Más", MoreHorizontal)}
      </div>
    </nav>
  );
}
