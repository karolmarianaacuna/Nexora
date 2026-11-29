import { useMemo, useState } from "react";
import { Users } from "lucide-react";
import { useBolsillo } from "../BolsilloProvider";
import { resumirMeta } from "../lib/calculos";
import type { ResumenMeta } from "../types";
import { BarraNavegacion } from "../components/BarraNavegacion";
import { Cargando } from "../components/Cargando";
import { HojaAportar } from "../components/HojaAportar";
import {
  ActividadReciente,
  CabeceraHero,
  FamiliaDelMes,
  SaldoBolsillo,
  TarjetaMetaHero,
} from "../components/PanelPrincipal";

/** Pantalla 1: Bolsillo familiar multipaís (meta + familia + saldo por moneda + actividad) */
export function PantallaBolsillo() {
  const { bolsillo, cargando } = useBolsillo();
  const [hojaAbierta, setHojaAbierta] = useState(false);

  const resumenes = useMemo(
    () =>
      bolsillo
        ? bolsillo.metas.map((m) => resumirMeta(bolsillo, m.id)).filter((r): r is ResumenMeta => r !== null)
        : [],
    [bolsillo],
  );

  if (cargando || !bolsillo) return <Cargando />;

  const usuario = bolsillo.miembros.find((m) => m.esUsuarioActual);
  const principal = resumenes[0];

  return (
    <>
      <div className="flex flex-1 flex-col overflow-x-hidden bg-marfil text-petroleo">
        <CabeceraHero usuario={usuario} />

        {principal && (
          <div className="flex flex-1 flex-col gap-4 pt-3 pb-5">
            <TarjetaMetaHero resumen={principal} />
            <FamiliaDelMes bolsillo={bolsillo} metaId={principal.meta.id} />
            <SaldoBolsillo resumen={principal} />
            <ActividadReciente bolsillo={bolsillo} metaId={principal.meta.id} />

            <div className="px-4">
              <button
                onClick={() => setHojaAbierta(true)}
                className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl bg-petroleo py-3.5 text-[15px] font-extrabold text-white shadow-sm transition hover:bg-oceano active:scale-[0.98]"
              >
                <Users size={20} /> Aportar a la meta
              </button>
            </div>
          </div>
        )}
      </div>

      <BarraNavegacion />

      {principal && (
        <HojaAportar
          abierta={hojaAbierta}
          onCerrar={() => setHojaAbierta(false)}
          resumen={principal}
          miembros={bolsillo.miembros}
        />
      )}
    </>
  );
}
