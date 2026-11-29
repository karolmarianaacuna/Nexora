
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
    <div className="flex flex-1 flex-col overflow-x-hidden bg-marfil text-petroleo">
      <FrascoHero resumen={resumen} volverA="/bolsillo-familiar" />

      <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-2">
        <ProgresoGeneral resumen={resumen} />
        <GraficaCrecimiento bolsillo={bolsillo} metaId={metaId} />
        <AportesPorPais resumen={resumen} />
        <HistorialAportes bolsillo={bolsillo} metaId={metaId} />
        <UsarPlata bolsillo={bolsillo} resumen={resumen} />
      </main>

      {/* Botón flotante abajo, alineado con el diseño Nexora */}
      <div className="pointer-events-none sticky bottom-0 z-20 flex justify-center px-4 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          onClick={() => setHojaAbierta(true)}
          className="pointer-events-auto flex min-h-[48px] items-center justify-center gap-2.5 rounded-2xl bg-petroleo px-7 py-3 text-[14px] font-extrabold text-white shadow-md transition hover:bg-oceano active:scale-[0.98]"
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
    </div>
  );
}
