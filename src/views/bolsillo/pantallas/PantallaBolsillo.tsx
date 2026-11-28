
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useBolsillo } from "../BolsilloProvider";
import { resumirMeta } from "../lib/calculos";
import type { ResumenMeta } from "../types";
import { BarraNavegacion } from "../components/BarraNavegacion";
import { Cargando } from "../components/Cargando";
import { EncabezadoPrincipal } from "../components/Encabezado";
import { GloboFamiliar } from "../components/GloboFamiliar";
import { HojaAportar } from "../components/HojaAportar";
import { SaldosPorMoneda, TarjetaMeta } from "../components/Tarjetas";
import { TarjetaAlDia } from "../components/TarjetaAlDia";

/** Pantalla 1: Bolsillo familiar (globo + meta principal + aportes por moneda) */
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
      <EncabezadoPrincipal usuario={usuario} />

      <main className="flex flex-1 flex-col gap-4 px-5 pt-5 pb-6">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-tinta">Bolsillo familiar</h1>
          <p className="mt-1 text-sm text-tinta-suave">
            Ahorremos y crezcamos juntos,
            <br />
            sin importar el país.
          </p>
        </motion.div>

        <GloboFamiliar miembros={bolsillo.miembros} />

        {resumenes.map((r) => (
          <TarjetaMeta key={r.meta.id} resumen={r} />
        ))}

        {principal && <SaldosPorMoneda resumen={principal} />}

        {principal && <TarjetaAlDia bolsillo={bolsillo} metaId={principal.meta.id} />}

        {principal && (
          <button
            onClick={() => setHojaAbierta(true)}
            className="mt-1 flex items-center justify-center gap-2 rounded-full bg-nexus-600 py-4 font-semibold text-white shadow-tarjeta transition hover:bg-nexus-700 active:scale-[0.98]"
          >
            Aportar a la meta <ArrowRight size={18} />
          </button>
        )}
      </main>

      <BarraNavegacion activa="ahorro" />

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
