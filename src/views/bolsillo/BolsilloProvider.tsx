import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import type { Aporte, BolsilloFamiliar, SolicitudPago } from "./types";
import {
  elegirRepositorio,
  repositorioSimulado,
  type NuevaSolicitud,
  type NuevoAporte,
  type RepositorioBolsillo,
} from "./services/repositorio";

interface EstadoBolsillo {
  bolsillo: BolsilloFamiliar | null;
  cargando: boolean;
  modoDemo: boolean;
  aportar: (input: NuevoAporte) => Promise<Aporte>;
  crearSolicitud: (input: NuevaSolicitud) => Promise<SolicitudPago>;
  aprobarSolicitud: (solicitudId: string, miembroId: string) => Promise<SolicitudPago>;
  /** Muestra un aviso breve (toast) abajo de la pantalla */
  avisar: (mensaje: string) => void;
}

const Contexto = createContext<EstadoBolsillo | null>(null);

export function BolsilloProvider({ children }: { children: ReactNode }) {
  const [bolsillo, setBolsillo] = useState<BolsilloFamiliar | null>(null);
  const [repo, setRepo] = useState<RepositorioBolsillo>(() => elegirRepositorio());
  const [cargando, setCargando] = useState(true);
  const [toast, setToast] = useState<{ id: number; mensaje: string } | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const datos = await repo.obtener();
        if (activo) setBolsillo(datos);
      } catch (err) {
        // Sin sesión o sin Supabase: seguimos con los datos simulados para no romper la demo
        console.warn("[Bolsillo familiar] usando datos simulados:", err);
        const datos = await repositorioSimulado.obtener();
        if (activo) {
          setRepo(repositorioSimulado);
          setBolsillo(datos);
        }
      } finally {
        if (activo) setCargando(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, [repo]);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const avisar = useCallback((mensaje: string) => {
    clearTimeout(temporizador.current);
    setToast({ id: Date.now(), mensaje });
    temporizador.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const aportar = useCallback(
    async (input: NuevoAporte) => {
      const aporte = await repo.registrarAporte(input);
      setBolsillo((prev) => (prev ? { ...prev, aportes: [...prev.aportes, aporte] } : prev));
      return aporte;
    },
    [repo],
  );

  const crearSolicitud = useCallback(
    async (input: NuevaSolicitud) => {
      const solicitud = await repo.crearSolicitud(input);
      setBolsillo((prev) => (prev ? { ...prev, solicitudes: [...prev.solicitudes, solicitud] } : prev));
      return solicitud;
    },
    [repo],
  );

  const aprobarSolicitud = useCallback(
    async (solicitudId: string, miembroId: string) => {
      const solicitud = await repo.aprobarSolicitud(solicitudId, miembroId);
      setBolsillo((prev) =>
        prev ? { ...prev, solicitudes: prev.solicitudes.map((s) => (s.id === solicitudId ? solicitud : s)) } : prev,
      );
      return solicitud;
    },
    [repo],
  );

  const valor = useMemo(
    () => ({ bolsillo, cargando, aportar, crearSolicitud, aprobarSolicitud, avisar, modoDemo: repo === repositorioSimulado }),
    [bolsillo, cargando, aportar, crearSolicitud, aprobarSolicitud, avisar, repo],
  );

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex justify-center px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              className="pointer-events-auto flex w-full max-w-md items-start gap-2.5 rounded-2xl bg-nexus-900 px-4 py-3 text-sm text-white shadow-2xl"
            >
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-nexus-300" />
              <span>{toast.mensaje}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Contexto.Provider>
  );
}

export function useBolsillo() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("useBolsillo debe usarse dentro de <BolsilloProvider>");
  return ctx;
}
