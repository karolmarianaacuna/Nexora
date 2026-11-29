import { motion } from "framer-motion";
import { ArrowRight, Check, Info, ShieldCheck, Wallet } from "lucide-react";
import type { Miembro, ResumenMeta } from "../types";
import { useFormularioAporte } from "../hooks/useFormularioAporte";
import { porcentajeVisible } from "../lib/calculos";
import { convertir, formatearMoneda, formatearNumero, formatearTasa, TASAS_SIMULADAS } from "../lib/monedas";
import { AvatarMiembro } from "./AvatarMiembro";
import { Confeti } from "./Confeti";
import { HojaInferior } from "./HojaInferior";
import { BarraProgreso } from "./Tarjetas";

type Formulario = ReturnType<typeof useFormularioAporte>;
interface PasoProps {
  form: Formulario;
  resumen: ResumenMeta;
  miembros: Miembro[];
}

/** Paso 1: elegir monto (y mensaje opcional) */
function PasoMonto({ form, resumen, miembros }: PasoProps) {
  const { quien, monto, montoUsd, nuevoPorcentaje, rapidos, mensaje } = form;
  return (
    <div className="flex flex-col gap-4">
      {form.modoDemo && (
        <div>
          <span className="text-xs text-tinta-suave">Simular aporte de (modo demo)</span>
          <div className="mt-1.5 flex gap-2">
            {miembros.map((m) => (
              <button
                key={m.id}
                onClick={() => form.elegirMiembro(m.id)}
                className={`flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-xs font-medium transition ${
                  m.id === quien.id ? "border-nexus-600 bg-nexus-50 text-nexus-600" : "border-borde text-tinta-suave"
                }`}
              >
                <AvatarMiembro miembro={m} size={26} conBandera={false} />
                {m.parentesco}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="block">
        <span className="text-xs text-tinta-suave">¿Cuánto vas a aportar? ({quien.moneda})</span>
        <div className="mt-1 flex items-center gap-2 rounded-2xl border-2 border-nexus-200 px-4 py-3 focus-within:border-nexus-600">
          <span className="text-2xl font-bold text-tinta-suave">{quien.moneda === "EUR" ? "€" : "$"}</span>
          <input
            inputMode="numeric"
            autoFocus
            value={monto ? formatearNumero(monto) : ""}
            onChange={(e) => form.setTexto(e.target.value)}
            placeholder="0"
            className="w-full bg-transparent text-3xl font-extrabold text-tinta outline-none placeholder:text-borde"
          />
        </div>
      </label>

      <label className="block">
        <span className="text-xs text-tinta-suave">Mensaje para la familia (opcional)</span>
        <div className="mt-1 rounded-2xl border border-borde px-4 py-2.5 focus-within:border-nexus-600">
          <input
            value={mensaje}
            onChange={(e) => form.setMensaje(e.target.value)}
            maxLength={140}
            placeholder="Ej. ¡Cada mes más cerca de la casa!"
            className="w-full bg-transparent text-sm text-tinta outline-none placeholder:text-tinta-suave/60"
          />
        </div>
        {mensaje.length > 100 && <span className="mt-0.5 block text-right text-[10px] text-tinta-suave">{mensaje.length}/140</span>}
      </label>

      {form.usaMiCuenta && (
        <div
          role={form.sinSaldo || form.saldoInsuficiente ? "alert" : undefined}
          className={`flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs ${
            form.sinSaldo || form.saldoInsuficiente ? "bg-coral-suave text-tinta" : "bg-nexus-50 text-tinta-suave"
          }`}
        >
          <Wallet size={16} className={`mt-0.5 shrink-0 ${form.sinSaldo || form.saldoInsuficiente ? "text-coral" : "text-nexus-600"}`} />
          <span>
            {form.sinSaldo ? (
              <>
                <b>No tienes saldo en tu cuenta Nexora.</b> Recarga desde el Inicio para poder aportar.
              </>
            ) : form.saldoInsuficiente ? (
              <>
                <b>Saldo insuficiente.</b> Tienes {formatearMoneda(form.saldoEnSuMoneda, quien.moneda)} disponibles en tu cuenta;
                baja el monto para continuar.
              </>
            ) : (
              <>
                Saldo en tu cuenta: <b className="text-tinta">{formatearMoneda(form.saldoEnSuMoneda, quien.moneda)}</b>
              </>
            )}
          </span>
        </div>
      )}

      <div className="flex gap-2">
        {rapidos.map((v) => (
          <button
            key={v}
            onClick={() => form.setTexto(String(v))}
            disabled={form.usaMiCuenta && v > form.saldoEnSuMoneda}
            className="flex-1 rounded-full bg-nexus-50 py-2 text-xs font-semibold text-nexus-600 hover:bg-nexus-100 disabled:opacity-35"
          >
            {formatearMoneda(v, quien.moneda)}
          </button>
        ))}
      </div>

      {/* Lo que el aporte significa para cada miembro, en su moneda */}
      <div className="rounded-2xl bg-nexus-50 p-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-tinta-suave">Equivale a</span>
          <span className="font-bold text-tinta">{formatearMoneda(montoUsd, "USD")}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-tinta-suave">
          {miembros
            .filter((m) => m.moneda !== quien.moneda)
            .map((m) => (
              <span key={m.id}>
                {m.parentesco}: <b className="text-tinta">{formatearMoneda(convertir(monto, quien.moneda, m.moneda), m.moneda)}</b>
              </span>
            ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <BarraProgreso porcentaje={nuevoPorcentaje} grosor={8} />
          <span className="text-xs font-bold whitespace-nowrap text-nexus-600">
            {porcentajeVisible(resumen.porcentaje)}% → {porcentajeVisible(nuevoPorcentaje)}%
          </span>
        </div>
      </div>

      <button
        disabled={monto <= 0 || form.sinSaldo || form.saldoInsuficiente}
        onClick={() => form.irA("confirmar")}
        className="flex items-center justify-center gap-2 rounded-full bg-nexus-600 py-3.5 font-semibold text-white transition hover:bg-nexus-700 disabled:opacity-40"
      >
        Revisar aporte <ArrowRight size={18} />
      </button>
    </div>
  );
}

/** Paso 2: resumen y confirmación humana */
function PasoConfirmar({ form, resumen }: PasoProps) {
  const { quien, monto, montoUsd, nuevoPorcentaje, mensaje } = form;
  const filas: Array<[string, string]> = [
    ["Aporta", `${quien.parentesco === "Tú" ? "Tú" : quien.nombre} · ${quien.moneda}`],
    ["Monto", formatearMoneda(monto, quien.moneda)],
    ["Se guarda como", `${formatearMoneda(montoUsd, "USD")} en dólares digitales`],
    ["Tasa (simulada)", formatearTasa(TASAS_SIMULADAS[quien.moneda], quien.moneda)],
    ["Meta", `${resumen.meta.nombre} · ${porcentajeVisible(nuevoPorcentaje)}% tras el aporte`],
    ...(mensaje.trim() ? ([["Mensaje", `“${mensaje.trim()}”`]] as Array<[string, string]>) : []),
  ];
  return (
    <div className="flex flex-col gap-4">
      <dl className="divide-y divide-borde rounded-2xl border border-borde text-sm">
        {filas.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 px-4 py-2.5">
            <dt className="text-tinta-suave">{k}</dt>
            <dd className="text-right font-semibold text-tinta">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex gap-2 rounded-2xl bg-coral-suave p-3 text-xs text-tinta">
        <ShieldCheck size={18} className="shrink-0 text-coral" />
        <span>
          <b>Confirmación humana requerida.</b> Nada se mueve hasta que tú lo apruebes. Cada miembro aporta desde su propia cuenta;
          nadie maneja la plata de otro.{form.usaMiCuenta && " Este monto se descuenta de tu cuenta Nexora."}
        </span>
      </div>
      {form.error && <p className="text-sm text-red-600">{form.error}</p>}
      <div className="flex gap-2">
        <button onClick={() => form.irA("monto")} className="flex-1 rounded-full border border-borde py-3.5 font-semibold text-tinta">
          Editar
        </button>
        <button
          onClick={form.confirmar}
          disabled={form.enviando || form.sinSaldo || form.saldoInsuficiente}
          className="flex-[2] rounded-full bg-nexus-600 py-3.5 font-semibold text-white hover:bg-nexus-700 disabled:opacity-60"
        >
          {form.enviando ? "Registrando…" : "Confirmar aporte"}
        </button>
      </div>
    </div>
  );
}

/** Paso 3: aporte registrado (con confeti si cruzó un hito) */
function PasoListo({ form, resumen }: PasoProps) {
  const { quien, monto, montoUsd, hito } = form;
  return (
    <div className="flex flex-col items-center gap-3 pb-2 text-center">
      {hito !== null && <Confeti />}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 15 }}
        className="flex h-16 w-16 items-center justify-center rounded-full bg-nexus-600 text-white"
      >
        <Check size={32} strokeWidth={3} />
      </motion.div>
      <p className="text-sm text-tinta-suave">
        {formatearMoneda(monto, quien.moneda)} ({formatearMoneda(montoUsd, "USD")}) quedaron en{" "}
        <b className="text-tinta">{resumen.meta.nombre}</b>.
      </p>
      {hito !== null && (
        <motion.p
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-full bg-coral-suave px-4 py-1.5 text-sm font-bold text-tinta"
        >
          {hito === 100 ? "🎉 ¡Meta cumplida! Llegaron al 100%" : `🎉 ¡Llegaron al ${hito}% de la meta!`}
        </motion.p>
      )}
      <p className="flex items-center gap-1.5 text-xs text-tinta-suave">
        <Info size={14} /> Avisamos a tu familia del nuevo aporte.
      </p>
      <button onClick={form.cerrar} className="mt-2 w-full rounded-full bg-nexus-600 py-3.5 font-semibold text-white hover:bg-nexus-700">
        Ver la meta
      </button>
    </div>
  );
}

interface Props {
  abierta: boolean;
  onCerrar: () => void;
  resumen: ResumenMeta;
  miembros: Miembro[];
}

/** Hoja "Aportar a la meta": la lógica vive en useFormularioAporte, aquí solo se compone */
export function HojaAportar({ abierta, onCerrar, resumen, miembros }: Props) {
  const form = useFormularioAporte(resumen, miembros, onCerrar);
  const props = { form, resumen, miembros };

  return (
    <HojaInferior
      abierta={abierta}
      onCerrar={form.cerrar}
      titulo={form.paso === "listo" ? "¡Listo!" : `Aportar a ${resumen.meta.nombre}`}
      etiqueta="Aportar a la meta"
    >
      {form.paso === "monto" && <PasoMonto {...props} />}
      {form.paso === "confirmar" && <PasoConfirmar {...props} />}
      {form.paso === "listo" && <PasoListo {...props} />}
    </HojaInferior>
  );
}
