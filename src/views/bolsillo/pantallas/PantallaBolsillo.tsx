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
import { ContextualGuide } from "../../../components/preferences/ContextualGuide";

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
      <div className="flex flex-1 flex-col bg-gradient-to-b from-[#eaf3f1] to-[#e2eded]">
        <ContextualGuide module="pocket" suggestedStep={principal ? 1 : 0} contextNote={principal ? `Tu meta principal registra su saldo y aportes disponibles. Consulta cuánto falta sin generar movimientos automáticos.` : 'Crea una meta para comenzar a organizar aportes y monedas.'} />
        <CabeceraHero usuario={usuario} />

        {principal && (
          <div className="flex flex-1 flex-col gap-5 pb-5">
            <TarjetaMetaHero resumen={principal} />
            <FamiliaDelMes bolsillo={bolsillo} metaId={principal.meta.id} />
            <SaldoBolsillo resumen={principal} />
            <ActividadReciente bolsillo={bolsillo} metaId={principal.meta.id} />

            <div className="px-5">
              <button
                onClick={() => setHojaAbierta(true)}
                className="flex w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#f2694a] to-[#fb9a5a] py-4 text-lg font-bold text-white shadow-[0_14px_28px_-10px_rgb(242_105_74/0.7)] transition hover:brightness-105 active:scale-[0.98]"
              >
                <Users size={22} /> Aportar a la meta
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
