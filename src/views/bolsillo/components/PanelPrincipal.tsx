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

const VIDRIO = "border border-petroleo/10 bg-white shadow-xs";

/** Cabecera limpia sobre marfil + tarjeta hero oscura unificada con el resto de Nexora */
export function CabeceraHero({ usuario }: { usuario?: Miembro }) {
  return (
    <div className="bg-marfil px-4 pt-3">
      <header className="mb-3 flex items-center justify-between">
        <span className="text-[20px] font-extrabold tracking-tight text-petroleo">
          nexora<span className="text-coral">.</span>
        </span>
        <div className="flex items-center gap-2.5">
          <button
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-petroleo/10 bg-white text-petroleo shadow-2xs transition active:scale-[0.97]"
            aria-label="Notificaciones"
          >
            <Bell size={18} />
            <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-coral" />
          </button>
          {usuario && (
            <div className="rounded-full ring-2 ring-petroleo/15">
              <AvatarMiembro miembro={usuario} size={36} conBandera={false} className="[&>div]:border-0" />
            </div>
          )}
        </div>
      </header>

      <div className="nx-hero-oscuro relative overflow-hidden rounded-2xl bg-gradient-to-br from-petroleo via-oceano to-[#132a33] p-4 text-white shadow-md">
        <div aria-hidden className="pointer-events-none absolute -top-10 -left-8 h-40 w-40 rounded-full bg-menta/15 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -right-10 -bottom-12 h-36 w-36 rounded-full bg-coral/15 blur-2xl" />

        {/* Ilustración integrada sutilmente a la derecha */}
        <div aria-hidden className="pointer-events-none absolute top-3 -right-5 h-[132px] w-[142px] overflow-hidden rounded-tl-[36px] rounded-bl-[20px] opacity-85">
          <IlustracionMeta icono="vivienda" className="h-full w-full scale-[1.55]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#173640] via-[#1b3f4a]/55 to-transparent" />
        </div>

        <div className="relative max-w-[235px]">
          <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-menta uppercase">
            <Globe2 size={12} /> Mis bolsillos multipaís
          </span>
          <h1 className="text-[22px] leading-[1.12] font-extrabold tracking-tight text-white">
            Bolsillo familiar <span className="text-menta">multipaís</span>
          </h1>
          <p className="mt-1.5 text-[12px] leading-snug text-white/80">
            Ahorren juntos, en distintas monedas y desde cualquier país.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Meta principal: lleva al detalle */
export function TarjetaMetaHero({ resumen }: { resumen: ResumenMeta }) {
  const { meta } = resumen;
  const Icono = ICONO_META[meta.icono];
  const pct = porcentajeVisible(resumen.porcentaje);
  return (
    <Link
      to={`/bolsillo-familiar/${meta.id}`}
      className={`mx-4 block rounded-2xl p-4 ${VIDRIO} transition active:scale-[0.98]`}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-petroleo/10 bg-menta/55 text-petroleo">
          <Icono size={24} strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-extrabold tracking-tight text-petroleo">{meta.nombre}</div>
          <div className="text-[12px] text-oceano">
            Meta: <b className="tabular-nums text-petroleo">{formatearMoneda(meta.objetivoUsd, "USD")}</b>
          </div>
        </div>
        <Pencil size={18} className="shrink-0 text-oceano/75" aria-label="Editar meta" />
      </div>
      <div className="mt-3.5" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <BarraConPerilla porcentaje={resumen.porcentaje} grosor={9} />
      </div>
      <div className="mt-2.5 flex items-center justify-between text-petroleo">
        <span className="text-[12px] font-semibold text-oceano">{pct}% alcanzado</span>
        <span className="text-[15px] font-extrabold tabular-nums">{formatearMoneda(resumen.ahorradoUsd, "USD")}</span>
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
    <section className="px-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-petroleo">
          <UsersIcono /> {bolsillo.nombre} ({bolsillo.miembros.length})
        </h2>
        <span className="flex items-center text-[12px] font-bold text-oceano">
          Gestionar <ChevronRight size={16} />
        </span>
      </div>

      <ul className="mt-3 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {estados.map(({ miembro, estado }) => {
          const fraccion = estado === "al-dia" ? 1 : estado === "pendiente" ? 0.6 : 0.3;
          return (
            <li key={miembro.id} className="flex w-[72px] shrink-0 flex-col items-center text-center">
              <div className="relative h-[72px] w-[72px]">
                <svg viewBox="0 0 84 84" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
                  <circle cx="42" cy="42" r={RADIO} fill="none" stroke="#d3ebdd" strokeWidth="4" />
                  <circle
                    cx="42"
                    cy="42"
                    r={RADIO}
                    fill="none"
                    stroke={estado === "al-dia" ? "#193842" : "#24515c"}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={`${LARGO * fraccion} ${LARGO}`}
                  />
                </svg>
                <div className="absolute inset-[7px]">
                  <AvatarMiembro miembro={miembro} size={58} />
                </div>
              </div>
              <span className="mt-1.5 text-[12px] leading-tight font-bold text-petroleo">{miembro.parentesco}</span>
              <span className="text-[11px] text-oceano/80">{NOMBRE_PAIS[miembro.pais]}</span>
            </li>
          );
        })}
        <li className="flex w-[72px] shrink-0 flex-col items-center text-center">
          <button
            className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-dashed border-petroleo/25 bg-white text-petroleo transition hover:border-oceano"
            aria-label="Invitar a un familiar"
          >
            <Plus size={24} strokeWidth={1.8} />
          </button>
          <span className="mt-1.5 text-[12px] font-semibold text-petroleo">Invitar</span>
        </li>
      </ul>

      <div className="mt-2.5 flex items-center justify-between gap-2.5 rounded-2xl border border-petroleo/10 bg-menta/45 px-3.5 py-2.5">
        <p className="text-[12px] leading-snug text-petroleo">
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
            className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-coral shadow-2xs transition disabled:text-oceano/60"
          >
            {yaRecordado ? <Check size={14} /> : <Bell size={14} />}
            {yaRecordado ? "Enviado" : `Recordar a ${porRecordar.miembro.nombre}`}
          </button>
        )}
      </div>
    </section>
  );
}

function UsersIcono() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
      <path d="M16 4.7a3.5 3.5 0 0 1 0 6.6M18.5 14.8c1.7.7 2.8 2.3 3.2 4.7" />
    </svg>
  );
}

/** Saldo del bolsillo: lo aportado en cada moneda + el total en dólares digitales */
export function SaldoBolsillo({ resumen }: { resumen: ResumenMeta }) {
  return (
    <section className={`mx-4 rounded-2xl p-4 ${VIDRIO}`}>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-petroleo">
          <Wallet size={18} strokeWidth={2} className="text-oceano" /> Saldo del bolsillo
        </h2>
        <Info size={18} className="text-oceano/70" aria-label="Saldos en la moneda de cada miembro" />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {resumen.aportesPorMiembro.map(({ miembro, totalLocal }) => (
          <div key={miembro.id} className="min-w-0 rounded-xl border border-petroleo/8 bg-marfil px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[12px] font-bold text-petroleo">
              <Bandera pais={miembro.pais} size={18} /> {miembro.moneda}
            </div>
            <div className="mt-1 truncate text-[15px] font-extrabold tracking-tight text-petroleo tabular-nums" title={formatearMoneda(totalLocal, miembro.moneda)}>
              {formatearMonedaCompacta(totalLocal, miembro.moneda)}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-petroleo/10 pt-3 text-petroleo">
        <span className="text-[13px] font-medium text-oceano">Total en dólares digitales</span>
        <span className="text-[16px] font-extrabold tabular-nums">{formatearMoneda(resumen.ahorradoUsd, "USD")}</span>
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
    <section className="px-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-extrabold tracking-tight text-petroleo">Actividad reciente</h2>
        <Link to={`/bolsillo-familiar/${metaId}`} className="flex items-center text-[12px] font-bold text-oceano">
          Ver todo <ChevronRight size={16} />
        </Link>
      </div>
      <ul className={`mt-2.5 divide-y divide-petroleo/5 overflow-hidden rounded-2xl ${VIDRIO}`}>
        {recientes.map((a) => {
          const miembro = bolsillo.miembros.find((m) => m.id === a.miembroId);
          if (!miembro) return null;
          return (
            <li key={a.id} className="flex items-center gap-3 px-3.5 py-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-menta/60 text-petroleo">
                <ArrowDownLeft size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-bold text-petroleo">
                  {miembro.esUsuarioActual ? "Tu aporte" : `Aporte de ${miembro.nombre}`}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-oceano/80">
                  <Bandera pais={miembro.pais} size={15} /> {fechaCorta(a.fecha)}
                </div>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-[13px] font-extrabold whitespace-nowrap text-petroleo">
                  + {formatearMonedaCompacta(a.montoLocal, a.moneda)} {a.moneda}
                </div>
                <div className="text-[11px] text-oceano/80">≈ {formatearMoneda(a.montoUsd, "USD")}</div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
