
import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useBolsillo } from "../BolsilloProvider";
import { resumirMeta } from "../lib/calculos";
import { AportesPorPais, ProgresoGeneral } from "../components/Tarjetas";
import { Cargando } from "../components/Cargando";
import { FrascoHero } from "../components/FrascoAhorro";
import { GraficaCrecimiento } from "../components/GraficaCrecimiento";
import { HistorialAportes } from "../components/HistorialAportes";
import { HojaAportar } from "../components/HojaAportar";
import { UsarPlata } from "../components/UsarPlata";
import { ContextualGuide } from "../../../components/preferences/ContextualGuide";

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


  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-[#f6f8fb] via-[#e8eef4] to-[#dfe7ef]">
      <ContextualGuide module="pocket" contextNote={`Consulta el avance de ${resumen.meta.nombre}, sus aportes y el saldo disponible antes de realizar una nueva acción.`} />
      <FrascoHero resumen={resumen} volverA="/bolsillo-familiar" />

      <main className="flex flex-1 flex-col gap-4 px-5 pt-4 pb-2">
        <ProgresoGeneral resumen={resumen} />
        <GraficaCrecimiento bolsillo={bolsillo} metaId={metaId} />
        <AportesPorPais resumen={resumen} />
        <HistorialAportes bolsillo={bolsillo} metaId={metaId} />
        <UsarPlata bolsillo={bolsillo} resumen={resumen} />
      </main>

      {/* Botón flotante abajo, como en el diseño */}
      <div className="pointer-events-none sticky bottom-0 z-20 flex justify-center px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <button
          onClick={() => setHojaAbierta(true)}
          className="pointer-events-auto flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-nexus-700 to-nexus-500 px-9 py-4 font-semibold text-white shadow-[0_16px_32px_-10px_rgb(25_56_66/0.65)] transition hover:brightness-110 active:scale-[0.98]"
        >
          Hacer un nuevo aporte <Plus size={20} />
        </button>
      </div>

      <HojaAportar
        abierta={hojaAbierta}
        onCerrar={() => setHojaAbierta(false)}
        resumen={resumen}
        miembros={bolsillo.miembros}
      />
    </div>
  );
}
