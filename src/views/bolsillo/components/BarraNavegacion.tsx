import { Link } from "react-router-dom";
import { BarChart3, Grid2x2, Home, Mic, Send } from "lucide-react";

/**
 * Barra inferior de la app. Probablemente el equipo ya tenga una compartida:
 * si es así, reemplaza este componente por la del layout general.
 */
export function BarraNavegacion({ activa = "ahorro" }: { activa?: "inicio" | "mover" | "ahorro" | "mas" }) {
  const item = (id: typeof activa, href: string, etiqueta: string, Icono: typeof Home) => (
    <Link
      to={href}
      className={`flex flex-col items-center gap-0.5 text-[10px] ${activa === id ? "font-semibold text-nexus-600" : "text-tinta-suave"}`}
    >
      <Icono size={20} />
      {etiqueta}
    </Link>
  );

  return (
    <nav className="sticky bottom-0 z-20 border-t border-borde bg-white/95 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
      <div className="grid grid-cols-5 items-end">
        {item("inicio", "/", "Inicio", Home)}
        {item("mover", "/", "Mover dinero", Send)}
        <div className="flex justify-center">
          <Link
            to="/"
            aria-label="Asistente por voz"
            className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-nexus-100 text-nexus-600 shadow-tarjeta"
          >
            <Mic size={22} />
          </Link>
        </div>
        {item("ahorro", "/bolsillo-familiar", "Ahorro", BarChart3)}
        {item("mas", "/", "Más", Grid2x2)}
      </div>
    </nav>
  );
}
