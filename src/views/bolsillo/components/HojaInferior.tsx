import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

interface Props {
  abierta: boolean;
  onCerrar: () => void;
  titulo: string;
  /** Texto para lectores de pantalla (por defecto, el título) */
  etiqueta?: string;
  children: ReactNode;
}

/** Cascarón común de las hojas que suben desde abajo (fondo, animación, cabecera y cierre) */
export function HojaInferior({ abierta, onCerrar, titulo, etiqueta, children }: Props) {
  return (
    <AnimatePresence>
      {abierta && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button className="absolute inset-0 bg-tinta/40" aria-label="Cerrar" onClick={onCerrar} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={etiqueta ?? titulo}
            className="relative max-h-[92%] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-borde" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-tinta">{titulo}</h2>
              <button onClick={onCerrar} className="rounded-full p-1.5 text-tinta-suave hover:bg-nexus-50" aria-label="Cerrar">
                <X size={20} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
