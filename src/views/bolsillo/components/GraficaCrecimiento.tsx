import { useId, useMemo } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MESES, serieCrecimiento } from "../lib/calculos";
import { formatearMoneda } from "../lib/monedas";
import type { BolsilloFamiliar } from "../types";

// Paleta de Nexora (src/styles/index.css); los atributos SVG de Recharts no aceptan var()
const COLOR_PETROLEO = "#193842";
const COLOR_CORAL = "#e45b38";
const COLOR_BORDE = "#e6eeed";
const COLOR_TEXTO = "#5b6b78";

/** Ahorro acumulado mes a mes (área) + proyección con el aporte mensual (línea punteada) */
export function GraficaCrecimiento({ bolsillo, metaId }: { bolsillo: BolsilloFamiliar; metaId: string }) {
  const idGrad = useId();
  const serie = useMemo(() => serieCrecimiento(bolsillo, metaId), [bolsillo, metaId]);
  const meta = bolsillo.metas.find((m) => m.id === metaId);
  if (!meta || serie.puntos.length === 0) return null;

  const conclusion = serie.lograda
    ? "¡Ya llegaron a la meta! 🎉"
    : serie.llegada
      ? `Si siguen así, llegan en ${MESES[serie.llegada.mes]} ${serie.llegada.anio}`
      : "Define un aporte mensual para ver cuándo llegan";

  return (
    <section className="rounded-[28px] border border-white/80 bg-white/55 p-5 shadow-[0_14px_36px_-16px_rgb(25_56_66/0.3),inset_0_0_0_1px_rgb(160_230_220/0.3)] backdrop-blur-xl">
      <h2 className="text-xl font-extrabold tracking-tight text-tinta">Crecimiento del ahorro</h2>
      <p className="mt-0.5 text-base text-tinta">{conclusion}</p>

      <div className="mt-3 h-48 w-full" role="img" aria-label={`Gráfica del ahorro acumulado. ${conclusion}`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={serie.puntos} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id={idGrad} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2a9d8f" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#2a9d8f" stopOpacity={0.03} />
              </linearGradient>
              <linearGradient id={`${idGrad}p`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLOR_CORAL} stopOpacity={0.28} />
                <stop offset="100%" stopColor={COLOR_CORAL} stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={COLOR_BORDE} />
            <XAxis dataKey="etiqueta" tick={{ fontSize: 10, fill: COLOR_TEXTO }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={14} />
            <YAxis
              tick={{ fontSize: 10, fill: COLOR_TEXTO }}
              tickLine={false}
              axisLine={false}
              domain={[0, meta.objetivoUsd]}
              tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
            />
            <Tooltip
              formatter={(v, nombre) => [formatearMoneda(Number(v), "USD"), nombre === "real" ? "Ahorrado" : "Proyección"]}
              contentStyle={{ borderRadius: 12, border: "1px solid #e6eeed", fontSize: 12 }}
            />
            <Area type="monotone" dataKey="proyeccion" stroke="none" fill={`url(#${idGrad}p)`} connectNulls legendType="none" tooltipType="none" />
            <Area type="monotone" dataKey="real" stroke={COLOR_PETROLEO} strokeWidth={2.5} fill={`url(#${idGrad})`} connectNulls={false} />
            <Line type="monotone" dataKey="proyeccion" stroke={COLOR_CORAL} strokeWidth={2.5} strokeDasharray="6 5" dot={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex items-center justify-center gap-4 text-[11px] text-tinta-suave">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-nexus-600" /> Ahorrado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0 w-4 border-t-2 border-dashed border-coral" /> Proyección ({formatearMoneda(meta.aporteMensualUsd, "USD")}/mes)
        </span>
      </div>
    </section>
  );
}
