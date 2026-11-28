import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";

const COLORES = ["#193842", "#24515c", "#d3ebdd", "#e45b38", "#eb927d", "#f8f7f3", "#f4b69c"];

interface Pieza {
  id: number;
  x: number; // % horizontal de salida
  desvio: number; // px
  giro: number;
  retraso: number;
  duracion: number;
  tam: number;
  color: string;
  redonda: boolean;
}

function crearPiezas(cantidad: number): Pieza[] {
  return Array.from({ length: cantidad }, (_, id) => ({
    id,
    x: 5 + Math.random() * 90,
    desvio: (Math.random() - 0.5) * 160,
    giro: (Math.random() - 0.5) * 900,
    retraso: Math.random() * 0.5,
    duracion: 1.8 + Math.random() * 1.4,
    tam: 6 + Math.random() * 6,
    color: COLORES[Math.floor(Math.random() * COLORES.length)],
    redonda: Math.random() > 0.6,
  }));
}

/** Lluvia de confeti sobre toda la pantalla (no bloquea toques). Respeta "reducir movimiento". */
export function Confeti({ cantidad = 48 }: { cantidad?: number }) {
  const reducir = useReducedMotion();
  const [piezas] = useState(() => crearPiezas(cantidad));
  // Dentro del celular (o de la pantalla real), no sobre toda la ventana del computador
  const [pantalla] = useState(() => document.querySelector<HTMLElement>(".nx-screen, .nx-phone-real") ?? document.body);
  if (reducir) return null;

  // Portal: las hojas animadas tienen transform y recortarían un elemento fixed.
  // .nx-screen también tiene transform, así que el confeti queda contenido en el celular.
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
      {piezas.map((p) => (
        <motion.span
          key={p.id}
          className={`absolute top-0 block ${p.redonda ? "rounded-full" : "rounded-[2px]"}`}
          style={{ left: `${p.x}%`, width: p.tam, height: p.tam * (p.redonda ? 1 : 1.6), background: p.color }}
          initial={{ y: -20, x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: pantalla.clientHeight + 40, x: p.desvio, rotate: p.giro, opacity: [1, 1, 0] }}
          transition={{ duration: p.duracion, delay: p.retraso, ease: "easeIn" }}
        />
      ))}
    </div>,
    pantalla,
  );
}
