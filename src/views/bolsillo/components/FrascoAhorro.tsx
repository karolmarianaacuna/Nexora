import { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, MoreHorizontal } from "lucide-react";
import { porcentajeVisible } from "../lib/calculos";
import { formatearMoneda } from "../lib/monedas";
import type { ResumenMeta } from "../types";
import { LogoNexus } from "./Encabezado";
import { ICONO_META } from "./IlustracionMeta";

/** Contorno del vidrio (cuello + hombros + cuerpo): también recorta lo que hay adentro */
const CUERPO = "M58 100 L242 100 C262 104 272 118 272 140 L272 282 Q272 322 232 322 L68 322 Q28 322 28 282 L28 140 C28 118 38 104 58 100 Z";
const FONDO = 322;
const TOPE = 112;

/** Generador pseudoaleatorio fijo: el frasco se ve igual en cada visita */
function semilla(n: number) {
  let t = n + 0x6d2b79f5;
  return () => {
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BILLETES = [
  ["#9ccf93", "#5f9d6c"],
  ["#9dc0e3", "#5f89b8"],
  ["#f7b58a", "#e47c4e"],
  ["#a9d6a0", "#6aa876"],
];

function Billete({ ids, tono }: { ids: string; tono: number }) {
  return (
    <g>
      <rect x="-31" y="-16" width="62" height="32" rx="4" fill={`url(#${ids}b${tono})`} stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1" />
      <rect x="-26" y="-11" width="52" height="22" rx="2" fill="none" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="0.8" />
      <circle r="8" fill="#ffffff" fillOpacity="0.22" />
      <circle r="4" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="0.8" />
    </g>
  );
}

function Moneda({ ids }: { ids: string }) {
  return (
    <g>
      <circle r="17" fill={`url(#${ids}oro)`} stroke="#b8820f" strokeWidth="1.2" />
      <circle r="12.5" fill="none" stroke="#fff0b3" strokeOpacity="0.8" strokeWidth="1.2" />
      <path d="M-5 3 C-4 -4 3 -6 6 -1 C8 3 3 7 -2 6 Z" fill="#c8960f" fillOpacity="0.55" />
      <path d="M-12 -6 A13 13 0 0 1 -2 -13" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </g>
  );
}

/** Frasco de vidrio que se llena según el avance de la meta */
export function FrascoAhorro({ resumen }: { resumen: ResumenMeta }) {
  const sinMovimiento = useReducedMotion();
  const ids = "fr-";
  const pct = porcentajeVisible(resumen.porcentaje);
  const fraccion = Math.min(Math.max(resumen.porcentaje / 100, 0), 1);
  const nivel = FONDO - (FONDO - TOPE - 14) * fraccion;

  const piezas = useMemo(() => {
    const rnd = semilla(7);
    const nBilletes = Math.round(15 * fraccion);
    const nMonedas = Math.round(13 * fraccion);
    const alto = FONDO - nivel;
    const billetes = Array.from({ length: nBilletes }, (_, i) => ({
      x: 44 + rnd() * 212,
      y: nivel + 6 + rnd() * Math.max(alto - 30, 6),
      r: -50 + rnd() * 100,
      tono: Math.floor(rnd() * BILLETES.length),
      i,
    })).sort((a, b) => a.y - b.y);
    const monedas = Array.from({ length: nMonedas }, (_, i) => ({
      x: 46 + rnd() * 208,
      y: nivel + 22 + rnd() * Math.max(alto - 40, 4),
      i,
    })).sort((a, b) => a.y - b.y);
    return { billetes, monedas };
  }, [fraccion, nivel]);

  const aparece = (i: number) =>
    sinMovimiento
      ? {}
      : {
          initial: { y: -50, opacity: 0 },
          animate: { y: 0, opacity: 1 },
          transition: { delay: 0.25 + i * 0.045, type: "spring" as const, stiffness: 140, damping: 16 },
        };

  return (
    <div className="relative mx-auto aspect-[300/340] w-full max-w-[330px]">
      <svg viewBox="0 0 300 340" className="h-full w-full overflow-visible" role="img" aria-label={`Frasco de ahorro al ${pct}%`}>
        <defs>
          <linearGradient id={`${ids}madera`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d9a96f" />
            <stop offset="55%" stopColor="#b9854a" />
            <stop offset="100%" stopColor="#8a5a2b" />
          </linearGradient>
          <linearGradient id={`${ids}metal`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b9096" />
            <stop offset="35%" stopColor="#3b4046" />
            <stop offset="100%" stopColor="#1f2327" />
          </linearGradient>
          <linearGradient id={`${ids}vidrio`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="18%" stopColor="#e8f1fb" stopOpacity="0.22" />
            <stop offset="82%" stopColor="#dbe8f6" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.5" />
          </linearGradient>
          <radialGradient id={`${ids}oro`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#fff3b0" />
            <stop offset="45%" stopColor="#f2c230" />
            <stop offset="100%" stopColor="#c48a0c" />
          </radialGradient>
          {BILLETES.map(([a, b], i) => (
            <linearGradient key={i} id={`${ids}b${i}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={a} />
              <stop offset="100%" stopColor={b} />
            </linearGradient>
          ))}
          <radialGradient id={`${ids}suelo`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#193842" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#193842" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${ids}interior`}>
            <path d={CUERPO} />
          </clipPath>
        </defs>

        {/* Decoración alrededor */}
        <g fill="none" stroke="#8fa3b8" strokeWidth="1.2" strokeLinejoin="round" opacity="0.8">
          <path d="M14 40 L48 26 L38 54 L31 44 Z M48 26 L31 44" />
          <path d="M252 20 L296 6 L276 40 L268 28 Z M296 6 L268 28" />
        </g>
        <g fill="#9aaec2" opacity="0.8">
          <path d="M240 56 l2.4 5 5.4 .8 -4 3.8 1 5.4 -4.8 -2.6 -4.8 2.6 1 -5.4 -4 -3.8 5.4 -.8z" transform="scale(0.8) translate(60 -4)" />
          <path d="M16 118 l2 4 4.4 .7 -3.2 3 .8 4.4 -4 -2.1 -4 2.1 .8 -4.4 -3.2 -3 4.4 -.7z" />
        </g>
        <path d="M282 70 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#f2a46c" />
        <path d="M6 76 C14 62 30 62 38 70 C30 82 16 84 6 76 Z" fill="#7fb083" opacity="0.85" />
        <path d="M268 158 C276 148 290 150 296 158 C288 168 276 168 268 158 Z" fill="#9db8b0" opacity="0.7" />

        <ellipse cx="150" cy="334" rx="112" ry="9" fill={`url(#${ids}suelo)`} />

        {/* Contenido */}
        <g clipPath={`url(#${ids}interior)`}>
          {piezas.billetes.map((b) => (
            <g key={`b${b.i}`} transform={`translate(${b.x} ${b.y}) rotate(${b.r})`}>
              <motion.g {...aparece(b.i)}>
                <Billete ids={ids} tono={b.tono} />
              </motion.g>
            </g>
          ))}
          {piezas.monedas.map((m) => (
            <g key={`m${m.i}`} transform={`translate(${m.x} ${m.y})`}>
              <motion.g {...aparece(m.i + 8)}>
                <Moneda ids={ids} />
              </motion.g>
            </g>
          ))}
        </g>

        {/* Vidrio del cuerpo */}
        <path d={CUERPO} fill={`url(#${ids}vidrio)`} stroke="#ffffff" strokeOpacity="0.85" strokeWidth="2" />
        <path d={CUERPO} fill="none" stroke="#9fb4c8" strokeOpacity="0.5" strokeWidth="1" />
        <path d="M44 140 C40 190 40 250 46 292" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M258 150 C260 190 260 240 256 270" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" fill="none" />

        {/* Cuello, cuerda y etiqueta */}
        <rect x="58" y="74" width="184" height="30" rx="6" fill={`url(#${ids}vidrio)`} stroke="#ffffff" strokeOpacity="0.8" />
        <path d="M56 90 C100 98 200 98 244 90" stroke="#c9a36b" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M56 90 C100 98 200 98 244 90" stroke="#8a6a3a" strokeWidth="6" strokeLinecap="butt" strokeDasharray="2 5" fill="none" opacity="0.55" />
        <path d="M232 93 C236 100 238 106 238 112" stroke="#c9a36b" strokeWidth="2" fill="none" />
        <circle cx="238" cy="120" r="11" fill="#b0865a" stroke="#6f4f2b" strokeWidth="1.5" />
        <circle cx="238" cy="120" r="7" fill="none" stroke="#e4c595" strokeOpacity="0.8" strokeWidth="1" />

        {/* Tapa: metal + madera */}
        <rect x="46" y="48" width="208" height="30" rx="7" fill={`url(#${ids}metal)`} />
        <rect x="48" y="50" width="204" height="3" rx="1.5" fill="#ffffff" fillOpacity="0.45" />
        <path d="M50 64 H250" stroke="#000" strokeOpacity="0.3" />
        <rect x="62" y="8" width="176" height="42" rx="14" fill={`url(#${ids}madera)`} />
        <g stroke="#6f4520" strokeOpacity="0.32" strokeWidth="1.2" fill="none" strokeLinecap="round">
          <path d="M76 20 C120 16 180 24 226 18" />
          <path d="M72 30 C130 26 190 34 230 28" />
          <path d="M78 40 C124 36 176 42 224 38" />
        </g>
        <path d="M74 14 C110 10 190 10 226 14" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" fill="none" />

        {/* Destellos dentro del frasco */}
        {!sinMovimiento &&
          [
            [70, 190],
            [150, 160],
            [228, 210],
            [110, 270],
          ].map(([x, y], i) => (
            <motion.circle
              key={i}
              cx={x}
              cy={y}
              r="2.2"
              fill="#fff6c8"
              animate={{ opacity: [0, 1, 0], scale: [0.6, 1.3, 0.6] }}
              transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.7 }}
            />
          ))}
      </svg>

      {/* Tarjeta de cristal con lo ahorrado */}
      <div className="absolute top-[41%] left-1/2 w-[66%] -translate-x-1/2 rounded-2xl border border-white/80 bg-white/60 px-4 py-3 text-center shadow-[0_16px_32px_-14px_rgb(25_56_66/0.45)] backdrop-blur-md">
        <div className="text-[30px] leading-none font-extrabold tracking-tight text-tinta">
          {formatearMoneda(resumen.ahorradoUsd, "USD")}
        </div>
        <div className="mt-1 text-[15px] text-tinta">Faltan {formatearMoneda(resumen.faltanteUsd, "USD")}</div>
        <div className="mt-2 flex items-center gap-2.5">
          <span className="text-sm font-bold text-tinta">{pct}%</span>
          <BarraConPerilla porcentaje={resumen.porcentaje} />
        </div>
      </div>
    </div>
  );
}

/** Barra coral con perilla al final del avance */
export function BarraConPerilla({ porcentaje, grosor = 8 }: { porcentaje: number; grosor?: number }) {
  return (
    <div className="relative w-full rounded-full bg-white/90 shadow-[inset_0_1px_2px_rgb(25_56_66/0.12)]" style={{ height: grosor }}>
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-[#f2694a] to-[#fb9a5a]"
        initial={{ width: 0 }}
        animate={{ width: `${porcentaje}%` }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
      <motion.span
        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#f2694a] shadow-[0_0_8px_rgb(242_105_74/0.7)]"
        style={{ width: grosor + 6, height: grosor + 6 }}
        initial={{ left: 0 }}
        animate={{ left: `${porcentaje}%` }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
    </div>
  );
}

/** Encabezado claro + título de la meta + frasco */
export function FrascoHero({ resumen, volverA }: { resumen: ResumenMeta; volverA: string }) {
  const Icono = ICONO_META[resumen.meta.icono];
  return (
    <div className="relative pb-0">
      <header className="grid grid-cols-[40px_1fr_40px] items-center px-3 pt-4">
        <Link to={volverA} className="rounded-full p-2 text-tinta" aria-label="Volver">
          <ChevronLeft size={24} />
        </Link>
        <div className="flex justify-center">
          <LogoNexus />
        </div>
        <button className="rounded-full p-2 text-tinta" aria-label="Más opciones">
          <MoreHorizontal size={24} />
        </button>
      </header>

      <div className="px-5 pt-5">
        <span className="text-[15px] text-tinta-suave">Meta de ahorro</span>
        <h1 className="mt-0.5 flex items-center gap-2.5 text-[32px] leading-tight font-extrabold tracking-tight text-tinta">
          <Icono size={32} strokeWidth={2} /> {resumen.meta.nombre}
        </h1>
        <p className="text-base text-tinta">{resumen.meta.descripcion}</p>
      </div>

      <div className="mt-4 px-5">
        <FrascoAhorro resumen={resumen} />
      </div>
    </div>
  );
}
