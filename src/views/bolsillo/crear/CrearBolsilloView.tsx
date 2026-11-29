import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Globe2,
  Plus,
  ShieldCheck,
  Target,
  Trash2,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import { guardarBolsilloCreado, hayBolsilloCreado } from "../services/repositorio";
import { formatearMoneda, formatearNumero, MONEDA_DE_PAIS, NOMBRE_PAIS, TASAS_SIMULADAS } from "../lib/monedas";
import type { BolsilloFamiliar, CodigoPais, IconoMeta, Miembro } from "../types";
import { Bandera } from "../components/Bandera";
import { AvatarMiembro } from "../components/AvatarMiembro";
import { ContextualGuide, GuideHelpButton } from "../../../components/preferences/ContextualGuide";
import { ICONO_META } from "../components/IlustracionMeta";

/* ============================ Datos del asistente ============================ */

const PAISES: CodigoPais[] = ["CO", "AR", "ES", "CL", "MX", "US"];
const PARENTESCOS = ["Hermano/a", "Mamá", "Papá", "Primo/a", "Pareja", "Amigo/a", "Otro"];
const COLORES = ["#F4B69C", "#9FD3CB", "#B9C7F2", "#F6D68F", "#C9E4A8", "#E8B4D8"];
const MAX_MIEMBROS = 6;

const METAS: Array<{ icono: IconoMeta; etiqueta: string; nombre: string; descripcion: string }> = [
  { icono: "vivienda", etiqueta: "Vivienda", nombre: "Vivienda familiar", descripcion: "Nuestro hogar, sin fronteras." },
  { icono: "educacion", etiqueta: "Estudios", nombre: "Educación", descripcion: "Invertir en el futuro, juntos." },
  { icono: "viaje", etiqueta: "Viaje", nombre: "Viaje en familia", descripcion: "Nos vemos pronto, sin importar la distancia." },
  { icono: "emergencia", etiqueta: "Emergencias", nombre: "Fondo de emergencia", descripcion: "Tranquilidad para todos." },
  { icono: "emprendimiento", etiqueta: "Negocio", nombre: "Emprendimiento", descripcion: "Una idea que crece entre todos." },
];

interface Invitado {
  id: string;
  nombre: string;
  parentesco: string;
  pais: CodigoPais;
}

const PASOS = ["Cómo funciona", "Tu meta", "Tu familia", "Confirmar"] as const;

const CAMPO =
  "w-full rounded-2xl border border-petroleo/12 bg-white px-4 py-3 text-[15px] font-semibold text-petroleo outline-none transition placeholder:font-normal placeholder:text-oceano/50 focus:border-oceano focus:ring-2 focus:ring-menta";

/* ================================== Vista =================================== */

interface Props {
  /** Nombre de pila del usuario (viene de su cuenta Nexora) */
  nombreUsuario: string;
  onBack: () => void;
  /** Se llama al terminar: lleva al bolsillo recién creado */
  onCreated: () => void;
}

/**
 * Asistente "Crear bolsillo multipaís": explica cómo funciona, define la meta en USD,
 * suma a la familia (cada quien con la moneda de su país) y guarda el bolsillo.
 */
export function CrearBolsilloView({ nombreUsuario, onBack, onCreated }: Props) {
  const [paso, setPaso] = useState(0);
  const [terminado, setTerminado] = useState(false);

  // Paso 1: meta
  const [nombreGrupo, setNombreGrupo] = useState("Mi familia");
  const [iconoMeta, setIconoMeta] = useState<IconoMeta>("vivienda");
  const [nombreMeta, setNombreMeta] = useState(METAS[0].nombre);
  const [objetivo, setObjetivo] = useState("18000");
  const [aporte, setAporte] = useState("930");

  // Paso 2: familia
  const [miPais, setMiPais] = useState<CodigoPais>("CO");
  const [invitados, setInvitados] = useState<Invitado[]>([]);
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevoParentesco, setNuevoParentesco] = useState(PARENTESCOS[0]);
  const [nuevoPais, setNuevoPais] = useState<CodigoPais>("AR");

  const objetivoNum = Number(objetivo);
  const aporteNum = Number(aporte);
  const reemplaza = useMemo(() => hayBolsilloCreado(), []);

  const errorMeta =
    nombreGrupo.trim().length < 2
      ? "Ponle un nombre al grupo."
      : nombreMeta.trim().length < 2
        ? "Ponle un nombre a la meta."
        : !(objetivoNum >= 100)
          ? "La meta debe ser de al menos USD 100."
          : !(aporteNum > 0)
            ? "Define cuánto aportarán entre todos cada mes."
            : aporteNum > objetivoNum
              ? "El aporte mensual no puede superar la meta."
              : null;

  const errorFamilia = invitados.length < 1 ? "Invita al menos a una persona para crear un bolsillo compartido." : null;

  const mesesEstimados = aporteNum > 0 && objetivoNum > 0 ? Math.ceil(objetivoNum / aporteNum) : 0;
  const totalMiembros = invitados.length + 1;
  const porPersonaUsd = totalMiembros > 0 ? aporteNum / totalMiembros : 0;

  function elegirMeta(icono: IconoMeta) {
    const previa = METAS.find((m) => m.icono === iconoMeta);
    const nueva = METAS.find((m) => m.icono === icono)!;
    setIconoMeta(icono);
    // solo cambia el nombre si aún tiene el sugerido (no pisa lo que escribió la persona)
    if (!nombreMeta.trim() || nombreMeta === previa?.nombre) setNombreMeta(nueva.nombre);
  }

  function agregarInvitado() {
    if (nuevoNombre.trim().length < 2 || invitados.length + 1 >= MAX_MIEMBROS) return;
    setInvitados((prev) => [
      ...prev,
      { id: crypto.randomUUID(), nombre: nuevoNombre.trim(), parentesco: nuevoParentesco, pais: nuevoPais },
    ]);
    setNuevoNombre("");
  }

  function crear() {
    const miembros: Miembro[] = [
      {
        id: "m-tu",
        nombre: nombreUsuario || "Tú",
        parentesco: "Tú",
        pais: miPais,
        moneda: MONEDA_DE_PAIS[miPais],
        color: COLORES[0],
        esUsuarioActual: true,
      },
      ...invitados.map((inv, i) => ({
        id: `m-${inv.id.slice(0, 8)}`,
        nombre: inv.nombre,
        parentesco: inv.parentesco.replace("/a", ""),
        pais: inv.pais,
        moneda: MONEDA_DE_PAIS[inv.pais],
        color: COLORES[(i + 1) % COLORES.length],
      })),
    ];
    const meta = METAS.find((m) => m.icono === iconoMeta)!;
    const bolsillo: BolsilloFamiliar = {
      id: `bolsillo-${crypto.randomUUID().slice(0, 8)}`,
      nombre: nombreGrupo.trim(),
      miembros,
      metas: [
        {
          id: `meta-${crypto.randomUUID().slice(0, 8)}`,
          nombre: nombreMeta.trim(),
          descripcion: meta.descripcion,
          icono: iconoMeta,
          objetivoUsd: Math.round(objetivoNum),
          aporteMensualUsd: Math.round(aporteNum),
        },
      ],
      aportes: [],
      solicitudes: [],
    };
    guardarBolsilloCreado(bolsillo);
    setTerminado(true);
  }

  function siguiente() {
    if (paso === 1 && errorMeta) return;
    if (paso === 2 && errorFamilia) return;
    if (paso === 3) return crear();
    setPaso((p) => p + 1);
  }

  const bloqueado = (paso === 1 && !!errorMeta) || (paso === 2 && !!errorFamilia);
  const IconoMeta = ICONO_META[iconoMeta];

  /* ------------------------------ Pantalla final ------------------------------ */
  if (terminado) {
    return (
      <main className="flex min-h-full flex-col items-center justify-center gap-5 bg-gradient-to-b from-menta/60 to-marfil px-6 py-10 text-center text-petroleo">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 14 }}
          className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-petroleo to-oceano text-white shadow-xl"
        >
          <Check size={46} strokeWidth={3} />
        </motion.div>
        <div>
          <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">¡Bolsillo creado!</h1>
          <p className="mx-auto mt-2 max-w-[290px] text-[15px] text-oceano">
            «{nombreMeta}» ya está listo. Ahora cada persona puede aportar en la moneda de su país.
          </p>
        </div>
        <ul className="flex -space-x-2">
          {[{ nombre: nombreUsuario || "Tú", pais: miPais, color: COLORES[0] }, ...invitados.map((i, k) => ({ nombre: i.nombre, pais: i.pais, color: COLORES[(k + 1) % COLORES.length] }))].map((m, i) => (
            <li key={i}>
              <AvatarMiembro
                miembro={{ id: String(i), nombre: m.nombre, parentesco: "", pais: m.pais, moneda: MONEDA_DE_PAIS[m.pais], color: m.color }}
                size={52}
              />
            </li>
          ))}
        </ul>
        <button
          onClick={onCreated}
          className="mt-2 flex w-full max-w-[320px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-coral to-salmon py-4 text-base font-extrabold text-white shadow-[0_14px_28px_-10px_rgb(228_91_56/0.7)] transition active:scale-[0.98]"
        >
          Ir a mi bolsillo <ArrowRight size={20} />
        </button>
      </main>
    );
  }

  /* ---------------------------------- Pasos ---------------------------------- */
  return (
    <main className="relative flex min-h-full flex-col bg-marfil text-petroleo">
      <ContextualGuide module="pocket" contextNote="Define una meta, moneda y objetivo. Crear el bolsillo no añade aportes ni conversiones por sí solo." />
      <header className="flex items-center gap-2 px-3 pt-4">
        <button
          onClick={() => (paso === 0 ? onBack() : setPaso((p) => p - 1))}
          aria-label="Volver"
          className="rounded-full p-2 transition hover:bg-menta/40"
        >
          <ChevronLeft size={24} />
        </button>
        <GuideHelpButton className="ml-auto" module="pocket" />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold tracking-wider text-oceano uppercase">
            Paso {paso + 1} de {PASOS.length}
          </div>
          <div className="text-lg font-extrabold tracking-tight">{PASOS[paso]}</div>
        </div>
        <button onClick={onBack} aria-label="Cerrar" className="rounded-full p-2 transition hover:bg-menta/40">
          <X size={22} />
        </button>
      </header>

      <div className="mx-5 mt-3 flex gap-1.5" aria-hidden>
        {PASOS.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= paso ? "bg-coral" : "bg-petroleo/10"}`} />
        ))}
      </div>

      <div className="flex-1 px-5 pt-5 pb-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={paso}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col gap-4"
          >
            {/* ---------- Paso 0: cómo funciona ---------- */}
            {paso === 0 && (
              <>
                <div>
                  <h1 className="text-[27px] leading-tight font-extrabold tracking-tight">
                    Ahorra con tu familia,{" "}
                    <span className="text-coral">sin importar el país</span>
                  </h1>
                  <p className="mt-2 text-[15px] leading-snug text-oceano">
                    Un bolsillo multipaís es una meta compartida: todos aportan desde su país, en su propia moneda,
                    y la meta se cuenta en dólares digitales para que sea justa para todos.
                  </p>
                </div>
                <ol className="flex flex-col gap-3">
                  {[
                    { i: Target, t: "1. Defines la meta", d: "Ponle nombre y cuánto necesitan, en USD. Por ejemplo: una casa por USD 18.000." },
                    { i: UserPlus, t: "2. Invitas a tu familia", d: "Suma a quien quieras, esté donde esté: Colombia, Argentina, España y más." },
                    { i: Wallet, t: "3. Cada quien aporta en su moneda", d: "Tú pones pesos, tu hermano pesos argentinos, tu primo euros. Nexora convierte todo a USD con la tasa del día." },
                    { i: ShieldCheck, t: "4. Todos deciden juntos", d: "Para usar la plata, todos los miembros deben aprobar. Nadie la saca solo." },
                  ].map(({ i: Icono, t, d }) => (
                    <li key={t} className="flex gap-3.5 rounded-2xl border border-petroleo/10 bg-white p-3.5 shadow-2xs">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-menta text-petroleo">
                        <Icono size={22} />
                      </span>
                      <div>
                        <div className="text-[15px] font-extrabold">{t}</div>
                        <p className="mt-0.5 text-[13px] leading-snug text-oceano">{d}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="flex items-start gap-2 rounded-2xl bg-menta/60 px-3.5 py-3 text-[12px] leading-snug text-petroleo">
                  <Globe2 size={16} className="mt-0.5 shrink-0" />
                  Prototipo: las tasas de cambio y los saldos son simulados, no se mueve dinero real.
                </p>
              </>
            )}

            {/* ---------- Paso 1: meta ---------- */}
            {paso === 1 && (
              <>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold">Nombre del grupo</span>
                  <input className={CAMPO} value={nombreGrupo} onChange={(e) => setNombreGrupo(e.target.value)} maxLength={40} placeholder="Familia Rodríguez" />
                </label>

                <div>
                  <span className="mb-2 block text-[13px] font-bold">¿Para qué ahorran?</span>
                  <div className="grid grid-cols-5 gap-2">
                    {METAS.map((m) => {
                      const Icono = ICONO_META[m.icono];
                      const activa = m.icono === iconoMeta;
                      return (
                        <button
                          key={m.icono}
                          type="button"
                          onClick={() => elegirMeta(m.icono)}
                          aria-pressed={activa}
                          className={`flex flex-col items-center gap-1 rounded-2xl border px-1 py-2.5 text-[10px] font-bold transition ${activa ? "border-petroleo bg-petroleo text-white shadow-md" : "border-petroleo/10 bg-white text-petroleo"}`}
                        >
                          <Icono size={22} />
                          {m.etiqueta}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold">Nombre de la meta</span>
                  <input className={CAMPO} value={nombreMeta} onChange={(e) => setNombreMeta(e.target.value)} maxLength={40} />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-bold">Meta (USD)</span>
                    <input className={CAMPO} inputMode="numeric" value={objetivo} onChange={(e) => setObjetivo(e.target.value.replace(/\D/g, ""))} />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-bold">Aporte mensual (USD)</span>
                    <input className={CAMPO} inputMode="numeric" value={aporte} onChange={(e) => setAporte(e.target.value.replace(/\D/g, ""))} />
                  </label>
                </div>
                <p className="-mt-1 text-[12px] leading-snug text-oceano">
                  El aporte mensual es lo que acuerdan juntar entre todos.
                  {mesesEstimados > 0 && !errorMeta && (
                    <> Si lo cumplen, llegan a la meta en unos <b className="text-petroleo">{mesesEstimados} {mesesEstimados === 1 ? "mes" : "meses"}</b>.</>
                  )}
                </p>
                {errorMeta && <p role="alert" className="rounded-xl bg-coral/12 px-3 py-2 text-[13px] font-bold text-coral">{errorMeta}</p>}
              </>
            )}

            {/* ---------- Paso 2: familia ---------- */}
            {paso === 2 && (
              <>
                <p className="text-[14px] leading-snug text-oceano">
                  Cada persona ahorra en la moneda de su país. Puedes sumar hasta {MAX_MIEMBROS} personas, contándote a ti.
                </p>

                <div className="flex items-center gap-3 rounded-2xl border border-petroleo/10 bg-white p-3 shadow-2xs">
                  <AvatarMiembro
                    miembro={{ id: "tu", nombre: nombreUsuario || "Tú", parentesco: "Tú", pais: miPais, moneda: MONEDA_DE_PAIS[miPais], color: COLORES[0] }}
                    size={46}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-extrabold">Tú · {nombreUsuario || "Tú"}</div>
                    <div className="text-[12px] text-oceano">Moneda: {MONEDA_DE_PAIS[miPais]}</div>
                  </div>
                  <select
                    aria-label="Tu país"
                    value={miPais}
                    onChange={(e) => setMiPais(e.target.value as CodigoPais)}
                    className="rounded-xl border border-petroleo/12 bg-marfil px-2.5 py-2 text-[13px] font-bold outline-none"
                  >
                    {PAISES.map((p) => (
                      <option key={p} value={p}>{NOMBRE_PAIS[p]}</option>
                    ))}
                  </select>
                </div>

                <AnimatePresence initial={false}>
                  {invitados.map((inv, i) => (
                    <motion.div
                      key={inv.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="flex items-center gap-3 rounded-2xl border border-petroleo/10 bg-white p-3 shadow-2xs">
                        <AvatarMiembro
                          miembro={{ id: inv.id, nombre: inv.nombre, parentesco: inv.parentesco, pais: inv.pais, moneda: MONEDA_DE_PAIS[inv.pais], color: COLORES[(i + 1) % COLORES.length] }}
                          size={46}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[15px] font-extrabold">{inv.nombre}</div>
                          <div className="flex items-center gap-1.5 text-[12px] text-oceano">
                            <Bandera pais={inv.pais} size={14} /> {inv.parentesco} · {NOMBRE_PAIS[inv.pais]} · {MONEDA_DE_PAIS[inv.pais]}
                          </div>
                        </div>
                        <button
                          onClick={() => setInvitados((prev) => prev.filter((x) => x.id !== inv.id))}
                          aria-label={`Quitar a ${inv.nombre}`}
                          className="rounded-full p-2 text-coral transition hover:bg-coral/10"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {invitados.length + 1 < MAX_MIEMBROS && (
                  <div className="flex flex-col gap-2.5 rounded-2xl border-2 border-dashed border-oceano/30 p-3.5">
                    <span className="flex items-center gap-1.5 text-[13px] font-extrabold">
                      <UserPlus size={16} /> Invitar a alguien
                    </span>
                    <input
                      className={CAMPO}
                      placeholder="Nombre"
                      value={nuevoNombre}
                      onChange={(e) => setNuevoNombre(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && agregarInvitado()}
                      maxLength={30}
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <select aria-label="Parentesco" className={CAMPO} value={nuevoParentesco} onChange={(e) => setNuevoParentesco(e.target.value)}>
                        {PARENTESCOS.map((p) => <option key={p}>{p}</option>)}
                      </select>
                      <select aria-label="País" className={CAMPO} value={nuevoPais} onChange={(e) => setNuevoPais(e.target.value as CodigoPais)}>
                        {PAISES.map((p) => <option key={p} value={p}>{NOMBRE_PAIS[p]}</option>)}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={agregarInvitado}
                      disabled={nuevoNombre.trim().length < 2}
                      className="flex items-center justify-center gap-1.5 rounded-full bg-petroleo py-2.5 text-[13px] font-extrabold text-white transition disabled:opacity-40"
                    >
                      <Plus size={16} /> Agregar a la familia
                    </button>
                  </div>
                )}
                {errorFamilia && <p className="rounded-xl bg-menta/70 px-3 py-2 text-[13px] font-semibold text-petroleo">{errorFamilia}</p>}
              </>
            )}

            {/* ---------- Paso 3: confirmar ---------- */}
            {paso === 3 && (
              <>
                <div className="rounded-[24px] bg-gradient-to-br from-petroleo via-oceano to-[#142d36] p-5 text-white shadow-md">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15"><IconoMeta size={26} /></span>
                    <div className="min-w-0">
                      <div className="truncate text-lg font-extrabold">{nombreMeta}</div>
                      <div className="text-[12px] text-white/75">{nombreGrupo}</div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <div className="text-[11px] text-white/70">Meta</div>
                      <div className="text-2xl font-extrabold">{formatearMoneda(Math.round(objetivoNum), "USD")}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-white/70">Entre todos, al mes</div>
                      <div className="text-lg font-extrabold">{formatearMoneda(Math.round(aporteNum), "USD")}</div>
                    </div>
                  </div>
                  <div className="mt-3 text-[12px] text-white/80">Tiempo estimado: ~{mesesEstimados} {mesesEstimados === 1 ? "mes" : "meses"}</div>
                </div>

                <div>
                  <h2 className="mb-1 text-[15px] font-extrabold">Aporte sugerido por persona</h2>
                  <p className="mb-2 text-[12px] leading-snug text-oceano">
                    Dividido en partes iguales ({formatearMoneda(Math.round(porPersonaUsd), "USD")} c/u), y convertido a la moneda de cada quien con la tasa simulada de hoy.
                  </p>
                  <ul className="flex flex-col gap-2">
                    {[{ nombre: "Tú", pais: miPais }, ...invitados].map((m, i) => {
                      const moneda = MONEDA_DE_PAIS[m.pais];
                      return (
                        <li key={i} className="flex items-center gap-3 rounded-2xl border border-petroleo/10 bg-white px-3.5 py-2.5">
                          <Bandera pais={m.pais} size={24} />
                          <span className="min-w-0 flex-1 truncate text-[14px] font-bold">{m.nombre}</span>
                          <span className="text-[14px] font-extrabold tabular-nums">
                            {moneda === "USD" ? formatearMoneda(Math.round(porPersonaUsd), "USD") : `${formatearMoneda(Math.round(porPersonaUsd * TASAS_SIMULADAS[moneda]), moneda)} ${moneda}`}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-2 text-[11px] text-oceano/80">1 USD ≈ {formatearNumero(TASAS_SIMULADAS[MONEDA_DE_PAIS[miPais]], 2)} {MONEDA_DE_PAIS[miPais]} (simulado)</p>
                </div>

                <p className="flex items-start gap-2 rounded-2xl bg-menta/60 px-3.5 py-3 text-[12px] leading-snug">
                  <ShieldCheck size={16} className="mt-0.5 shrink-0" />
                  Para usar la plata de la meta, los {totalMiembros} miembros deben aprobar la solicitud.
                </p>
                {reemplaza && (
                  <p className="rounded-xl bg-coral/12 px-3 py-2 text-[12px] font-bold text-coral">
                    Ya tienes un bolsillo creado: este lo va a reemplazar.
                  </p>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="sticky bottom-0 bg-gradient-to-t from-marfil via-marfil to-marfil/0 px-5 pt-4 pb-5">
        <button
          onClick={siguiente}
          disabled={bloqueado}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-coral to-salmon py-4 text-base font-extrabold text-white shadow-[0_14px_28px_-10px_rgb(228_91_56/0.7)] transition active:scale-[0.98] disabled:opacity-45 disabled:shadow-none"
        >
          {paso === 0 ? "Empezar" : paso === 3 ? "Crear bolsillo" : "Continuar"} <ArrowRight size={20} />
        </button>
      </div>
    </main>
  );
}
