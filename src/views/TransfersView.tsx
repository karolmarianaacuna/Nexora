import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import type { Wallet } from '../features/auth/models'
import type {
  SimulatedTransferReceipt,
  TransferCountryCode,
  TransferCurrency,
  TransferDraft,
  TransferRouteId,
} from '../features/transfers/models'
import {
  CORRIDORS,
  SIMULATED_CONTACTS,
  buildFinancialMirror,
  compareTransferRoutes,
  convertToWalletMinorUnits,
  createDefaultTransferDraft,
  createSimulatedReceipt,
  formatExchangeRate,
  formatMoney,
  getCorridorByCurrency,
} from '../features/transfers/service'
import { nexoraServices } from '../lib/nexora-services'
import { getErrorMessage } from '../utils/errors'
import { ContextualGuide, GuideHelpButton } from '../components/preferences/ContextualGuide'

export interface TransfersViewProps {
  readonly initialDraft?: TransferDraft | null
  readonly onBack?: () => void
  readonly onOpenProtection?: (prefillText?: string) => void
}

const SOURCE_CURRENCIES: readonly TransferCurrency[] = [
  'COP',
  'USD',
  'USDC',
  'ARS',
  'BRL',
  'CLP',
  'MXN',
  'PEN',
]

function resolveAccountCurrency(currency?: string): TransferCurrency {
  if (
    currency === 'COP' ||
    currency === 'ARS' ||
    currency === 'BRL' ||
    currency === 'CLP' ||
    currency === 'MXN' ||
    currency === 'PEN' ||
    currency === 'USD' ||
    currency === 'USDC'
  ) {
    return currency
  }
  return 'COP'
}

function getContactInitials(name: string): string {
  const cleaned = name.replace(/\(.*?\)/g, '').trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

function getQuickAmounts(currency: TransferCurrency): readonly number[] {
  switch (currency) {
    case 'COP':
      return [120000, 250000, 1800000]
    case 'ARS':
      return [50000, 150000, 520000]
    case 'CLP':
      return [40000, 95000, 420000]
    case 'MXN':
      return [1000, 2500, 9000]
    case 'BRL':
      return [250, 600, 2500]
    case 'PEN':
      return [150, 400, 1600]
    case 'USD':
    case 'USDC':
      return [50, 150, 500]
  }
}

function formatCompactQuickAmount(amount: number, currency: TransferCurrency): string {
  const prefix =
    currency === 'USD'
      ? 'US$'
      : currency === 'BRL'
        ? 'R$'
        : currency === 'PEN'
          ? 'S/'
          : currency === 'USDC'
            ? ''
            : '$'
  const suffix = currency === 'USDC' ? ' USDC' : ''

  if (amount >= 1000000) {
    const millions = amount / 1000000
    const compact = Number.isInteger(millions) ? String(millions) : millions.toFixed(1)
    return `${prefix}${compact}M${suffix}`
  }
  if (amount >= 1000) {
    const thousands = amount / 1000
    const compact = Number.isInteger(thousands) ? String(thousands) : thousands.toFixed(1)
    return `${prefix}${compact}k${suffix}`
  }
  return `${prefix}${amount}${suffix}`
}

function formatAmountForDisplay(amount: number, currency: TransferCurrency): string {
  if (!Number.isFinite(amount) || amount <= 0) return ''
  const corridor = getCorridorByCurrency(currency)
  if (corridor.decimals === 0) {
    return Math.round(amount)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  }
  const [intPart, decPart] = amount.toFixed(2).replace(/\.00$/, '').split('.')
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return decPart ? `${formattedInt},${decPart}` : formattedInt
}

function parseFormattedAmountInput(
  rawValue: string,
  currency: TransferCurrency,
): { readonly numeric: number; readonly display: string } {
  const corridor = getCorridorByCurrency(currency)
  if (corridor.decimals === 0) {
    const digitsOnly = rawValue.replace(/\D/g, '')
    if (!digitsOnly) return { numeric: 0, display: '' }
    const numeric = Number(digitsOnly)
    const display = digitsOnly.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    return { numeric: Number.isFinite(numeric) ? numeric : 0, display }
  }

  // Para monedas con decimales (USD, USDC, MXN, BRL, PEN): acepta "," como decimal y "." como miles
  const cleaned = rawValue.replace(/[^\d.,]/g, '')
  if (!cleaned) return { numeric: 0, display: '' }

  const hasComma = cleaned.includes(',')
  let intRaw = cleaned
  let decRaw = ''
  if (hasComma) {
    const parts = cleaned.split(',')
    intRaw = parts[0].replace(/\./g, '')
    decRaw = parts.slice(1).join('').replace(/\D/g, '').slice(0, 2)
  } else {
    // Si tiene un único punto y <=2 dígitos al final (ej. "120.50"), tratar como decimal
    const singleDotDecimal = cleaned.match(/^(\d+)\.(\d{0,2})$/)
    if (singleDotDecimal) {
      intRaw = singleDotDecimal[1]
      decRaw = singleDotDecimal[2]
    } else {
      intRaw = cleaned.replace(/\./g, '')
    }
  }

  const cleanInt = intRaw.replace(/^0+(?=\d)/, '') || (decRaw ? '0' : '')
  const formattedInt = cleanInt.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const hasTrailingSep = (hasComma && cleaned.endsWith(',')) || (!hasComma && /^\d+\.$/.test(cleaned))
  const display =
    decRaw || hasTrailingSep ? `${formattedInt},${decRaw}` : formattedInt
  const numeric = Number(`${cleanInt || '0'}${decRaw ? `.${decRaw}` : ''}`)
  return { numeric: Number.isFinite(numeric) ? numeric : 0, display }
}

function pickCalmSpanishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find((v) => /^es-CO$/i.test(v.lang)) ??
    voices.find((v) => /^es-419$/i.test(v.lang)) ??
    voices.find((v) => /^es-ES$/i.test(v.lang)) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('es')) ??
    null
  )
}

const HUMAN_PAUSE_SECONDS = 5

export function TransfersView({
  initialDraft,
  onBack,
  onOpenProtection,
}: TransfersViewProps) {
  const { account } = useAuth()
  const initialWallet = account ? nexoraServices.wallet.getPrimaryWallet(account.id) : null
  const accountPrimaryCurrency = resolveAccountCurrency(
    initialWallet?.currency ?? account?.preferences.primaryCurrency,
  )
  const accessibility = account?.preferences.accessibility
  const textSizeClass =
    accessibility?.textSize === 'largest'
      ? 'text-[17px]'
      : accessibility?.textSize === 'large'
        ? 'text-[15.5px]'
        : 'text-[14px]'

  const [wallet, setWallet] = useState<Wallet | null>(initialWallet)
  const [walletNotice, setWalletNotice] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const [draft, setDraft] = useState<TransferDraft>(() =>
    initialDraft
      ? {
          ...initialDraft,
          sourceCurrency: initialDraft.sourceCurrency ?? accountPrimaryCurrency,
        }
      : createDefaultTransferDraft(accountPrimaryCurrency),
  )
  const [amountInput, setAmountInput] = useState<string>(() => {
    const initial = initialDraft ?? createDefaultTransferDraft(accountPrimaryCurrency)
    return formatAmountForDisplay(initial.amount, initial.sourceCurrency ?? accountPrimaryCurrency)
  })
  const [selectedRouteId, setSelectedRouteId] = useState<TransferRouteId>(
    initialDraft?.routeId ?? 'nexora_usdc',
  )
  const [pauseChecks, setPauseChecks] = useState({
    knownRecipient: false,
    noUrgencyPressure: false,
    noUnrealisticPromise: false,
  })
  const [pauseSecondsLeft, setPauseSecondsLeft] = useState<number>(0)
  const [pauseVoiceMuted, setPauseVoiceMuted] = useState<boolean>(false)
  const [receipt, setReceipt] = useState<SimulatedTransferReceipt | null>(null)
  const lastSpokenPauseKeyRef = useRef<string | null>(null)

  useEffect(() => {
    if (account) {
      setWallet(nexoraServices.wallet.getPrimaryWallet(account.id))
    }
  }, [account])

  useEffect(() => {
    if (!initialDraft) return
    const nextCurrency = initialDraft.sourceCurrency ?? accountPrimaryCurrency
    setDraft({
      ...initialDraft,
      sourceCurrency: nextCurrency,
    })
    setAmountInput(formatAmountForDisplay(initialDraft.amount, nextCurrency))
    setSelectedRouteId(initialDraft.routeId ?? 'nexora_usdc')
    setPauseChecks({
      knownRecipient: false,
      noUrgencyPressure: false,
      noUnrealisticPromise: false,
    })
    setSubmitError(null)
    setReceipt(null)
  }, [initialDraft, accountPrimaryCurrency])

  const routes = useMemo(
    () => compareTransferRoutes(draft.amount, draft.sourceCurrency, draft.targetCurrency),
    [draft.amount, draft.sourceCurrency, draft.targetCurrency],
  )

  const selectedRoute = useMemo(
    () => routes.find((item) => item.id === selectedRouteId) ?? routes[0],
    [routes, selectedRouteId],
  )

  const mirror = useMemo(
    () => buildFinancialMirror(draft, selectedRouteId),
    [draft, selectedRouteId],
  )

  const walletDebitMinorUnits = useMemo(() => {
    if (!wallet || mirror.totalDebit <= 0) return 0
    return convertToWalletMinorUnits(mirror.totalDebit, draft.sourceCurrency, wallet.currency)
  }, [wallet, mirror.totalDebit, draft.sourceCurrency])

  const insufficientBalance = Boolean(
    wallet && walletDebitMinorUnits > 0 && walletDebitMinorUnits > wallet.balanceMinorUnits,
  )

  const formattedWalletBalance = useMemo(() => {
    if (!wallet) return null
    const locale = account?.preferences.locale ?? 'es-CO'
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: wallet.currency,
      maximumFractionDigits:
        wallet.currency === 'COP' || wallet.currency === 'ARS' || wallet.currency === 'CLP' ? 0 : 2,
    }).format(wallet.balanceMinorUnits / 100)
  }, [wallet, account?.preferences.locale])

  const allPauseChecksCompleted =
    pauseChecks.knownRecipient &&
    pauseChecks.noUrgencyPressure &&
    pauseChecks.noUnrealisticPromise

  // Cuenta regresiva interactiva de 5 segundos + alerta de voz calmada al activarse Pausa Humana
  const pauseTriggerKey = mirror.requiresHumanPause
    ? `${draft.isNewRecipient ? 'new' : 'saved'}-${mirror.usdEquivalent >= 400 ? 'high' : 'normal'}`
    : null

  useEffect(() => {
    if (!pauseTriggerKey || receipt) {
      setPauseSecondsLeft(0)
      lastSpokenPauseKeyRef.current = null
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      return
    }

    setPauseSecondsLeft(HUMAN_PAUSE_SECONDS)
    const timer = window.setInterval(() => {
      setPauseSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    if (
      !pauseVoiceMuted &&
      lastSpokenPauseKeyRef.current !== pauseTriggerKey &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      lastSpokenPauseKeyRef.current = pauseTriggerKey
      try {
        window.speechSynthesis.cancel()
        const alertText = draft.isNewRecipient
          ? 'Espera un segundo. Estás enviando a un contacto nuevo. Verifica que nadie te esté presionando.'
          : 'Espera un segundo. Estás enviando un monto alto. Tomamos cinco segundos para verificar con calma.'
        const utterance = new SpeechSynthesisUtterance(alertText)
        const voice = pickCalmSpanishVoice()
        if (voice) {
          utterance.voice = voice
          utterance.lang = voice.lang
        } else {
          utterance.lang = 'es-CO'
        }
        utterance.rate = 0.98
        window.speechSynthesis.speak(utterance)
      } catch {
        // Ignorar errores de síntesis de voz en navegadores sin soporte
      }
    }

    return () => {
      window.clearInterval(timer)
    }
  }, [pauseTriggerKey, receipt, pauseVoiceMuted, draft.isNewRecipient])

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function togglePauseVoiceMute() {
    setPauseVoiceMuted((prev) => {
      const next = !prev
      if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      return next
    })
  }

  const canConfirm =
    !insufficientBalance &&
    mirror.trafficLight.status !== 'red' &&
    (!mirror.requiresHumanPause || (allPauseChecksCompleted && pauseSecondsLeft === 0))

  function updateAmount(rawValue: string) {
    setSubmitError(null)
    const parsed = parseFormattedAmountInput(rawValue, draft.sourceCurrency)
    setAmountInput(parsed.display)
    setDraft((prev) => ({
      ...prev,
      amount: parsed.numeric,
    }))
    setPauseChecks({
      knownRecipient: false,
      noUrgencyPressure: false,
      noUnrealisticPromise: false,
    })
  }

  function applyNumericAmount(numericAmount: number, currency: TransferCurrency = draft.sourceCurrency) {
    setSubmitError(null)
    setAmountInput(formatAmountForDisplay(numericAmount, currency))
    setDraft((prev) => ({
      ...prev,
      sourceCurrency: currency,
      amount: numericAmount,
    }))
    setPauseChecks({
      knownRecipient: false,
      noUrgencyPressure: false,
      noUnrealisticPromise: false,
    })
  }

  function handleTopUpTestBalance() {
    if (!account) return
    setSubmitError(null)
    const updated = nexoraServices.wallet.topUpTestBalance(account.id)
    setWallet(updated)
    setWalletNotice('Recarga de prueba acreditada en memoria.')
  }

  function handleSetMaxAmount() {
    if (!wallet || wallet.balanceMinorUnits <= 0) return
    const walletMajor = wallet.balanceMinorUnits / 100
    const walletCorridor = getCorridorByCurrency(resolveAccountCurrency(wallet.currency))
    const srcCorridor = getCorridorByCurrency(draft.sourceCurrency)
    const rawInSource =
      wallet.currency === draft.sourceCurrency
        ? walletMajor
        : (walletMajor / walletCorridor.usdRate) * srcCorridor.usdRate

    // Reserva sutil (~0.8%) para cubrir la comisión de la ruta directa sin exceder el saldo
    const safeMax = Math.max(0, rawInSource * 0.992)
    const rounded =
      srcCorridor.decimals === 0
        ? Math.floor(safeMax)
        : Math.floor(safeMax * 100) / 100
    applyNumericAmount(rounded)
  }

  function selectContact(contactId: string) {
    const contact = SIMULATED_CONTACTS.find((item) => item.id === contactId)
    if (!contact) return
    setDraft((prev) => ({
      ...prev,
      recipientId: contact.id,
      recipientName: contact.name,
      recipientTag: contact.nexoraTag,
      targetCountryCode: contact.countryCode,
      targetCurrency: contact.currency,
      isNewRecipient: false,
    }))
    setPauseChecks({
      knownRecipient: false,
      noUrgencyPressure: false,
      noUnrealisticPromise: false,
    })
  }

  function enableNewRecipient() {
    setDraft((prev) => ({
      ...prev,
      recipientId: undefined,
      recipientName: prev.isNewRecipient ? prev.recipientName : '',
      recipientTag: prev.isNewRecipient ? prev.recipientTag : '@',
      isNewRecipient: true,
    }))
    setPauseChecks({
      knownRecipient: false,
      noUrgencyPressure: false,
      noUnrealisticPromise: false,
    })
  }

  function handleTargetCurrencyChange(currency: TransferCurrency) {
    const corridor = getCorridorByCurrency(currency)
    setDraft((prev) => ({
      ...prev,
      targetCurrency: currency,
      targetCountryCode: corridor.countryCode as TransferCountryCode,
    }))
  }

  function handleConfirmTransfer() {
    if (!canConfirm) return
    setSubmitError(null)
    const senderTag = account?.nexoraTag ?? '@tu-cuenta-NX'
    const simulated = createSimulatedReceipt(draft, selectedRoute, mirror, senderTag)

    if (account && wallet) {
      try {
        const result = nexoraServices.wallet.debitForTransfer(account.id, walletDebitMinorUnits, {
          referenceCode: simulated.referenceCode,
          recipientName: simulated.recipientName,
          recipientTag: simulated.recipientTag,
          targetCountryName: simulated.targetCountryName,
          targetCountryCode: draft.targetCountryCode,
          sourceCurrency: simulated.sourceCurrency,
          targetCurrency: simulated.targetCurrency,
          sendAmount: simulated.sendAmount,
          feeAmount: simulated.feeAmount,
          totalDebit: simulated.totalDebit,
          walletDebitMinorUnits,
          walletCurrency: wallet.currency,
          recipientAmount: simulated.recipientAmount,
          routeName: simulated.routeName,
          createdAt: simulated.createdAt,
        })
        setWallet(result.wallet)
      } catch (reason) {
        setSubmitError(getErrorMessage(reason, 'No fue posible descontar el saldo simulado.'))
        return
      }
    }

    setReceipt(simulated)
  }

  function handleResetForNewTransfer() {
    setReceipt(null)
    setWalletNotice(null)
    setSubmitError(null)
    setPauseChecks({
      knownRecipient: false,
      noUrgencyPressure: false,
      noUnrealisticPromise: false,
    })
  }

  const quickAmounts = getQuickAmounts(draft.sourceCurrency)
  const sourceCorridor = getCorridorByCurrency(draft.sourceCurrency)
  const targetCorridor = getCorridorByCurrency(draft.targetCurrency)

  if (receipt) {
    return (
      <main className={`nx-transfers-view box-border min-h-full w-full max-w-full overflow-x-hidden bg-marfil px-4 py-4 text-petroleo ${textSizeClass}`}>
        <ContextualGuide module="transfers" suggestedStep={4} contextNote="La operación fue registrada por el servicio simulado. Revisa el comprobante y consulta tu historial para verificarla." />
        <header className="mb-4 flex items-center justify-between gap-2">
          {onBack ? (
            <button
              aria-label="Volver al inicio"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-petroleo/10 bg-white text-petroleo shadow-2xs transition hover:bg-menta/35"
              onClick={onBack}
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ) : (
            <span className="w-11 shrink-0" />
          )}
          <div className="min-w-0 text-center">
            <h1 className="truncate text-base font-extrabold tracking-tight text-petroleo">
              Comprobante
            </h1>
            <p className="text-[11px] font-medium text-oceano/75">Envío simulado</p>
          </div>
          <GuideHelpButton module="transfers" />
        </header>

        <section className="overflow-hidden rounded-[24px] border border-petroleo/10 bg-white shadow-xs">
          <div className="bg-gradient-to-br from-petroleo via-oceano to-[#132a33] px-5 py-6 text-center text-white">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-menta text-petroleo">
              <svg aria-hidden="true" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="text-[10px] font-extrabold tracking-[0.14em] text-menta uppercase">
              Envío confirmado por ti
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums">
              {formatMoney(receipt.recipientAmount, receipt.targetCurrency)}
            </h2>
            <p className="mt-1 truncate text-xs text-white/80">
              para <strong className="text-white">{receipt.recipientName}</strong> ({receipt.recipientTag})
            </p>
          </div>

          <div className="p-4">
            <div className="space-y-2.5 rounded-2xl bg-marfil p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-oceano/80">Referencia</span>
                <span className="font-mono font-bold text-petroleo">{receipt.referenceCode}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-oceano/80">Fecha y hora</span>
                <span className="text-right font-semibold text-petroleo">{receipt.createdAt}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-oceano/80">Ruta elegida</span>
                <span className="text-right font-semibold text-petroleo">{receipt.routeName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-oceano/80">Llegada estimada</span>
                <span className="font-semibold text-oceano">{receipt.estimatedTime}</span>
              </div>
              <hr className="border-petroleo/10" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-oceano/80">Monto enviado</span>
                <span className="font-semibold text-petroleo tabular-nums">
                  {formatMoney(receipt.sendAmount, receipt.sourceCurrency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-oceano/80">Comisión</span>
                <span className="font-semibold text-petroleo tabular-nums">
                  {formatMoney(receipt.feeAmount, receipt.sourceCurrency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-oceano/80">Total debitado</span>
                <span className="font-extrabold text-petroleo tabular-nums">
                  {formatMoney(receipt.totalDebit, receipt.sourceCurrency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-oceano/80">Tasa aplicada</span>
                <span className="text-right font-semibold text-petroleo">
                  {formatExchangeRate(receipt.appliedRate, receipt.sourceCurrency, receipt.targetCurrency)}
                </span>
              </div>
              {formattedWalletBalance && (
                <div className="flex items-center justify-between gap-2 border-t border-petroleo/10 pt-2">
                  <span className="text-oceano/80">Nuevo saldo disponible</span>
                  <span className="font-extrabold text-oceano tabular-nums">{formattedWalletBalance}</span>
                </div>
              )}
            </div>

            {receipt.savingsVsBankInSource > 0 && (
              <div className="mt-3 flex items-center gap-2 rounded-2xl bg-menta/65 px-3.5 py-2.5 text-xs text-petroleo">
                <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-oceano" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>
                  Ahorro estimado vs banco tradicional:{' '}
                  <strong>{formatMoney(receipt.savingsVsBankInSource, receipt.sourceCurrency)}</strong>.
                </span>
              </div>
            )}

            <p className="mt-3.5 text-center text-[11px] leading-relaxed text-oceano/75">
              Operación simulada en memoria. Sin movimiento de dinero real.
            </p>
          </div>
        </section>

        <div className="mt-4 grid gap-2.5">
          {onBack && (
            <button
              className="min-h-[48px] w-full rounded-2xl bg-petroleo px-4 text-sm font-bold text-white transition active:scale-[0.99]"
              onClick={onBack}
              type="button"
            >
              Volver al inicio
            </button>
          )}
          <button
            className="min-h-[46px] w-full rounded-2xl border border-petroleo/12 bg-white px-4 text-sm font-bold text-petroleo transition hover:bg-menta/30"
            onClick={handleResetForNewTransfer}
            type="button"
          >
            Preparar otro envío
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className={`nx-transfers-view relative flex min-h-full w-full max-w-full flex-col overflow-x-clip bg-marfil text-petroleo ${textSizeClass}`}>
      <div className="box-border flex-1 overflow-x-hidden px-4 pt-4 pb-28">
        <ContextualGuide module="transfers" suggestedStep={mirror.requiresHumanPause ? 3 : amountInput ? 1 : 0} contextNote={mirror.requiresHumanPause ? 'La pausa humana está activa: completa las verificaciones antes de autorizar.' : 'Verifica destinatario y monto; después compara costo, tasa y monto recibido en el GPS financiero.'} />
      {/* Header limpio y bien alineado */}
      <header className="mb-4 flex items-center justify-between gap-2">
        {onBack ? (
          <button
            aria-label="Volver al inicio"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-petroleo/10 bg-white text-petroleo shadow-2xs transition hover:bg-menta/35 active:scale-[0.97]"
            onClick={onBack}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <span className="w-11 shrink-0" />
        )}

        <div className="min-w-0 flex-1 text-center">
          <h1 className="truncate text-[17px] leading-tight font-extrabold tracking-tight text-petroleo">
            Transferencia global
          </h1>
          <p className="mt-0.5 truncate text-[11px] font-medium text-oceano/75">
            GPS del dinero · LATAM y USDC
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
        <GuideHelpButton module="transfers" />
        {onOpenProtection ? (
          <button
            aria-label="Abrir Escudo Anti-Estafas"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-petroleo/10 bg-white text-oceano shadow-2xs transition hover:bg-menta/35 active:scale-[0.97]"
            onClick={() => onOpenProtection()}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <span className="w-11 shrink-0" />
        )}
        </div>
      </header>

      {/* Banner si viene de borrador del Asistente */}
      {draft.sourceLabel && (
        <div className="mb-4 flex w-full min-w-0 items-start gap-2.5 rounded-2xl border border-oceano/18 bg-menta/55 px-3.5 py-3 text-xs text-petroleo">
          <svg aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-oceano" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
            <path d="M12 20h9M16.5 3.5a2.12 2.12 0 113 3L7 19l-4 1 1-4L16.5 3.5z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="min-w-0 flex-1">
            <strong className="block font-extrabold">Borrador desde {draft.sourceLabel}</strong>
            <span className="block leading-snug text-oceano/90">
              Revisa destinatario, ruta y espejo antes de confirmar manualmente.
            </span>
          </div>
        </div>
      )}

      {/* Tarjeta oscura de Saldo disponible (coherente con HomeView) */}
      {wallet && formattedWalletBalance && (
        <section
          aria-label="Saldo disponible"
          className="relative mb-4 overflow-hidden rounded-[24px] bg-gradient-to-br from-petroleo via-oceano to-[#132a33] p-4 text-white shadow-sm ring-1 ring-white/10"
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-8 h-32 w-32 text-white/10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            viewBox="0 0 140 140"
          >
            <circle cx="70" cy="70" r="52" />
            <ellipse cx="70" cy="70" rx="52" ry="22" />
          </svg>

          <div className="relative flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold tracking-[0.12em] text-menta uppercase">
                Saldo disponible · {wallet.currency}
              </span>
              <strong className="mt-0.5 block truncate text-2xl font-extrabold tracking-tight tabular-nums">
                {formattedWalletBalance}
              </strong>
            </div>
            <button
              className="min-h-[44px] shrink-0 rounded-xl bg-white/14 px-3 text-[11px] font-extrabold text-menta transition hover:bg-white/22 active:scale-[0.98]"
              onClick={handleTopUpTestBalance}
              type="button"
            >
              + Recargar
            </button>
          </div>

          {walletNotice && !insufficientBalance && (
            <p className="relative mt-2 rounded-xl bg-white/12 px-3 py-1.5 text-[11px] font-semibold text-menta">
              {walletNotice}
            </p>
          )}
        </section>
      )}

      {/* 1. Destinatario con avatares circulares y sin scrollbar visible */}
      <section className="mb-4 rounded-2xl border border-petroleo/8 bg-white p-4 shadow-none">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold tracking-[0.12em] text-oceano uppercase">
            1. Destinatario
          </h2>
          <span className="rounded-full bg-marfil px-2.5 py-0.5 text-[10px] font-bold text-oceano">
            Agenda simulada
          </span>
        </div>

        <div
          className="flex w-full max-w-full justify-start gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="list"
        >
          {SIMULATED_CONTACTS.map((contact) => {
            const active = !draft.isNewRecipient && draft.recipientId === contact.id
            return (
              <button
                aria-pressed={active}
                className="flex min-w-[68px] shrink-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition active:scale-[0.97]"
                key={contact.id}
                onClick={() => selectContact(contact.id)}
                type="button"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full text-xs font-extrabold transition ${
                    active
                      ? 'bg-petroleo text-menta ring-2 ring-coral ring-offset-2'
                      : 'bg-marfil text-petroleo ring-1 ring-petroleo/12 hover:bg-menta/35'
                  }`}
                >
                  {getContactInitials(contact.name)}
                </span>
                <span
                  className={`max-w-[66px] truncate text-[11px] leading-tight ${
                    active ? 'font-extrabold text-petroleo' : 'font-semibold text-oceano'
                  }`}
                >
                  {contact.name.split(' ')[0]}
                </span>
                <span className="rounded-full bg-marfil px-1.5 py-0.5 text-[9px] font-bold text-oceano/80">
                  {contact.currency}
                </span>
              </button>
            )
          })}

          <button
            aria-pressed={draft.isNewRecipient}
            className="flex min-w-[68px] shrink-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition active:scale-[0.97]"
            onClick={enableNewRecipient}
            type="button"
          >
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed transition ${
                draft.isNewRecipient
                  ? 'border-coral bg-coral text-white ring-2 ring-coral/35 ring-offset-2'
                  : 'border-coral/60 bg-coral/6 text-coral hover:bg-coral/12'
              }`}
            >
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </span>
            <span className="text-[11px] leading-tight font-extrabold text-coral">Nuevo</span>
            <span className="rounded-full bg-coral/10 px-1.5 py-0.5 text-[9px] font-bold text-coral">
              Tag
            </span>
          </button>
        </div>

        {draft.isNewRecipient ? (
          <div className="mt-3 grid gap-2.5 rounded-2xl border border-coral/20 bg-marfil/80 p-3">
            <label className="grid min-w-0 gap-1">
              <span className="text-[11px] font-bold text-petroleo">Nombre o relación</span>
              <input
                className="box-border min-h-[44px] w-full min-w-0 rounded-xl border border-petroleo/12 bg-white px-3 text-sm text-petroleo outline-none focus:border-oceano"
                onChange={(e) => setDraft((prev) => ({ ...prev, recipientName: e.target.value }))}
                placeholder="Ej. Mi hermana Ana"
                type="text"
                value={draft.recipientName}
              />
            </label>
            <label className="grid min-w-0 gap-1">
              <span className="text-[11px] font-bold text-petroleo">Nexora Tag</span>
              <input
                className="box-border min-h-[44px] w-full min-w-0 rounded-xl border border-petroleo/12 bg-white px-3 text-sm text-petroleo outline-none focus:border-oceano"
                onChange={(e) => {
                  const val = e.target.value
                  setDraft((prev) => ({
                    ...prev,
                    recipientTag: val.startsWith('@') || val === '' ? val : `@${val}`,
                  }))
                }}
                placeholder="@ana-cl"
                type="text"
                value={draft.recipientTag}
              />
            </label>
          </div>
        ) : (
          <div className="mt-3 flex w-full min-w-0 items-center justify-between gap-2 rounded-2xl bg-marfil/85 px-3.5 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-extrabold text-petroleo">{draft.recipientName}</p>
              <p className="truncate text-[11px] text-oceano/80">{draft.recipientTag}</p>
            </div>
            <span className="shrink-0 rounded-full bg-menta px-2.5 py-1 text-[10px] font-extrabold text-petroleo">
              Verificado
            </span>
          </div>
        )}
      </section>

      {/* 2. Bloque de monto limpio y aireado */}
      <section className="mb-4 rounded-2xl border border-petroleo/8 bg-white p-4 shadow-none">
        <div className="mb-2 flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-oceano" htmlFor="transfer-amount-input">
            ¿Cuánto quieres enviar?
          </label>
          {wallet && (
            <button
              className="min-h-[36px] shrink-0 rounded-full bg-menta/55 px-3 text-[11px] font-bold text-petroleo transition hover:bg-menta active:scale-[0.98]"
              onClick={handleSetMaxAmount}
              type="button"
            >
              Máximo
            </button>
          )}
        </div>

        {/* Input grande y nítido sin cajas recargadas */}
        <div
          className={`box-border flex w-full min-w-0 items-baseline gap-2 border-b pb-3 transition ${
            insufficientBalance
              ? 'border-coral'
              : 'border-petroleo/10 focus-within:border-petroleo'
          }`}
        >
          <span className="shrink-0 text-xl font-bold text-oceano/55">
            {sourceCorridor.symbol.trim()}
          </span>
          <input
            aria-label="Monto a enviar"
            className="box-border min-h-[44px] w-full min-w-0 flex-1 bg-transparent text-3xl leading-none font-extrabold tracking-tight text-petroleo outline-none tabular-nums"
            id="transfer-amount-input"
            inputMode="decimal"
            onChange={(e) => updateAmount(e.target.value)}
            placeholder="0"
            type="text"
            value={amountInput}
          />
          <span className="shrink-0 rounded-full bg-marfil px-2.5 py-1 text-[11px] font-extrabold text-petroleo">
            {draft.sourceCurrency}
          </span>
        </div>

        {/* Línea limpia de equivalente en moneda local */}
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          <span className="text-oceano/75">Equivalente en moneda local</span>
          <strong className="truncate font-extrabold text-petroleo tabular-nums">
            {formatMoney(mirror.recipientAmount, draft.targetCurrency)}
          </strong>
        </div>

        {/* Montos rápidos en una sola fila limpia */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {quickAmounts.map((preset) => (
            <button
              className={`min-h-[40px] rounded-full border px-2 text-xs font-bold whitespace-nowrap tabular-nums transition-transform active:scale-[0.98] ${
                draft.amount === preset
                  ? 'border-petroleo bg-petroleo text-white'
                  : 'border-petroleo/8 bg-marfil/70 text-oceano hover:bg-marfil'
              }`}
              key={preset}
              onClick={() => applyNumericAmount(preset)}
              type="button"
            >
              {formatCompactQuickAmount(preset, draft.sourceCurrency)}
            </button>
          ))}
        </div>

        {/* Selectores de monedas origen/destino con min-w-0 */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <label className="grid min-w-0 gap-1">
            <span className="text-[10px] font-bold tracking-wide text-oceano/80 uppercase">Envías en</span>
            <select
              className="box-border min-h-[44px] w-full min-w-0 rounded-xl border border-petroleo/8 bg-marfil/60 px-2.5 text-xs font-bold text-petroleo outline-none focus:border-oceano"
              onChange={(e) => {
                const nextCurrency = e.target.value as TransferCurrency
                setAmountInput(formatAmountForDisplay(draft.amount, nextCurrency))
                setDraft((prev) => ({
                  ...prev,
                  sourceCurrency: nextCurrency,
                }))
              }}
              value={draft.sourceCurrency}
            >
              {SOURCE_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </label>

          <label className="grid min-w-0 gap-1">
            <span className="text-[10px] font-bold tracking-wide text-oceano/80 uppercase">Recibe en</span>
            <select
              className="box-border min-h-[44px] w-full min-w-0 rounded-xl border border-petroleo/8 bg-marfil/60 px-2.5 text-xs font-bold text-petroleo outline-none focus:border-oceano"
              onChange={(e) => handleTargetCurrencyChange(e.target.value as TransferCurrency)}
              value={draft.targetCurrency}
            >
              {CORRIDORS.map((corridor) => (
                <option key={corridor.currency} value={corridor.currency}>
                  {corridor.countryName} ({corridor.currency})
                </option>
              ))}
            </select>
          </label>
        </div>

        {insufficientBalance && formattedWalletBalance && (
          <div
            className="mt-3 rounded-2xl border border-coral/30 bg-coral/8 p-3 text-xs text-petroleo"
            role="alert"
          >
            <p className="font-bold text-coral">
              El total con comisión supera tu saldo disponible ({formattedWalletBalance}).
            </p>
            <p className="mt-0.5 text-[11px] text-petroleo/85">
              Ajusta el monto o recarga saldo simulado para continuar con la demo.
            </p>
            <button
              className="mt-2 min-h-[44px] w-full rounded-xl bg-white px-3 text-xs font-extrabold text-coral ring-1 ring-coral/30 transition hover:bg-marfil"
              onClick={handleTopUpTestBalance}
              type="button"
            >
              + Recargar saldo de prueba
            </button>
          </div>
        )}
      </section>

      {/* 3. GPS del dinero: comparador ligero con tintes suaves */}
      <section className="mb-4 rounded-2xl border border-petroleo/8 bg-white p-4 shadow-none">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-[11px] font-extrabold tracking-[0.12em] text-oceano uppercase">
              GPS del dinero
            </h2>
            <p className="text-[11px] text-oceano/75">Compara costo, tiempo y ahorro real</p>
          </div>
          <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-coral" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M12 21s7-5.5 7-11a7 7 0 10-14 0c0 5.5 7 11 7 11z" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
        </div>

        <div aria-label="Comparador de rutas internacionales" className="grid gap-2.5" role="radiogroup">
          {routes.map((route) => {
            const isSelected = route.id === selectedRoute.id
            const cardStyle = route.recommended
              ? isSelected
                ? 'border-oceano/45 bg-menta/30 text-petroleo'
                : 'border-petroleo/8 bg-menta/20 text-petroleo hover:border-oceano/30'
              : isSelected
                ? 'border-petroleo/45 bg-marfil text-petroleo'
                : 'border-petroleo/8 bg-white text-petroleo hover:bg-marfil/60'

            return (
              <button
                aria-checked={isSelected}
                className={`box-border w-full min-w-0 rounded-2xl border p-3.5 text-left shadow-none transition ${cardStyle}`}
                key={route.id}
                onClick={() => setSelectedRouteId(route.id)}
                role="radio"
                type="button"
              >
                {route.recommended && route.savingsVsBankInSource > 0 && (
                  <div className="mb-2 inline-flex max-w-full items-center rounded-full bg-menta px-2.5 py-0.5 text-[10px] font-extrabold text-petroleo">
                    <span className="truncate">
                      Mejor opción · Ahorras {formatMoney(route.savingsVsBankInSource, draft.sourceCurrency)}
                    </span>
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="block text-xs font-extrabold text-petroleo">{route.name}</span>
                    <p className="mt-0.5 text-[11px] leading-snug text-oceano/80">
                      {route.subtitle}
                    </p>
                  </div>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      isSelected ? 'border-petroleo bg-petroleo text-white' : 'border-petroleo/20 bg-white'
                    }`}
                  >
                    {isSelected && (
                      <svg aria-hidden="true" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                        <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-petroleo/8 pt-2.5 text-[11px]">
                  <div className="min-w-0">
                    <span className="block text-[10px] text-oceano/70">
                      Comisión
                    </span>
                    <strong className="block truncate font-bold text-petroleo tabular-nums">
                      {formatMoney(route.feeInSource, draft.sourceCurrency)}
                    </strong>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[10px] text-oceano/70">
                      Tiempo
                    </span>
                    <strong className="block truncate font-bold text-petroleo">{route.estimatedTime}</strong>
                  </div>
                  <div className="min-w-0 text-right">
                    <span className="block text-[10px] text-oceano/70">
                      Recibe
                    </span>
                    <strong className="block truncate font-extrabold text-petroleo tabular-nums">
                      {formatMoney(route.recipientAmount, draft.targetCurrency)}
                    </strong>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* 4. Espejo financiero internacional */}
      <section className="mb-4 rounded-2xl border border-petroleo/8 bg-white p-4 shadow-none">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-[11px] font-extrabold tracking-[0.12em] text-oceano uppercase">
              4. Espejo financiero
            </h2>
            <p className="text-[11px] text-oceano/80">Claridad total antes de enviar</p>
          </div>
          <span className="shrink-0 rounded-full bg-marfil px-2.5 py-1 text-[10px] font-extrabold text-petroleo">
            {draft.sourceCurrency} → {draft.targetCurrency}
          </span>
        </div>

        <div className="rounded-2xl border border-petroleo/10 bg-marfil/80 p-3">
          {/* Polo Origen */}
          <div className="rounded-2xl bg-white p-3.5 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-extrabold tracking-wider text-oceano uppercase">
                  Sale de tu cuenta
                </span>
                <strong className="mt-0.5 block truncate text-xl font-extrabold tracking-tight text-petroleo tabular-nums">
                  {formatMoney(mirror.totalDebit, mirror.sourceCurrency)}
                </strong>
              </div>
              <span className="shrink-0 rounded-full bg-marfil px-2.5 py-1 text-[10px] font-extrabold text-oceano">
                {mirror.sourceCurrency}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-petroleo/8 pt-2 text-[11px] text-oceano/85">
              <span>Envío: {formatMoney(mirror.sendAmount, mirror.sourceCurrency)}</span>
              <span>Comisión: {formatMoney(mirror.feeAmount, mirror.sourceCurrency)}</span>
            </div>
          </div>

          {/* Conector con flecha de flujo + tasa aplicada */}
          <div className="my-2 flex min-w-0 items-center gap-2 px-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-petroleo text-menta shadow-xs">
              <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                <path d="M12 5v14M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-petroleo/10 bg-white px-3 py-1.5 text-[11px]">
              <span className="shrink-0 font-semibold text-oceano">Tasa</span>
              <strong className="truncate font-extrabold text-petroleo tabular-nums">
                {formatExchangeRate(mirror.appliedRate, mirror.sourceCurrency, mirror.targetCurrency)}
              </strong>
            </div>
          </div>

          {/* Polo Destino */}
          <div className="rounded-2xl bg-gradient-to-br from-menta/85 to-menta/55 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[10px] font-extrabold tracking-wider text-petroleo uppercase">
                Recibe en {targetCorridor.countryName}
              </span>
              <span className="shrink-0 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-extrabold text-oceano">
                {selectedRoute.estimatedTime}
              </span>
            </div>
            <strong className="mt-1 block truncate text-2xl font-extrabold tracking-tight text-petroleo tabular-nums">
              {formatMoney(mirror.recipientAmount, mirror.targetCurrency)}
            </strong>
            <span className="mt-0.5 block truncate text-[11px] font-semibold text-oceano">
              {draft.recipientName || 'Destinatario por completar'} · {draft.recipientTag || '@tag'}
            </span>
          </div>
        </div>

        {/* Semáforo preventivo */}
        <div
          className={`mt-3 rounded-2xl border p-3.5 ${
            insufficientBalance || mirror.trafficLight.status === 'red'
              ? 'border-coral/40 bg-coral/8'
              : mirror.trafficLight.status === 'amber'
                ? 'border-salmon/70 bg-salmon/15'
                : 'border-oceano/20 bg-menta/35'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div aria-hidden="true" className="flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-1 shadow-2xs">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  insufficientBalance || mirror.trafficLight.status === 'red' ? 'bg-coral' : 'bg-petroleo/15'
                }`}
              />
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  !insufficientBalance && mirror.trafficLight.status === 'amber' ? 'bg-salmon' : 'bg-petroleo/15'
                }`}
              />
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  !insufficientBalance && mirror.trafficLight.status === 'green' ? 'bg-oceano' : 'bg-petroleo/15'
                }`}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-petroleo">
                {insufficientBalance ? 'Saldo disponible insuficiente' : mirror.trafficLight.title}
              </p>
              <p className="text-[11px] leading-snug text-oceano/85">
                {insufficientBalance
                  ? 'Recarga saldo de prueba o ajusta el monto para evitar rechazos.'
                  : mirror.trafficLight.summary}
              </p>
            </div>
          </div>

          <ul className="mt-2.5 space-y-1.5">
            {mirror.trafficLight.checks.map((check) => (
              <li className="flex items-start gap-2 text-[11px]" key={check.id}>
                <span
                  className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white ${
                    check.status === 'ok'
                      ? 'bg-oceano'
                      : check.status === 'warn'
                        ? 'bg-salmon'
                        : 'bg-coral'
                  }`}
                >
                  {check.status === 'ok' ? (
                    <svg aria-hidden="true" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                      <path d="M12 8v5M12 16h.01" strokeLinecap="round" />
                    </svg>
                  )}
                </span>
                <span className="min-w-0 flex-1 leading-snug text-petroleo/90">
                  <strong className="font-bold text-petroleo">{check.label}:</strong> {check.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. Pausa Humana interactiva con cuenta regresiva (5s) + voz */}
      {mirror.requiresHumanPause && (
        <section
          aria-label="Pausa humana de seguridad"
          className="mb-4 rounded-2xl border-2 border-coral/35 bg-white p-4 shadow-none"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-coral/12 text-coral">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M12 9v4M12 16h.01" strokeLinecap="round" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold tracking-wider text-coral uppercase">
                  Pausa de Seguridad ({HUMAN_PAUSE_SECONDS}s)
                </p>
                <h2 className="text-sm leading-snug font-extrabold text-petroleo">
                  Tomamos 5 segundos para proteger tu plata
                </h2>
              </div>
            </div>

            <button
              aria-label={pauseVoiceMuted ? 'Activar alerta de voz' : 'Silenciar alerta de voz'}
              aria-pressed={pauseVoiceMuted}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-petroleo/10 bg-marfil text-petroleo transition hover:bg-menta/35"
              onClick={togglePauseVoiceMute}
              type="button"
            >
              {pauseVoiceMuted ? (
                <svg aria-hidden="true" className="h-4 w-4 text-oceano/70" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                  <path d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg aria-hidden="true" className="h-4 w-4 text-coral" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M15.5 8.5a5 5 0 010 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>

          {/* Barra y contador regresivo suave (5s -> 0s) */}
          <div className="mt-3 rounded-2xl bg-marfil/90 p-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-petroleo">
                {pauseSecondsLeft > 0
                  ? 'Respirando antes de confirmar...'
                  : 'Pausa completada · Ya puedes revisar y confirmar'}
              </span>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                  pauseSecondsLeft > 0 ? 'bg-coral text-white' : 'bg-menta text-petroleo'
                }`}
              >
                {pauseSecondsLeft > 0 ? `${pauseSecondsLeft}s` : 'Lista'}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  pauseSecondsLeft > 0 ? 'bg-coral' : 'bg-oceano'
                }`}
                style={{
                  width: `${((HUMAN_PAUSE_SECONDS - pauseSecondsLeft) / HUMAN_PAUSE_SECONDS) * 100}%`,
                }}
              />
            </div>
            <ul className="mt-2 space-y-0.5 text-[11px] text-oceano">
              {mirror.humanPauseReasons.map((reason) => (
                <li key={reason}>• {reason}</li>
              ))}
            </ul>
          </div>

          <div className="mt-3 space-y-2">
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-2xl border border-petroleo/10 bg-marfil px-3 py-2 text-xs text-petroleo">
              <input
                checked={pauseChecks.knownRecipient}
                className="h-4 w-4 shrink-0 accent-petroleo"
                onChange={(e) =>
                  setPauseChecks((prev) => ({ ...prev, knownRecipient: e.target.checked }))
                }
                type="checkbox"
              />
              <span className="min-w-0 flex-1 leading-snug">Confirmo que conozco a quien recibe este dinero.</span>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-2xl border border-petroleo/10 bg-marfil px-3 py-2 text-xs text-petroleo">
              <input
                checked={pauseChecks.noUrgencyPressure}
                className="h-4 w-4 shrink-0 accent-petroleo"
                onChange={(e) =>
                  setPauseChecks((prev) => ({ ...prev, noUrgencyPressure: e.target.checked }))
                }
                type="checkbox"
              />
              <span className="min-w-0 flex-1 leading-snug">Nadie me está apresurando desde un número desconocido.</span>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-2xl border border-petroleo/10 bg-marfil px-3 py-2 text-xs text-petroleo">
              <input
                checked={pauseChecks.noUnrealisticPromise}
                className="h-4 w-4 shrink-0 accent-petroleo"
                onChange={(e) =>
                  setPauseChecks((prev) => ({ ...prev, noUnrealisticPromise: e.target.checked }))
                }
                type="checkbox"
              />
              <span className="min-w-0 flex-1 leading-snug">No es una promesa de duplicar o triplicar dinero rápido.</span>
            </label>
          </div>

          {onOpenProtection && (
            <button
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-coral/35 bg-coral/8 px-3 text-xs font-bold text-coral transition hover:bg-coral/15"
              onClick={() =>
                onOpenProtection(
                  `Me piden transferir ${formatMoney(draft.amount, draft.sourceCurrency)} a ${draft.recipientTag || 'un contacto nuevo'}. ¿Es seguro?`,
                )
              }
              type="button"
            >
              <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path d="M21 21l-4.3-4.3M11 19a8 8 0 100-16 8 8 0 000 16z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Analizar un mensaje sospechoso antes de enviar</span>
            </button>
          )}
        </section>
      )}

      {submitError && (
        <p className="mb-3 rounded-2xl bg-coral/12 px-3.5 py-2.5 text-xs font-bold text-coral" role="alert">
          {submitError}
        </p>
      )}

      <p className="pb-2 text-center text-[11px] leading-relaxed text-oceano/75">
        Control humano: Nexora nunca envía dinero por sí sola. Tasas, saldos y rutas simuladas sin dinero real.
      </p>
      </div>

      {/* Barra inferior fija con resumen en vivo y botón Confirmar envío */}
      <footer className="sticky right-0 bottom-0 left-0 z-20 border-t border-petroleo/10 bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="mb-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
          <span className="truncate font-semibold text-oceano">
            Envías <strong className="font-extrabold text-petroleo">{formatMoney(mirror.totalDebit, mirror.sourceCurrency)}</strong>
          </span>
          <span className="shrink-0 font-semibold text-oceano">
            Recibe <strong className="font-extrabold text-petroleo">{formatMoney(mirror.recipientAmount, mirror.targetCurrency)}</strong>
          </span>
        </div>
        <button
          className="min-h-[50px] w-full rounded-2xl bg-petroleo px-4 text-sm font-extrabold text-white shadow-xs transition-transform hover:bg-oceano active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!canConfirm}
          onClick={handleConfirmTransfer}
          type="button"
        >
          {insufficientBalance
            ? 'Saldo insuficiente · Recarga para continuar'
            : mirror.requiresHumanPause && pauseSecondsLeft > 0
              ? `Pausa de seguridad (${pauseSecondsLeft}s)...`
              : mirror.requiresHumanPause && !allPauseChecksCompleted
                ? 'Completa la pausa humana para confirmar'
                : 'Confirmar envío'}
        </button>
      </footer>
    </main>
  )
}
