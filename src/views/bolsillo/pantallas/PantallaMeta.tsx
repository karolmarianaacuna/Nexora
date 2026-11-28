
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useBolsillo } from "../BolsilloProvider";
import { resumirMeta } from "../lib/calculos";
import { AportesPorPais, ProgresoGeneral } from "../components/Tarjetas";
import { Cargando } from "../components/Cargando";
import { EncabezadoDetalle } from "../components/Encabezado";
import { GraficaCrecimiento } from "../components/GraficaCrecimiento";
import { HistorialAportes } from "../components/HistorialAportes";
import { HojaAportar } from "../components/HojaAportar";
import { ICONO_META, IlustracionMeta } from "../components/IlustracionMeta";
import { UsarPlata } from "../components/UsarPlata";

/** Pantalla 2: detalle de una meta de ahorro (progreso + aportes por país) */
export function PantallaMeta({ metaId }: { metaId: string }) {
  const { bolsillo, cargando } = useBolsillo();
  const [hojaAbierta, setHojaAbierta] = useState(false);

  if (cargando || !bolsillo) return <Cargando />;

  const resumen = resumirMeta(bolsillo, metaId);
  if (!resumen) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-tinta-suave">No encontramos esta meta.</p>
        <Link to="/bolsillo-familiar" className="font-semibold text-nexus-600">
          Volver al bolsillo
        </Link>
      </div>
    );
  }

  const Icono = ICONO_META[resumen.meta.icono];

  return (
    <>
      <EncabezadoDetalle volverA="/bolsillo-familiar" />

      <main className="flex flex-1 flex-col gap-4 px-5 pt-4 pb-2">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <span className="text-xs text-tinta-suave">Meta de ahorro</span>
          <h1 className="mt-0.5 flex items-center gap-2 text-[26px] leading-tight font-extrabold tracking-tight text-tinta">
            <Icono size={28} strokeWidth={2} /> {resumen.meta.nombre}
          </h1>
          <p className="mt-0.5 text-sm text-tinta-suave">{resumen.meta.descripcion}</p>
        </motion.div>

        <IlustracionMeta icono={resumen.meta.icono} className="h-32 w-full rounded-3xl" />

        <ProgresoGeneral resumen={resumen} />
        <GraficaCrecimiento bolsillo={bolsillo} metaId={metaId} />
        <AportesPorPais resumen={resumen} />
        <HistorialAportes bolsillo={bolsillo} metaId={metaId} />
        <UsarPlata bolsillo={bolsillo} resumen={resumen} />
      </main>

      {/* Botón fijo abajo, como en el diseño */}
      <div className="sticky bottom-0 z-20 bg-gradient-to-t from-white via-white to-white/0 px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <button
          onClick={() => setHojaAbierta(true)}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-nexus-600 py-4 font-semibold text-white shadow-tarjeta transition hover:bg-nexus-700 active:scale-[0.98]"
        >
          Hacer un nuevo aporte <Plus size={18} />
        </button>
      </div>

      <HojaAportar
        abierta={hojaAbierta}
        onCerrar={() => setHojaAbierta(false)}
        resumen={resumen}
        miembros={bolsillo.miembros}
      />
    </>
  );
}
