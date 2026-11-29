import { useMemo, useState } from "react";
import { useBolsillo } from "../BolsilloProvider";
import { hitoCruzado } from "../lib/calculos";
import { aUsd, desdeUsd, TASAS_SIMULADAS } from "../lib/monedas";
import { useCuentaNexora } from "./useCuentaNexora";
import type { Miembro, ResumenMeta } from "../types";

export type PasoAporte = "monto" | "confirmar" | "listo";

/** Redondea a un valor "bonito" para los botones rápidos (50.000, 200, 1.000.000…) */
function redondear(n: number) {
  const magnitud = 10 ** Math.floor(Math.log10(n));
  return Math.round(n / magnitud) * magnitud;
}

/** Estado y reglas del flujo "Aportar" (monto → confirmar → listo). La hoja solo dibuja. */
export function useFormularioAporte(resumen: ResumenMeta, miembros: Miembro[], onCerrar: () => void) {
  const { aportar, modoDemo } = useBolsillo();
  const cuenta = useCuentaNexora();
  const usuario = miembros.find((m) => m.esUsuarioActual) ?? miembros[0];

  const [miembroId, setMiembroId] = useState(usuario.id);
  const [texto, setTexto] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [hito, setHito] = useState<number | null>(null);
  const [paso, setPaso] = useState<PasoAporte>("monto");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const quien = miembros.find((m) => m.id === miembroId) ?? usuario;
  const monto = Number(texto.replace(/\D/g, "")) || 0;
  const montoUsd = aUsd(monto, quien.moneda);
  const nuevoPorcentaje = Math.min(((resumen.ahorradoUsd + montoUsd) / resumen.meta.objetivoUsd) * 100, 100);

  // Solo se valida/descuenta el saldo de la cuenta de quien está usando la app;
  // los aportes "simulados" de otros miembros (modo demo) no tocan su billetera.
  const usaMiCuenta = !!quien.esUsuarioActual && cuenta.hayCuenta;
  const saldoEnSuMoneda = desdeUsd(cuenta.saldoUsd, quien.moneda);
  const sinSaldo = usaMiCuenta && cuenta.saldoUsd < 0.01;
  const saldoInsuficiente = usaMiCuenta && monto > 0 && montoUsd > cuenta.saldoUsd + 1e-9;
  const rapidos = useMemo(
    () => [25, 50, 125].map((usd) => redondear(usd * TASAS_SIMULADAS[quien.moneda])),
    [quien.moneda],
  );

  function elegirMiembro(id: string) {
    setMiembroId(id);
    setTexto("");
  }

  function cerrar() {
    onCerrar();
    // reinicia después de la animación de salida
    setTimeout(() => {
      setPaso("monto");
      setTexto("");
      setMensaje("");
      setHito(null);
      setError(null);
      setMiembroId(usuario.id);
    }, 250);
  }

  async function confirmar() {
    if (saldoInsuficiente || sinSaldo) {
      setError("No tienes saldo suficiente en tu cuenta Nexora para este aporte.");
      return;
    }
    setEnviando(true);
    setError(null);
    let descontado = 0;
    try {
      if (usaMiCuenta) descontado = cuenta.debitar(montoUsd);
      const aporte = await aportar({
        metaId: resumen.meta.id,
        miembroId: quien.id,
        montoLocal: monto,
        moneda: quien.moneda,
        mensaje,
      });
      // ¿el aporte cruzó el 25, 50, 75 o 100%? (resumen aún trae el % anterior al aporte)
      const despues = ((resumen.ahorradoUsd + aporte.montoUsd) / resumen.meta.objetivoUsd) * 100;
      setHito(hitoCruzado(resumen.porcentaje, despues));
      setPaso("listo");
    } catch (err) {
      cuenta.devolver(descontado); // si el aporte falló, la plata vuelve a la cuenta
      setError(err instanceof Error && descontado === 0 && usaMiCuenta ? err.message : "No pudimos registrar el aporte. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return {
    // datos
    modoDemo,
    usaMiCuenta,
    sinSaldo,
    saldoInsuficiente,
    saldoEnSuMoneda,
    saldoUsd: cuenta.saldoUsd,
    quien,
    monto,
    montoUsd,
    nuevoPorcentaje,
    rapidos,
    paso,
    hito,
    enviando,
    error,
    // campos
    texto,
    setTexto,
    mensaje,
    setMensaje,
    // acciones
    elegirMiembro,
    irA: setPaso,
    cerrar,
    confirmar,
  };
}
