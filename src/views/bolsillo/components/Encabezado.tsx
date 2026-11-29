import { Link } from "react-router-dom";
import { Bell, ChevronLeft, MoreHorizontal } from "lucide-react";
import type { Miembro } from "../types";
import { AvatarMiembro } from "./AvatarMiembro";

export function LogoNexus() {
  return (
    <span className="flex items-center gap-1.5" aria-label="Nexora">
      <svg width="28" height="22" viewBox="0 0 28 22" aria-hidden>
        <path d="M2 20V3l8 9" stroke="var(--color-nexus-600)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M10 12l8-9v17" stroke="var(--color-coral)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
      <span className="text-lg font-bold tracking-tight text-tinta">
        nexora<span className="text-coral">.</span>
      </span>
    </span>
  );
}

/** Encabezado de la pantalla principal: logo, notificaciones y perfil */
export function EncabezadoPrincipal({ usuario }: { usuario?: Miembro }) {
  return (
    <header className="flex items-center justify-between px-5 pt-4">
      <LogoNexus />
      <div className="flex items-center gap-3">
        <button className="relative rounded-full p-2 text-tinta hover:bg-nexus-50" aria-label="Notificaciones">
          <Bell size={20} />
          <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-coral" />
        </button>
        {usuario && <AvatarMiembro miembro={usuario} size={34} conBandera={false} />}
      </div>
    </header>
  );
}

/** Encabezado de pantallas internas: volver, logo y menú */
export function EncabezadoDetalle({ volverA }: { volverA: string }) {
  return (
    <header className="grid grid-cols-[40px_1fr_40px] items-center px-3 pt-4">
      <Link to={volverA} className="rounded-full p-2 text-tinta hover:bg-nexus-50" aria-label="Volver">
        <ChevronLeft size={22} />
      </Link>
      <div className="flex justify-center">
        <LogoNexus />
      </div>
      <button className="rounded-full p-2 text-tinta hover:bg-nexus-50" aria-label="Más opciones">
        <MoreHorizontal size={22} />
      </button>
    </header>
  );
}
