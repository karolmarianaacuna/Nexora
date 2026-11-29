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
  CO: { left: "3%", top: "30%" },
  AR: { left: "44%", top: "68%" },
  ES: { left: "70%", top: "2%" },
  CL: { left: "18%", top: "68%" },
  MX: { left: "2%", top: "8%" },
  US: { left: "18%", top: "0%" },
};

/** Motas decorativas flotando alrededor (posición en %, tamaño en px) */
const MOTAS = [
  { left: "92%", top: "34%", s: 7, c: "#8aa7c0" },
  { left: "6%", top: "78%", s: 6, c: "#9db8cf" },
  { left: "88%", top: "74%", s: 9, c: "#b7c9dc" },
  { left: "96%", top: "56%", s: 5, c: "#ffffff" },
  { left: "30%", top: "86%", s: 5, c: "#ffffff" },
];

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
    <div className="relative mx-auto aspect-square w-full max-w-[340px]">
      {/* Motas de fondo */}
      {MOTAS.map((m, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="absolute rounded-full"
          style={{ left: m.left, top: m.top, width: m.s, height: m.s, background: m.c, opacity: 0.7 }}
          animate={sinMovimiento ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 3 + i * 0.5, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <radialGradient id="mar" cx="32%" cy="26%" r="85%">
            <stop offset="0%" stopColor="#4fae9c" />
            <stop offset="45%" stopColor="#1f6e68" />
            <stop offset="100%" stopColor="#0c3338" />
          </radialGradient>
          <radialGradient id="halo" cx="50%" cy="50%" r="50%">
            <stop offset="72%" stopColor="#bfe6dc" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#bfe6dc" stopOpacity="0" />
          </radialGradient>
          {/* Sombra interior: da volumen de esfera */}
          <radialGradient id="volumen" cx="38%" cy="32%" r="75%">
            <stop offset="55%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#031417" stopOpacity="0.55" />
          </radialGradient>
          <linearGradient id="tierra" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#59c4a8" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#1f8a7c" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="ruta" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#a8fff0" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
          <radialGradient id="suelo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#193842" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#193842" stopOpacity="0" />
          </radialGradient>
          <filter id="brillo" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
          <clipPath id="esfera">
            <circle cx="150" cy="150" r="118" />
          </clipPath>
        </defs>

        {/* Sombra proyectada y atmósfera */}
        <ellipse cx="150" cy="286" rx="92" ry="9" fill="url(#suelo)" />
        <circle cx="150" cy="150" r="148" fill="url(#halo)" />
        <circle cx="150" cy="150" r="118" fill="url(#mar)" />

        {/* Continentes estilizados */}
        <g clipPath="url(#esfera)">
          <g fill="url(#tierra)">
            <path d="M62 66 C90 44 138 48 150 72 C142 88 126 98 120 114 C110 120 100 117 94 128 C82 114 64 98 62 66 Z" />
            <path d="M114 128 C130 129 160 144 168 168 C165 194 150 214 146 248 C134 232 127 206 121 186 C111 165 104 146 114 128 Z" />
            <path d="M188 66 C210 58 236 66 248 82 C240 94 226 98 220 108 C242 116 262 136 258 166 C248 192 232 206 222 218 C212 192 205 166 200 146 C190 130 181 114 190 100 C185 90 183 78 188 66 Z" />
          </g>
          {/* Cuadrícula sutil */}
          <g fill="none" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="0.8">
            <ellipse cx="150" cy="150" rx="118" ry="40" />
            <ellipse cx="150" cy="150" rx="118" ry="82" />
            <ellipse cx="150" cy="150" rx="40" ry="118" />
            <ellipse cx="150" cy="150" rx="82" ry="118" />
          </g>
          <circle cx="150" cy="150" r="118" fill="url(#volumen)" />
        </g>
        {/* Brillo especular */}
        <ellipse cx="108" cy="86" rx="52" ry="26" fill="#ffffff" opacity="0.12" transform="rotate(-24 108 86)" />

        {/* Rutas entre la persona y su familia */}
        {origen &&
          rutas.map((m, i) => {
            const d = arco(PUNTOS[origen.pais]!, PUNTOS[m.pais]!);
            return (
              <g key={m.id}>
                {/* Resplandor */}
                <motion.path
                  d={d}
                  fill="none"
                  stroke="#9ffbe9"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.45"
                  filter="url(#brillo)"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, delay: 0.3 + i * 0.25, ease: "easeOut" }}
                />
                <motion.path
                  d={d}
                  fill="none"
                  stroke="url(#ruta)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 1.2, delay: 0.3 + i * 0.25, ease: "easeOut" }}
                />
                {!sinMovimiento && (
                  <motion.circle
                    r="2.8"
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
                  animate={{ r: [3, 10], opacity: [0.5, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                />
              )}
              <circle cx={p.x} cy={p.y} r="5" fill="#9ffbe9" opacity="0.35" />
              <circle cx={p.x} cy={p.y} r="3.2" fill="#ffffff" />
            </g>
          );
        })}
      </svg>

      {/* Avatares de cristal flotando alrededor del globo */}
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
            <div className="rounded-full border border-white/80 bg-white/35 p-1.5 shadow-[0_10px_24px_-8px_rgb(25_56_66/0.4),inset_0_1px_2px_rgb(255_255_255/0.9)] backdrop-blur-md">
              <AvatarMiembro miembro={m} size={66} />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
