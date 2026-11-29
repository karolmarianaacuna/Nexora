import type {
  CorridorInfo,
  FinancialMirror,
  RouteComparison,
  SimulatedContact,
  SimulatedTransferReceipt,
  TrafficLightCheck,
  TrafficLightStatus,
  TransferCountryCode,
  TransferCurrency,
  TransferDraft,
  TransferRouteId,
} from './models.ts'

/**
 * Tasas indicativas simuladas respecto a 1 USD.
 * No representan cotizaciones de mercado en tiempo real ni operaciones reales.
 */
export const CORRIDORS: readonly CorridorInfo[] = [
  {
    countryCode: 'CO',
    countryName: 'Colombia',
    currency: 'COP',
    currencyName: 'Peso colombiano',
    locale: 'es-CO',
    symbol: '$',
    usdRate: 4180,
    decimals: 0,
  },
  {
    countryCode: 'AR',
    countryName: 'Argentina',
    currency: 'ARS',
    currencyName: 'Peso argentino',
    locale: 'es-AR',
    symbol: '$',
    usdRate: 1185,
    decimals: 0,
  },
  {
    countryCode: 'BR',
    countryName: 'Brasil',
    currency: 'BRL',
    currencyName: 'Real brasileño',
    locale: 'pt-BR',
    symbol: 'R$',
    usdRate: 5.75,
    decimals: 2,
  },
  {
    countryCode: 'CL',
    countryName: 'Chile',
    currency: 'CLP',
    currencyName: 'Peso chileno',
    locale: 'es-CL',
    symbol: '$',
    usdRate: 965,
    decimals: 0,
  },
  {
    countryCode: 'MX',
    countryName: 'México',
    currency: 'MXN',
    currencyName: 'Peso mexicano',
    locale: 'es-MX',
    symbol: '$',
    usdRate: 19.8,
    decimals: 2,
  },
  {
    countryCode: 'PE',
    countryName: 'Perú',
    currency: 'PEN',
    currencyName: 'Sol peruano',
    locale: 'es-PE',
    symbol: 'S/',
    usdRate: 3.74,
    decimals: 2,
  },
  {
    countryCode: 'US',
    countryName: 'Estados Unidos',
    currency: 'USD',
    currencyName: 'Dólar estadounidense',
    locale: 'en-US',
    symbol: 'US$',
    usdRate: 1,
    decimals: 2,
  },
  {
    countryCode: 'US',
    countryName: 'Global (USDC)',
    currency: 'USDC',
    currencyName: 'Dólar digital USDC',
    locale: 'en-US',
    symbol: 'USDC ',
    usdRate: 1,
    decimals: 2,
  },
] as const

export const SIMULATED_CONTACTS: readonly SimulatedContact[] = [
  {
    id: 'contact-mama-cl',
    name: 'Mamá (Chile)',
    relation: 'Familia',
    nexoraTag: '@mama-cl',
    countryCode: 'CL',
    currency: 'CLP',
    verified: true,
  },
  {
    id: 'contact-carlos-mx',
    name: 'Carlos Méndez',
    relation: 'Hermano',
    nexoraTag: '@carlosmendez-MX',
    countryCode: 'MX',
    currency: 'MXN',
    verified: true,
  },
  {
    id: 'contact-lucia-br',
    name: 'Lucía Silva',
    relation: 'Amiga',
    nexoraTag: '@luciasilva-BR',
    countryCode: 'BR',
    currency: 'BRL',
    verified: true,
  },
  {
    id: 'contact-mateo-ar',
    name: 'Mateo Gómez',
    relation: 'Trabajo',
    nexoraTag: '@mateogomez-AR',
    countryCode: 'AR',
    currency: 'ARS',
    verified: true,
  },
  {
    id: 'contact-elena-pe',
    name: 'Elena Paredes',
    relation: 'Familia',
    nexoraTag: '@elenaparedes-PE',
    countryCode: 'PE',
    currency: 'PEN',
    verified: true,
  },
] as const

export const HIGH_AMOUNT_THRESHOLD_USD = 400
export const DAILY_SOFT_LIMIT_USD = 2500
export const DAILY_HARD_LIMIT_USD = 10000

export function getCorridorByCurrency(currency: TransferCurrency): CorridorInfo {
  return CORRIDORS.find((item) => item.currency === currency) ?? CORRIDORS[0]
}

export function getCorridorByCountry(countryCode: TransferCountryCode): CorridorInfo {
  return CORRIDORS.find((item) => item.countryCode === countryCode) ?? CORRIDORS[0]
}

export function getMidMarketRate(sourceCurrency: TransferCurrency, targetCurrency: TransferCurrency): number {
  if (sourceCurrency === targetCurrency) return 1
  const source = getCorridorByCurrency(sourceCurrency)
  const target = getCorridorByCurrency(targetCurrency)
  return target.usdRate / source.usdRate
}

export function convertToUsd(amount: number, currency: TransferCurrency): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0
  const corridor = getCorridorByCurrency(currency)
  return amount / corridor.usdRate
}

const WALLET_USD_RATES: Readonly<Record<string, number>> = {
  COP: 4180,
  ARS: 1185,
  BRL: 5.75,
  CLP: 965,
  MXN: 19.8,
  PEN: 3.74,
  USD: 1,
  USDC: 1,
  EUR: 0.92,
}

export function convertToWalletMinorUnits(
  amount: number,
  sourceCurrency: TransferCurrency,
  walletCurrency: string,
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0
  if (sourceCurrency === walletCurrency) {
    return Math.round(amount * 100)
  }
  const sourceRate = WALLET_USD_RATES[sourceCurrency] ?? 1
  const walletRate = WALLET_USD_RATES[walletCurrency] ?? 1
  const converted = (amount / sourceRate) * walletRate
  return Math.round(converted * 100)
}

export function formatMoney(amount: number, currency: TransferCurrency): string {
  const corridor = getCorridorByCurrency(currency)
  const safeAmount = Number.isFinite(amount) ? amount : 0
  const formatted = new Intl.NumberFormat(corridor.locale, {
    minimumFractionDigits: corridor.decimals,
    maximumFractionDigits: corridor.decimals,
  }).format(safeAmount)
  if (currency === 'USDC') return `${formatted} USDC`
  return `${corridor.symbol}${formatted} ${currency}`
}

export function formatExchangeRate(
  rate: number,
  sourceCurrency: TransferCurrency,
  targetCurrency: TransferCurrency,
): string {
  if (rate >= 100) {
    return `1 ${sourceCurrency} = ${rate.toFixed(1)} ${targetCurrency}`
  }
  if (rate >= 1) {
    return `1 ${sourceCurrency} = ${rate.toFixed(2)} ${targetCurrency}`
  }
  return `1 ${sourceCurrency} = ${rate.toFixed(4)} ${targetCurrency}`
}

function roundForCurrency(value: number, currency: TransferCurrency): number {
  const { decimals } = getCorridorByCurrency(currency)
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export function compareTransferRoutes(
  amount: number,
  sourceCurrency: TransferCurrency,
  targetCurrency: TransferCurrency,
): readonly RouteComparison[] {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0
  const sourceCorridor = getCorridorByCurrency(sourceCurrency)
  const midRate = getMidMarketRate(sourceCurrency, targetCurrency)
  const usdEquivalent = convertToUsd(safeAmount, sourceCurrency)

  const sameCurrency = sourceCurrency === targetCurrency

  // 1. Ruta Nexora Directo USDC (bajo costo, riel instantáneo simulado)
  const nexoraFeeUsd = safeAmount > 0 ? Math.max(0.45, usdEquivalent * 0.0055) : 0
  const nexoraSpread = sameCurrency ? 0 : 0.002
  const nexoraRate = midRate * (1 - nexoraSpread)
  const nexoraFeeSource = roundForCurrency(nexoraFeeUsd * sourceCorridor.usdRate, sourceCurrency)
  const nexoraRecipient = roundForCurrency(safeAmount * nexoraRate, targetCurrency)
  const nexoraTotalDebit = roundForCurrency(safeAmount + nexoraFeeSource, sourceCurrency)

  // 2. Remesadora convencional (comisión media + margen cambiario)
  const remitterFeeUsd = safeAmount > 0 ? Math.max(3.9, usdEquivalent * 0.024) : 0
  const remitterSpread = sameCurrency ? 0.01 : 0.036
  const remitterRate = midRate * (1 - remitterSpread)
  const remitterFeeSource = roundForCurrency(remitterFeeUsd * sourceCorridor.usdRate, sourceCurrency)
  const remitterRecipient = roundForCurrency(safeAmount * remitterRate, targetCurrency)
  const remitterTotalDebit = roundForCurrency(safeAmount + remitterFeeSource, sourceCurrency)

  // 3. Transferencia bancaria tradicional (SWIFT fijo + margen alto)
  const bankFeeUsd = safeAmount > 0 ? 18 + usdEquivalent * 0.012 : 0
  const bankSpread = sameCurrency ? 0.012 : 0.045
  const bankRate = midRate * (1 - bankSpread)
  const bankFeeSource = roundForCurrency(bankFeeUsd * sourceCorridor.usdRate, sourceCurrency)
  const bankRecipient = roundForCurrency(safeAmount * bankRate, targetCurrency)
  const bankTotalDebit = roundForCurrency(safeAmount + bankFeeSource, sourceCurrency)

  // Ahorro real total (comisión + diferencia de tasa convertida a moneda origen)
  const nexoraEffectiveCostSource =
    nexoraFeeSource + (safeAmount * midRate - nexoraRecipient) / Math.max(midRate, 0.000001)
  const remitterEffectiveCostSource =
    remitterFeeSource + (safeAmount * midRate - remitterRecipient) / Math.max(midRate, 0.000001)
  const bankEffectiveCostSource =
    bankFeeSource + (safeAmount * midRate - bankRecipient) / Math.max(midRate, 0.000001)

  const calcSavings = (otherCost: number, currentCost: number) =>
    roundForCurrency(Math.max(0, otherCost - currentCost), sourceCurrency)

  return [
    {
      id: 'nexora_usdc',
      name: 'Ruta Nexora Directo USDC',
      subtitle: 'Riel digital directo con liquidación local',
      recommended: true,
      estimatedTime: '15 segundos',
      feeInSource: nexoraFeeSource,
      feeInUsd: Number(nexoraFeeUsd.toFixed(2)),
      appliedRate: nexoraRate,
      recipientAmount: nexoraRecipient,
      totalDebitInSource: nexoraTotalDebit,
      savingsVsBankInSource: calcSavings(bankEffectiveCostSource, nexoraEffectiveCostSource),
      savingsVsRemitterInSource: calcSavings(remitterEffectiveCostSource, nexoraEffectiveCostSource),
      highlights: ['Tasa transparente casi de mercado', 'Sin intermediarios SWIFT', 'Confirmación en tiempo real'],
    },
    {
      id: 'remitter',
      name: 'Remesadora convencional',
      subtitle: 'Retiro en ventanilla o depósito local',
      recommended: false,
      estimatedTime: '45 min a 2 horas',
      feeInSource: remitterFeeSource,
      feeInUsd: Number(remitterFeeUsd.toFixed(2)),
      appliedRate: remitterRate,
      recipientAmount: remitterRecipient,
      totalDebitInSource: remitterTotalDebit,
      savingsVsBankInSource: calcSavings(bankEffectiveCostSource, remitterEffectiveCostSource),
      savingsVsRemitterInSource: 0,
      highlights: ['Margen cambiario aproximado del 3.6%', 'Horarios sujetos a corresponsal'],
    },
    {
      id: 'bank_swift',
      name: 'Transferencia bancaria tradicional',
      subtitle: 'Red SWIFT con bancos corresponsales',
      recommended: false,
      estimatedTime: '2 a 4 días hábiles',
      feeInSource: bankFeeSource,
      feeInUsd: Number(bankFeeUsd.toFixed(2)),
      appliedRate: bankRate,
      recipientAmount: bankRecipient,
      totalDebitInSource: bankTotalDebit,
      savingsVsBankInSource: 0,
      savingsVsRemitterInSource: 0,
      highlights: ['Tarifa fija internacional alta', 'Puede tener cobros adicionales al recibir'],
    },
  ]
}

export function buildFinancialMirror(
  draft: TransferDraft,
  selectedRouteId: TransferRouteId = 'nexora_usdc',
): FinancialMirror {
  const routes = compareTransferRoutes(draft.amount, draft.sourceCurrency, draft.targetCurrency)
  const route = routes.find((item) => item.id === selectedRouteId) ?? routes[0]
  const usdEquivalent = convertToUsd(draft.amount, draft.sourceCurrency)

  const checks: TrafficLightCheck[] = []

  // 1. Monto y límites
  if (!Number.isFinite(draft.amount) || draft.amount <= 0) {
    checks.push({
      id: 'amount',
      label: 'Monto a enviar',
      detail: 'Ingresa un monto mayor a cero para calcular la operación.',
      status: 'error',
    })
  } else if (usdEquivalent > DAILY_HARD_LIMIT_USD) {
    checks.push({
      id: 'amount',
      label: 'Límite diario excedido',
      detail: `Supera el tope simulado de US$${DAILY_HARD_LIMIT_USD.toLocaleString('en-US')} diarios.`,
      status: 'error',
    })
  } else if (usdEquivalent > DAILY_SOFT_LIMIT_USD) {
    checks.push({
      id: 'amount',
      label: 'Monto superior al habitual',
      detail: 'Dentro del límite diario, requiere verificación adicional por seguridad.',
      status: 'warn',
    })
  } else {
    checks.push({
      id: 'amount',
      label: 'Monto y límites en regla',
      detail: `Equivalente estimado a US$${usdEquivalent.toFixed(2)} (dentro del cupo diario).`,
      status: 'ok',
    })
  }

  // 2. Datos del destinatario
  const cleanName = draft.recipientName.trim()
  const cleanTag = draft.recipientTag.trim()
  const tagValid = cleanTag.startsWith('@') && cleanTag.length >= 4 && !/\s/.test(cleanTag)

  if (!cleanName || !tagValid) {
    checks.push({
      id: 'recipient',
      label: 'Datos del destinatario',
      detail: 'Completa el nombre y un Nexora Tag válido (ejemplo: @nombre-CL).',
      status: 'error',
    })
  } else if (draft.isNewRecipient) {
    checks.push({
      id: 'recipient',
      label: 'Destinatario nuevo detectado',
      detail: 'Es tu primer envío a este contacto. Activamos pausa humana preventiva.',
      status: 'warn',
    })
  } else {
    checks.push({
      id: 'recipient',
      label: 'Destinatario verificado',
      detail: `${cleanName} (${cleanTag}) tiene formato y cuenta compatibles.`,
      status: 'ok',
    })
  }

  // 3. Requisitos del corredor
  const targetCorridor = getCorridorByCurrency(draft.targetCurrency)
  checks.push({
    id: 'corridor',
    label: `Corredor ${draft.sourceCurrency} → ${draft.targetCurrency}`,
    detail: `Liquidación habilitada para ${targetCorridor.countryName} sin rechazos de formato.`,
    status: 'ok',
  })

  const humanPauseReasons: string[] = []
  if (draft.isNewRecipient) {
    humanPauseReasons.push('Estás enviando dinero por primera vez a un destinatario nuevo.')
  }
  if (usdEquivalent >= HIGH_AMOUNT_THRESHOLD_USD) {
    humanPauseReasons.push(
      `El monto equivale a ~US$${usdEquivalent.toFixed(0)}, superior al umbral de cuidado habitual.`,
    )
  }

  const hasError = checks.some((item) => item.status === 'error')
  const hasWarn = checks.some((item) => item.status === 'warn') || humanPauseReasons.length > 0

  let status: TrafficLightStatus = 'green'
  let title = 'Transferencia sin rechazos'
  let summary = 'Todos los datos, límites y requisitos del corredor están listos.'

  if (hasError) {
    status = 'red'
    title = 'Revisa los datos antes de seguir'
    summary = 'Corrige los campos marcados para evitar rechazos o bloqueos.'
  } else if (hasWarn) {
    status = 'amber'
    title = 'Lista con pausa de seguridad'
    summary = 'Los datos son válidos, pero recomendamos revisar el Escudo Anti-Estafas.'
  }

  return {
    sourceCurrency: draft.sourceCurrency,
    targetCurrency: draft.targetCurrency,
    sendAmount: draft.amount,
    feeAmount: route.feeInSource,
    totalDebit: route.totalDebitInSource,
    appliedRate: route.appliedRate,
    recipientAmount: route.recipientAmount,
    usdEquivalent,
    requiresHumanPause: !hasError && humanPauseReasons.length > 0,
    humanPauseReasons,
    trafficLight: {
      status,
      title,
      summary,
      checks,
    },
  }
}

export function createSimulatedReceipt(
  draft: TransferDraft,
  route: RouteComparison,
  mirror: FinancialMirror,
  senderTag: string,
): SimulatedTransferReceipt {
  const randomDigits = Math.floor(1000 + Math.random() * 9000)
  const suffix = Math.floor(1000 + Math.random() * 9000)
  const corridor = getCorridorByCurrency(draft.targetCurrency)

  return {
    referenceCode: `NXR-${randomDigits}-${suffix}`,
    createdAt: new Date().toLocaleString('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
    senderTag,
    recipientName: draft.recipientName.trim(),
    recipientTag: draft.recipientTag.trim(),
    targetCountryName: corridor.countryName,
    routeName: route.name,
    estimatedTime: route.estimatedTime,
    sourceCurrency: draft.sourceCurrency,
    targetCurrency: draft.targetCurrency,
    sendAmount: mirror.sendAmount,
    feeAmount: mirror.feeAmount,
    totalDebit: mirror.totalDebit,
    appliedRate: mirror.appliedRate,
    recipientAmount: mirror.recipientAmount,
    savingsVsBankInSource: route.savingsVsBankInSource,
    note: draft.note?.trim() || 'Apoyo familiar internacional',
  }
}

export function createDefaultTransferDraft(primaryCurrency: TransferCurrency = 'COP'): TransferDraft {
  const defaultContact = SIMULATED_CONTACTS[0]
  const defaultAmount =
    primaryCurrency === 'COP'
      ? 250000
      : primaryCurrency === 'ARS'
        ? 120000
        : primaryCurrency === 'CLP'
          ? 95000
          : primaryCurrency === 'MXN'
            ? 2000
            : primaryCurrency === 'BRL'
              ? 600
              : primaryCurrency === 'PEN'
                ? 400
                : 120

  return {
    sourceCurrency: primaryCurrency,
    targetCurrency: defaultContact.currency,
    targetCountryCode: defaultContact.countryCode,
    amount: defaultAmount,
    recipientId: defaultContact.id,
    recipientName: defaultContact.name,
    recipientTag: defaultContact.nexoraTag,
    isNewRecipient: false,
    routeId: 'nexora_usdc',
    note: 'Envío familiar mensual',
  }
}
