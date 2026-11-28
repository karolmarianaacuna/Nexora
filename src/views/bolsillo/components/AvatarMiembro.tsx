import type { Miembro } from "../types";
import { Bandera } from "./Bandera";

interface Props {
  miembro: Miembro;
  size?: number;
  conBandera?: boolean;
  className?: string;
}

/** Foto del miembro (o sus iniciales) con la bandera de su país en la esquina */
export function AvatarMiembro({ miembro, size = 44, conBandera = true, className = "" }: Props) {
  const iniciales = miembro.nombre
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <div
        className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[3px] border-white font-bold text-tinta shadow-tarjeta"
        style={{ background: miembro.color, fontSize: size * 0.34 }}
      >
        {miembro.fotoUrl ? (
          <img src={miembro.fotoUrl} alt={miembro.nombre} className="h-full w-full object-cover" />
        ) : (
          iniciales
        )}
      </div>
      {conBandera && (
        <Bandera
          pais={miembro.pais}
          size={Math.round(size * 0.36)}
          className="absolute -right-0.5 -bottom-0.5 border-2 border-white box-content"
        />
      )}
    </div>
  );
}
