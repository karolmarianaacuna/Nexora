
import { motion, useReducedMotion } from "framer-motion";
import type { CodigoPais, Miembro } from "../types";
import { AvatarMiembro } from "./AvatarMiembro";

/** Posición aproximada de cada país sobre el globo (viewBox 300×300) */
const PUNTOS: Partial<Record<CodigoPais, { x: number; y: number }>> = {
  CO: { x: 122, y: 148 },
  AR: { x: 146, y: 226 },
  ES: { x: 206, y: 96 },
  CL: { x: 134, y: 222 },
  MX: { x: 96, y: 118 },
  US: { x: 100, y: 92 },
};

/** Dónde va la burbuja del avatar respecto al punto (en % del contenedor) */
const BURBUJAS: Partial<Record<CodigoPais, { left: string; top: string }>> = {
  CO: { left: "4%", top: "30%" },
  AR: { left: "44%", top: "66%" },
  ES: { left: "70%", top: "4%" },
  CL: { left: "18%", top: "66%" },
  MX: { left: "2%", top: "8%" },
  US: { left: "18%", top: "0%" },
};

function arco(a: { x: number; y: number }, b: { x: number; y: number }) {
  // Curva que "sale" del globo para que parezca una ruta de vuelo
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 - 38;
  return `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`;
}

export function GloboFamiliar({ miembros }: { miembros: Miembro[] }) {
  const sinMovimiento = useReducedMotion();
  const conPunto = miembros.filter((m) => PUNTOS[m.pais]);
  const origen = conPunto.find((m) => m.esUsuarioActual) ?? conPunto[0];
  const rutas = conPunto.filter((m) => m.id !== origen?.id);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[320px]">
      <svg viewBox="0 0 300 300" className="h-full w-full" aria-hidden>
        <defs>
          <radialGradient id="mar" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#5fa9a0" />
            <stop offset="55%" stopColor="#2f7f78" />
            <stop offset="100%" stopColor="#123f3c" />
          </radialGradient>
          <radialGradient id="halo" cx="50%" cy="50%" r="50%">
            <stop offset="70%" stopColor="#c6e2dc" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#c6e2dc" stopOpacity="0" />
          </radialGradient>
          <clipPath id="esfera">
            <circle cx="150" cy="150" r="118" />
          </clipPath>
        </defs>

        <circle cx="150" cy="150" r="146" fill="url(#halo)" />
        <circle cx="150" cy="150" r="118" fill="url(#mar)" />

        {/* Continentes estilizados */}
        <g clipPath="url(#esfera)" fill="#7fc0b6" opacity="0.55">
          <path d="M62 66 C90 44 138 48 150 72 C142 88 126 98 120 114 C110 120 100 117 94 128 C82 114 64 98 62 66 Z" />
          <path d="M114 128 C130 129 160 144 168 168 C165 194 150 214 146 248 C134 232 127 206 121 186 C111 165 104 146 114 128 Z" />
          <path d="M188 66 C210 58 236 66 248 82 C240 94 226 98 220 108 C242 116 262 136 258 166 C248 192 232 206 222 218 C212 192 205 166 200 146 C190 130 181 114 190 100 C185 90 183 78 188 66 Z" />
        </g>
        {/* Brillo */}
        <ellipse cx="112" cy="92" rx="54" ry="30" fill="#ffffff" opacity="0.08" />

        {/* Rutas entre la persona y su familia */}
        {origen &&
          rutas.map((m, i) => {
            const d = arco(PUNTOS[origen.pais]!, PUNTOS[m.pais]!);
            return (
              <g key={m.id}>
                <motion.path
                  d={d}
                  fill="none"
                  stroke="#e9fbf7"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeDasharray="3 5"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 1.2, delay: 0.3 + i * 0.25, ease: "easeOut" }}
                />
                {!sinMovimiento && (
                  <motion.circle
                    r="2.6"
                    fill="#ffffff"
                    style={{ offsetPath: `path("${d}")` }}
                    initial={{ offsetDistance: "0%", opacity: 0 }}
                    animate={{ offsetDistance: "100%", opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 2.4, delay: 1.4 + i * 0.6, repeat: Infinity, repeatDelay: 1.2, ease: "easeInOut" }}
                  />
                )}
              </g>
            );
          })}

        {/* Puntos de cada país */}
        {conPunto.map((m) => {
          const p = PUNTOS[m.pais]!;
          return (
            <g key={m.id}>
              {!sinMovimiento && (
                <motion.circle
                  cx={p.x}
                  cy={p.y}
                  fill="#ffffff"
                  initial={{ r: 3, opacity: 0.5 }}
                  animate={{ r: [3, 9], opacity: [0.5, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                />
              )}
              <circle cx={p.x} cy={p.y} r="3.2" fill="#ffffff" />
            </g>
          );
        })}
      </svg>

      {/* Avatares flotando alrededor del globo */}
      {conPunto.map((m, i) => {
        const pos = BURBUJAS[m.pais]!;
        return (
          <motion.div
            key={m.id}
            className="absolute"
            style={pos}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={sinMovimiento ? { scale: 1, opacity: 1 } : { scale: 1, opacity: 1, y: [0, -5, 0] }}
            transition={{
              scale: { delay: 0.15 * i, type: "spring", stiffness: 260, damping: 18 },
              opacity: { delay: 0.15 * i },
              y: { duration: 3.2 + i * 0.4, repeat: Infinity, ease: "easeInOut", delay: 0.6 },
            }}
          >
            <AvatarMiembro miembro={m} size={64} />
          </motion.div>
        );
      })}
    </div>
  );
}
