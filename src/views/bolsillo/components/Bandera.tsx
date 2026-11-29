import type { CodigoPais } from "../types";

/** Banderas en SVG (los emojis de bandera no se ven en Windows) */
export function Bandera({ pais, size = 16, className = "" }: { pais: CodigoPais; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 rounded-full ring-1 ring-black/5 ${className}`}
      role="img"
      aria-label={`Bandera ${pais}`}
    >
      <defs>
        <clipPath id={`c-${pais}`}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#c-${pais})`}>{FRANJAS[pais]}</g>
    </svg>
  );
}

const FRANJAS: Record<CodigoPais, React.ReactNode> = {
  CO: (
    <>
      <rect width="24" height="12" fill="#FCD116" />
      <rect y="12" width="24" height="6" fill="#003893" />
      <rect y="18" width="24" height="6" fill="#CE1126" />
    </>
  ),
  AR: (
    <>
      <rect width="24" height="24" fill="#74ACDF" />
      <rect y="8" width="24" height="8" fill="#FFFFFF" />
      <circle cx="12" cy="12" r="2.2" fill="#F6B40E" />
    </>
  ),
  ES: (
    <>
      <rect width="24" height="24" fill="#AA151B" />
      <rect y="6" width="24" height="12" fill="#F1BF00" />
    </>
  ),
  CL: (
    <>
      <rect width="24" height="12" fill="#FFFFFF" />
      <rect y="12" width="24" height="12" fill="#D52B1E" />
      <rect width="10" height="12" fill="#0039A6" />
      <circle cx="5" cy="6" r="1.8" fill="#FFFFFF" />
    </>
  ),
  MX: (
    <>
      <rect width="8" height="24" fill="#006847" />
      <rect x="8" width="8" height="24" fill="#FFFFFF" />
      <rect x="16" width="8" height="24" fill="#CE1126" />
      <circle cx="12" cy="12" r="2" fill="#8C6239" />
    </>
  ),
  US: (
    <>
      <rect width="24" height="24" fill="#FFFFFF" />
      {[0, 2, 4, 6].map((i) => (
        <rect key={i} y={i * 3.43} width="24" height="1.72" fill="#B22234" />
      ))}
      <rect y="13.7" width="24" height="1.72" fill="#B22234" />
      <rect y="17.1" width="24" height="1.72" fill="#B22234" />
      <rect y="20.6" width="24" height="1.72" fill="#B22234" />
      <rect width="11" height="12" fill="#3C3B6E" />
    </>
  ),
};
