import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownLeft, Bell, Check, ChevronRight, Globe2, Info, Pencil, Plus, Wallet } from "lucide-react";
import { useBolsillo } from "../BolsilloProvider";
import { estadoDelMes, MESES, porcentajeVisible } from "../lib/calculos";
import { formatearMoneda, formatearMonedaCompacta, NOMBRE_PAIS } from "../lib/monedas";
import type { BolsilloFamiliar, EstadoMiembroMes, Miembro, ResumenMeta } from "../types";
import { AvatarMiembro } from "./AvatarMiembro";
import { Bandera } from "./Bandera";
import { BarraConPerilla } from "./FrascoAhorro";
import { ICONO_META, IlustracionMeta } from "./IlustracionMeta";
import { GuideHelpButton } from "../../../components/preferences/ContextualGuide";

const VIDRIO =
  "border border-white/80 bg-white/55 shadow-[0_14px_36px_-18px_rgb(25_56_66/0.35),inset_0_0_0_1px_rgb(160_230_220/0.3)] backdrop-blur-xl";

/** Cabecera oscura con título, ilustración y la meta principal encima */
export function CabeceraHero({ usuario }: { usuario?: Miembro }) {
  return (
    <div className="nx-hero-oscuro relative overflow-hidden bg-gradient-to-br from-[#2d6d6b] via-[#25595d] to-[#1f4a52] pb-20 text-white">
      <div aria-hidden className="pointer-events-none absolute -top-10 -left-10 h-56 w-56 rounded-full bg-[#5fb7a6]/25 blur-3xl" />

      {/* Ventana con la casa, de cara al atardecer */}
      <div aria-hidden className="absolute top-16 -right-4 h-[170px] w-[190px] overflow-hidden rounded-tl-[56px] rounded-bl-[28px]">
        <IlustracionMeta icono="vivienda" className="h-full w-full scale-[1.7]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#25595d] via-[#25595d]/30 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#f0a07a]/25 to-transparent" />
      </div>

      <header className="relative flex items-center justify-between px-5 pt-4">
        <span className="text-[22px] font-extrabold tracking-tight">
          nexora<span className="text-[#f0846a]">.</span>
        </span>
        <div className="flex items-center gap-3">
          <GuideHelpButton className="border-white/25 bg-white/15 text-white hover:bg-white/25" module="pocket" />
          <button
            className="relative rounded-full border border-white/25 bg-white/15 p-2.5 backdrop-blur-md"
            aria-label="Notificaciones"
          >
            <Bell size={20} />
            <span className="absolute top-2 right-2.5 h-2.5 w-2.5 rounded-full bg-[#f0846a]" />
          </button>
          {usuario && (
            <div className="rounded-full border-2 border-white">
              <AvatarMiembro miembro={usuario} size={38} conBandera={false} className="[&>div]:border-0" />
            </div>
          )}
        </div>
      </header>

      <div className="relative px-5 pt-6">
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[12px] font-bold backdrop-blur-md">
          <Globe2 size={14} /> Mis bolsillos multipaís
        </span>
        <h1 className="text-[34px] leading-[1.08] font-extrabold tracking-tight">
          Bolsillo familiar
          <br />
          <span className="text-[#f0846a]">multipaís</span>
        </h1>
        <p className="mt-2.5 max-w-[250px] text-[15px] leading-snug text-white/85">
          Ahorren juntos, en distintas monedas y desde cualquier país.
        </p>
      </div>
    </div>
  );
}

/** Meta principal (superpuesta a la cabecera): lleva al detalle */
export function TarjetaMetaHero({ resumen }: { resumen: ResumenMeta }) {
  const { meta } = resumen;
  const Icono = ICONO_META[meta.icono];
  const pct = porcentajeVisible(resumen.porcentaje);
  return (
    <Link
      to={`/bolsillo-familiar/${meta.id}`}
      className={`relative z-10 -mt-14 mx-5 block rounded-[28px] p-4 ${VIDRIO} bg-white/70 transition active:scale-[0.99]`}
    >
      <div className="flex items-center gap-3.5">
        <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-2xl border border-white bg-gradient-to-br from-[#fdeee6] to-[#f8d9cb] text-[#f0694a] shadow-[inset_0_1px_2px_#fff]">
          <Icono size={30} strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xl font-extrabold tracking-tight text-tinta">{meta.nombre}</div>
          <div className="text-[15px] text-tinta">
            Meta: <b>{formatearMoneda(meta.objetivoUsd, "USD")}</b>
          </div>
        </div>
        <Pencil size={20} className="shrink-0 text-tinta" aria-label="Editar meta" />
      </div>
      <div className="mt-4 px-1" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <BarraConPerilla porcentaje={resumen.porcentaje} grosor={10} />
      </div>
      <div className="mt-2.5 flex items-center justify-between text-tinta">
        <span className="text-[15px]">{pct}% alcanzado</span>
        <span className="text-lg font-extrabold">{formatearMoneda(resumen.ahorradoUsd, "USD")}</span>
      </div>
    </Link>
  );
}

function diasRestantesDelMes(ahora = new Date()) {
  const ultimo = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0).getDate();
  return ultimo - ahora.getDate();
}

/** Miembros con su anillo de estado + resumen del mes con recordatorio */
export function FamiliaDelMes({ bolsillo, metaId }: { bolsillo: BolsilloFamiliar; metaId: string }) {
  const { avisar } = useBolsillo();
  const [recordados, setRecordados] = useState<Set<string>>(new Set());
  const estados = useMemo(() => estadoDelMes(bolsillo, metaId), [bolsillo, metaId]);
  const mes = MESES[new Date().getMonth()];
  const alDia = estados.filter((e) => e.estado === "al-dia").length;
  const dias = diasRestantesDelMes();
  const porRecordar = estados.find((e) => e.estado !== "al-dia" && !e.miembro.esUsuarioActual);
  const yaRecordado = porRecordar ? recordados.has(porRecordar.miembro.id) : false;

  function recordar(e: EstadoMiembroMes) {
    setRecordados((prev) => new Set(prev).add(e.miembro.id));
    const nombre = e.miembro.nombre;
    avisar(
      e.estado === "atrasado"
        ? `Recordatorio enviado a ${nombre}: «Hola ${nombre}, te extrañamos en la meta 💛 ¿nos acompañas cuando puedas?»`
        : `Recordatorio enviado a ${nombre}: «Hola ${nombre}, ¿nos acompañas con tu aporte de ${mes}? ¡Falta poquito!»`,
    );
  }

  const RADIO = 38;
  const LARGO = 2 * Math.PI * RADIO;

  return (
    <section className="px-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-tinta">
          <UsersIcono /> {bolsillo.nombre} ({bolsillo.miembros.length})
        </h2>
        <span className="flex items-center text-[15px] font-semibold text-nexus-500">
          Gestionar <ChevronRight size={18} />
        </span>
      </div>

      <ul className="mt-3 flex gap-3.5">
        {estados.map(({ miembro, estado }) => {
          const fraccion = estado === "al-dia" ? 1 : estado === "pendiente" ? 0.6 : 0.3;
          return (
            <li key={miembro.id} className="flex w-[76px] flex-col items-center text-center">
              <div className="relative h-[76px] w-[76px]">
                <svg viewBox="0 0 84 84" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
                  <circle cx="42" cy="42" r={RADIO} fill="none" stroke="#cfe3df" strokeWidth="4" />
                  <circle
                    cx="42"
                    cy="42"
                    r={RADIO}
                    fill="none"
                    stroke={estado === "al-dia" ? "#1f5a5c" : "#7fb8ae"}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={`${LARGO * fraccion} ${LARGO}`}
                  />
                </svg>
                <div className="absolute inset-[8px]">
                  <AvatarMiembro miembro={miembro} size={60} />
                </div>
              </div>
              <span className="mt-1.5 text-[15px] leading-tight font-bold text-tinta">{miembro.parentesco}</span>
              <span className="text-xs text-tinta-suave">{NOMBRE_PAIS[miembro.pais]}</span>
            </li>
          );
        })}
        <li className="flex w-[76px] flex-col items-center text-center">
          <button
            className="flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-dashed border-[#9ccdc2] text-tinta"
            aria-label="Invitar a un familiar"
          >
            <Plus size={28} strokeWidth={1.6} />
          </button>
          <span className="mt-1.5 text-[15px] text-tinta">Invitar</span>
        </li>
      </ul>

      <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[#dce9e6]/80 px-4 py-3">
        <p className="text-[14px] leading-snug text-tinta">
          {alDia === estados.length ? (
            <>
              <b>¡Todos al día!</b> en {mes}.
            </>
          ) : (
            <>
              <b>
                {alDia} de {estados.length} al día
              </b>{" "}
              en {mes}, {dias === 0 ? "hoy es el último día" : `quedan ${dias} ${dias === 1 ? "día" : "días"}`}.
            </>
          )}
        </p>
        {porRecordar && (
          <button
            onClick={() => recordar(porRecordar)}
            disabled={yaRecordado}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-[#e0583a] shadow-sm transition disabled:text-tinta-suave"
          >
            {yaRecordado ? <Check size={15} /> : <Bell size={15} />}
            {yaRecordado ? "Enviado" : `Recordar a ${porRecordar.miembro.nombre}`}
          </button>
        )}
      </div>
    </section>
  );
}

function UsersIcono() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
      <path d="M16 4.7a3.5 3.5 0 0 1 0 6.6M18.5 14.8c1.7.7 2.8 2.3 3.2 4.7" />
    </svg>
  );
}

/** Saldo del bolsillo: lo aportado en cada moneda + el total en dólares digitales */
export function SaldoBolsillo({ resumen }: { resumen: ResumenMeta }) {
  return (
    <section className={`mx-5 rounded-[28px] p-4 ${VIDRIO}`}>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-tinta">
          <Wallet size={22} strokeWidth={1.9} /> Saldo del bolsillo
        </h2>
        <Info size={20} className="text-tinta" aria-label="Saldos en la moneda de cada miembro" />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {resumen.aportesPorMiembro.map(({ miembro, totalLocal }) => (
          <div key={miembro.id} className="rounded-2xl border border-white bg-[#e3eeec]/80 px-3 py-2.5 shadow-[inset_0_1px_2px_#fff]">
            <div className="flex items-center gap-1.5 text-[15px] font-semibold text-tinta">
              <Bandera pais={miembro.pais} size={22} /> {miembro.moneda}
            </div>
            <div className="mt-1 truncate text-[19px] font-extrabold tracking-tight text-tinta" title={formatearMoneda(totalLocal, miembro.moneda)}>
              {formatearMonedaCompacta(totalLocal, miembro.moneda)}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[#c9dcd8] pt-3 text-tinta">
        <span className="text-base">Total en dólares digitales</span>
        <span className="text-xl font-extrabold">{formatearMoneda(resumen.ahorradoUsd, "USD")}</span>
      </div>
    </section>
  );
}

function fechaCorta(iso: string) {
  const f = new Date(iso);
  return `${f.getUTCDate()} de ${MESES[f.getUTCMonth()].slice(0, 3)}`;
}

/** Los últimos aportes de la familia */
export function ActividadReciente({ bolsillo, metaId }: { bolsillo: BolsilloFamiliar; metaId: string }) {
  const recientes = useMemo(
    () =>
      bolsillo.aportes
        .filter((a) => a.metaId === metaId)
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
        .slice(0, 2),
    [bolsillo.aportes, metaId],
  );
  if (recientes.length === 0) return null;

  return (
    <section className="px-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-tinta">Actividad reciente</h2>
        <Link to={`/bolsillo-familiar/${metaId}`} className="flex items-center text-[15px] font-semibold text-nexus-500">
          Ver todo <ChevronRight size={18} />
        </Link>
      </div>
      <ul className={`mt-3 overflow-hidden rounded-[24px] ${VIDRIO} bg-white/60`}>
        {recientes.map((a, i) => {
          const miembro = bolsillo.miembros.find((m) => m.id === a.miembroId);
          if (!miembro) return null;
          return (
            <li key={a.id} className={`flex items-center gap-3.5 px-4 py-3 ${i > 0 ? "border-t border-[#d3e3e0]" : ""}`}>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#a9d3c9] text-[#1f5a5c]">
                <ArrowDownLeft size={22} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[17px] font-bold text-tinta">
                  {miembro.esUsuarioActual ? "Tu aporte" : `Aporte de ${miembro.nombre}`}
                </div>
                <div className="flex items-center gap-1.5 text-sm text-tinta">
                  <Bandera pais={miembro.pais} size={18} /> {fechaCorta(a.fecha)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[17px] font-extrabold whitespace-nowrap text-[#1f5a5c]">
                  + {formatearMonedaCompacta(a.montoLocal, a.moneda)} {a.moneda}
                </div>
                <div className="text-sm text-tinta">≈ {formatearMoneda(a.montoUsd, "USD")}</div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
