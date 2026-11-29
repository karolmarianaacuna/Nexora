import { useCallback, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { nexoraServices } from "../../../lib/nexora-services";
import { TASAS_SIMULADAS } from "../lib/monedas";

/** Unidades de cada moneda por 1 USD (las del bolsillo + las que la cuenta Nexora también admite) */
const TASAS: Record<string, number> = { ...TASAS_SIMULADAS, BRL: 5.75, PEN: 3.74 };

/** Saldo de la cuenta Nexora de la persona, para validar y descontar sus aportes al bolsillo */
export function useCuentaNexora() {
  const { account } = useAuth();
  const [, refrescar] = useState(0);

  const wallet = account ? nexoraServices.wallet.getPrimaryWallet(account.id) : null;
  const tasa = wallet ? (TASAS[wallet.currency] ?? 1) : 1;
  const saldoMoneda = wallet ? wallet.balanceMinorUnits / 100 : 0;
  const saldoUsd = saldoMoneda / tasa;

  /** Descuenta de la cuenta el equivalente en USD; devuelve cuánto se descontó (para poder devolverlo) */
  const debitar = useCallback(
    (montoUsd: number): number => {
      if (!account || !wallet) return 0;
      const centavos = Math.min(Math.max(Math.round(montoUsd * tasa * 100), 1), wallet.balanceMinorUnits);
      nexoraServices.wallet.debitForTransfer(account.id, centavos, {
        referenceCode: `BOL-${Date.now().toString(36).toUpperCase()}`,
        recipientName: "Bolsillo familiar multipaís",
        recipientTag: "@bolsillo",
        targetCountryName: "Bolsillo compartido",
        sourceCurrency: wallet.currency,
        targetCurrency: "USD",
        sendAmount: centavos / 100,
        feeAmount: 0,
        totalDebit: centavos / 100,
        walletDebitMinorUnits: centavos,
        walletCurrency: wallet.currency,
        recipientAmount: montoUsd,
        routeName: "Aporte al bolsillo",
        createdAt: new Date().toISOString(),
      });
      refrescar((n) => n + 1);
      return centavos;
    },
    [account, wallet, tasa],
  );

  /** Devuelve a la cuenta lo descontado (si el aporte no se pudo registrar) */
  const devolver = useCallback(
    (centavos: number) => {
      if (!account || centavos <= 0) return;
      nexoraServices.wallet.topUpTestBalance(account.id, centavos);
      refrescar((n) => n + 1);
    },
    [account],
  );

  return {
    /** ¿Hay una cuenta con billetera detrás? Si no, no se valida nada */
    hayCuenta: wallet !== null,
    monedaCuenta: wallet?.currency ?? "USD",
    saldoMoneda,
    saldoUsd,
    debitar,
    devolver,
  };
}
