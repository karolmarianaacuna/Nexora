import { BookOpen, Briefcase, Home, LifeBuoy, Plane, type LucideIcon } from "lucide-react";
import type { IconoMeta } from "../types";

export const ICONO_META: Record<IconoMeta, LucideIcon> = {
  vivienda: Home,
  educacion: BookOpen,
  viaje: Plane,
  emergencia: LifeBuoy,
  emprendimiento: Briefcase,
};

/**
 * Ilustración de la meta. Para "vivienda" dibuja una casa moderna en SVG;
 * si el equipo prefiere fotos, se puede pasar `imagenUrl`.
 */
export function IlustracionMeta({
  icono,
  imagenUrl,
  className = "",
}: {
  icono: IconoMeta;
  imagenUrl?: string;
  className?: string;
}) {
  if (imagenUrl) {
    return <img src={imagenUrl} alt="" className={`object-cover ${className}`} />;
  }

  if (icono !== "vivienda") {
    const Icono = ICONO_META[icono];
    return (
      <div className={`flex items-center justify-center bg-nexus-100 text-nexus-600 ${className}`}>
        <Icono size={40} />
      </div>
    );
  }

  return (
    <svg viewBox="0 0 320 130" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <linearGradient id="cielo" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#fdf1ea" />
          <stop offset="100%" stopColor="#eaf5f3" /></linearGradient><linearGradient id="ventana" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#f6a95e" /><stop offset="100%" stopColor="#e8794a" />
        </linearGradient>
      </defs>
      <rect width="320" height="130" fill="url(#cielo)" /><g fill="#2f7f78" opacity="0.9"><ellipse cx="26" cy="86" rx="16" ry="28" /><rect x="24" y="100" width="4" height="14" fill="#7a5a43" /></g>
      <circle cx="250" cy="40" r="20" fill="#f6b79f" opacity="0.8" />
      {/* Palmas */}
      <g stroke="#2f7f78" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M64 104 C66 80 70 64 76 52" />
        <path d="M76 52 C66 46 56 48 50 54 M76 52 C84 42 96 42 102 48 M76 52 C72 40 76 32 84 28 M76 52 C86 54 92 62 94 70" />
        <path d="M290 104 C288 86 286 74 282 64" />
        <path d="M282 64 C274 58 266 60 262 66 M282 64 C290 56 300 58 304 64 M282 64 C282 54 288 48 294 46" />
      </g>
      {/* Casa */}
      <g>
        <rect x="104" y="54" width="150" height="58" fill="#f7f6f2" />
        <rect x="96" y="48" width="170" height="8" rx="2" fill="#dfe3e0" />
        <rect x="164" y="30" width="96" height="26" fill="#ffffff" />
        <rect x="158" y="26" width="108" height="6" rx="2" fill="#d4dad7" />
        <rect x="176" y="36" width="70" height="14" fill="url(#ventana)" />
        <rect x="116" y="66" width="44" height="34" fill="url(#ventana)" />
        <rect x="170" y="66" width="20" height="46" fill="#a87b5a" />
        <rect x="200" y="66" width="44" height="30" fill="url(#ventana)" />
        <line x1="138" y1="66" x2="138" y2="100" stroke="#f7f6f2" strokeWidth="1.5" />
        <line x1="222" y1="66" x2="222" y2="96" stroke="#f7f6f2" strokeWidth="1.5" />
      </g>
      {/* Colinas */}
      <path d="M0 112 C40 86 96 88 140 110 L140 130 L0 130 Z" fill="#f0896a" opacity="0.85" />
      <path d="M150 116 C210 92 270 96 320 108 L320 130 L150 130 Z" fill="#1f5c58" />
      <path d="M90 130 C140 106 200 106 250 130 Z" fill="#9fd3cb" opacity="0.9" />
    </svg>
  );
}
