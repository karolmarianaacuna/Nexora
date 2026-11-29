import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Account, Wallet } from '../features/auth/models'
import type { TransferCurrency } from '../features/transfers/models'
import { convertToWalletMinorUnits, formatMoney } from '../features/transfers/service'
import { useAuth } from '../context/AuthContext'
import { nexoraServices } from '../lib/nexora-services'
import { getErrorMessage } from '../utils/errors'
import { TarjetaBolsilloMultipais } from './bolsillo/crear/TarjetaBolsilloMultipais'
import { PassportView } from './PassportView'
import { PassportEntryCard } from '../components/passport/PassportEntryCard'
import { PreferencesPanel } from '../components/preferences/PreferencesPanel'
import { ContextualGuide, GuideHelpButton } from '../components/preferences/ContextualGuide'
interface HomeActionCardProps {
  title: string
  description: string
  onClick?: () => void
  illustration: 'transfer' | 'protect' | 'receive' | 'invest' | 'simulate' | 'learn'
  tone: 'transfer' | 'protect' | 'receive' | 'invest' | 'simulate' | 'learn'
  reducedMotion: boolean
}

const HOME_ACTION_TONES = {
  transfer: { card: 'border-[#24505C] bg-gradient-to-br from-[#24505C] via-[#1D6266] to-[#123C48] text-white', detail: 'text-white/75', shine: 'bg-[#72F1D8]/25' },
  protect: { card: 'border-[#A9DFD0] bg-gradient-to-br from-[#D9F6EA] via-[#BCEBDA] to-[#94D8C7] text-[#174B50]', detail: 'text-[#315F60]', shine: 'bg-white/55' },
  receive: { card: 'border-[#F39173] bg-gradient-to-br from-[#FFB28F] via-[#F98968] to-[#E65D3D] text-[#552B28]', detail: 'text-[#633D35]', shine: 'bg-[#FFE7B3]/65' },
  invest: { card: 'border-[#B8A8F1] bg-gradient-to-br from-[#E5DEFF] via-[#CFC3FB] to-[#ADA0EA] text-[#302D59]', detail: 'text-[#4E4A75]', shine: 'bg-white/60' },
  simulate: { card: 'border-[#8FC5E8] bg-gradient-to-br from-[#D7F0FF] via-[#B8E1F7] to-[#8AC9E9] text-[#17485A]', detail: 'text-[#315B69]', shine: 'bg-white/60' },
  learn: { card: 'border-[#E6BF61] bg-gradient-to-br from-[#FFF1A8] via-[#F8E47D] to-[#EEC957] text-[#4F4727]', detail: 'text-[#62582E]', shine: 'bg-white/60' },
} as const

function ActionIllustration({ kind }: { kind: HomeActionCardProps['illustration'] }) {
  const shared = { 'aria-hidden': true as const, fill: 'none', viewBox: '0 0 72 72' }
  if (kind === 'transfer') return <svg {...shared}><ellipse cx="42" cy="57" fill="#092F3B" opacity=".18" rx="24" ry="6"/><circle cx="48" cy="22" r="15" fill="url(#coin-transfer)" stroke="#FFF0B2" strokeWidth="2"/><defs><linearGradient id="coin-transfer" x1="36" x2="60" y1="8" y2="37"><stop stopColor="#FFF1A7"/><stop offset=".5" stopColor="#F6C95F"/><stop offset="1" stopColor="#D98A2D"/></linearGradient></defs><text x="48" y="27" fill="#9B611D" fontSize="15" fontWeight="900" textAnchor="middle">$</text><path d="m9 39 50-20-19 43-8-17-23-6Z" fill="#E9FFF8" stroke="#6FDAC9" strokeLinejoin="round" strokeWidth="2.5"/><path d="m32 45 27-26" stroke="#70CDBF" strokeLinecap="round" strokeWidth="2"/><path d="m5 22 13 4M14 12l8 6" stroke="#FFF" strokeLinecap="round" strokeWidth="2" opacity=".8"/></svg>
  if (kind === 'protect') return <svg {...shared}><ellipse cx="37" cy="60" fill="#386F69" opacity=".15" rx="23" ry="5"/><path d="M36 8 59 17v16c0 15-9 25-23 31C22 58 13 48 13 33V17L36 8Z" fill="url(#shield-protect)" stroke="#F7FFFA" strokeWidth="3"/><defs><linearGradient id="shield-protect" x1="19" x2="54" y1="12" y2="58"><stop stopColor="#FFFFFF"/><stop offset="1" stopColor="#63CBB1"/></linearGradient></defs><path d="m25 34 8 8 16-18" stroke="#168277" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5"/><circle cx="57" cy="13" r="6" fill="#E65D3D" stroke="#FFF" strokeWidth="2"/><path d="m57 10 1 2 2 .5-2 1-1 2-.7-2-2-.8 2-.7.7-2Z" fill="#FFF7E9"/></svg>
  if (kind === 'receive') return <svg {...shared}><ellipse cx="36" cy="59" fill="#873C32" opacity=".18" rx="24" ry="5"/><rect x="12" y="22" width="42" height="29" rx="7" fill="#FFF8E8" stroke="#BD543A" strokeWidth="2.5" transform="rotate(-9 12 22)"/><path d="M18 31h30m-28 7h18" stroke="#D97A58" strokeLinecap="round" strokeWidth="2"/><circle cx="48" cy="45" r="16" fill="url(#coin-receive)" stroke="#FFF1B4" strokeWidth="2"/><defs><linearGradient id="coin-receive" x1="37" x2="60" y1="31" y2="59"><stop stopColor="#FFF3B2"/><stop offset=".55" stopColor="#F4C75A"/><stop offset="1" stopColor="#D38326"/></linearGradient></defs><path d="M48 36v18m4-14c-1-3-9-3-9 1 0 5 10 2 10 7 0 4-8 5-11 1" stroke="#92591D" strokeLinecap="round" strokeWidth="2.3"/><path d="M12 12h18m-9-8v17" stroke="#FFF" strokeLinecap="round" strokeWidth="2.5" opacity=".9"/></svg>
  if (kind === 'invest') return <svg {...shared}><ellipse cx="38" cy="60" fill="#49416F" opacity=".15" rx="24" ry="5"/><rect x="13" y="39" width="10" height="17" rx="4" fill="#4EAFA1"/><rect x="29" y="29" width="10" height="27" rx="4" fill="#258F8D"/><rect x="45" y="17" width="10" height="39" rx="4" fill="#176A75"/><path d="m14 32 15-10 10 4 18-16" stroke="#E65D3D" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5"/><path d="M49 10h9v9" stroke="#E65D3D" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5"/><circle cx="18" cy="15" r="8" fill="#FFF2AA" stroke="#FFF" strokeWidth="2"/><path d="m18 9 1.8 4 4.2.5-3.2 2.8.9 4.1-3.7-2.1-3.7 2.1.9-4.1-3.2-2.8 4.2-.5L18 9Z" fill="#D49231"/></svg>
  if (kind === 'simulate') return <svg {...shared}><ellipse cx="38" cy="60" fill="#245B73" opacity=".16" rx="23" ry="5"/><rect x="13" y="9" width="43" height="54" rx="9" fill="#F8FEFF" stroke="#377E9C" strokeWidth="2.5"/><rect x="19" y="15" width="31" height="12" rx="4" fill="#C8F2E9"/><path d="M23 21h15" stroke="#167A80" strokeLinecap="round" strokeWidth="2.5"/><circle cx="25" cy="37" r="3" fill="#E65D3D"/><circle cx="35" cy="37" r="3" fill="#6AB6D4"/><circle cx="45" cy="37" r="3" fill="#6AB6D4"/><circle cx="25" cy="48" r="3" fill="#6AB6D4"/><circle cx="35" cy="48" r="3" fill="#6AB6D4"/><rect x="41" y="44" width="9" height="16" rx="4" fill="#E65D3D"/><path d="M60 14v18m-6-6 6 6 6-6" stroke="#FFF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3"/></svg>
  return <svg {...shared}><ellipse cx="38" cy="59" fill="#746529" opacity=".15" rx="24" ry="5"/><path d="M36 17 12 25v31l24-8V17Z" fill="#FFFEF3" stroke="#A37E2E" strokeWidth="2.5"/><path d="m36 17 24 8v31l-24-8V17Z" fill="#FFF9D8" stroke="#A37E2E" strokeWidth="2.5"/><path d="m18 31 13-4m-13 11 13-4m11 1 12 4m-12 4 12 4" stroke="#D2B558" strokeLinecap="round" strokeWidth="2"/><path d="m36 29 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9L36 29Z" fill="#E65D3D" stroke="#FFF" strokeLinejoin="round" strokeWidth="1.5"/><circle cx="57" cy="14" r="7" fill="#FFF" opacity=".9"/><path d="m57 9 1.5 3.5L62 14l-3.5 1.5L57 19l-1.5-3.5L52 14l3.5-1.5L57 9Z" fill="#D69D2B"/></svg>
}

function HomeActionCard({ title, description, onClick, illustration, tone, reducedMotion }: HomeActionCardProps) {
  const colors = HOME_ACTION_TONES[tone]
  return (
    <button
      aria-label={`${title}. ${description}`}
      className={`nx-home-action group relative flex min-h-[108px] min-w-0 flex-col items-start justify-start overflow-hidden rounded-[21px] border p-2.5 text-left shadow-[0_7px_16px_rgba(25,69,67,0.1)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_11px_22px_rgba(25,69,67,0.16)] active:translate-y-0 active:scale-[0.98] ${colors.card}`}
      onClick={onClick}
      type="button"
    >
      <span aria-hidden="true" className={`pointer-events-none absolute -right-4 -top-5 h-20 w-20 rounded-full blur-xl ${colors.shine}`} />
      <span className="nx-home-action__title relative z-10 block max-w-full whitespace-nowrap text-[11px] font-extrabold leading-tight tracking-tight">{title}</span>
      <span className={`nx-home-action__description relative z-10 mt-2 block max-w-[60px] text-[10px] leading-[1.2] ${colors.detail}`}>{description}</span>
      <span aria-hidden="true" className={`nx-home-action__art pointer-events-none absolute right-0 bottom-0 grid h-[40px] w-[40px] place-items-center ${reducedMotion ? 'is-static' : ''}`}>
        <ActionIllustration kind={illustration} />
      </span>
      <span aria-hidden="true" className="pointer-events-none absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-white/80 shadow-[0_0_9px_rgba(255,255,255,0.9)]" />
    </button>
  )
}
interface HomeViewProps {
  readonly account: Account
  readonly onLogout: () => void
  readonly onOpenTransfers?: () => void
  readonly onOpenProtection?: () => void
  readonly onOpenAssistant?: () => void
  readonly onOpenInvestments?: () => void
  readonly onOpenSimulator?: () => void
  readonly onOpenAcademy?: () => void
  /** Bolsillo familiar multipaís: crear uno nuevo o abrir el existente */
  readonly onCreatePocket?: () => void
  readonly onOpenPocket?: () => void
}

interface SmartRemittancePlan {
  readonly id: 'balanced' | 'protector' | 'liquidity'
  readonly name: string
  readonly badge: string
  readonly copPct: number
  readonly usdcPct: number
  readonly longTermPct: number
  readonly summary: string
}

const SMART_REMITTANCE_PLANS: readonly SmartRemittancePlan[] = [
  {
    id: 'balanced',
    name: 'Plan Inteligente',
    badge: 'Recomendado',
    copPct: 50,
    usdcPct: 35,
    longTermPct: 15,
    summary: '50% COP · 35% USDC (+5.2%) · 15% BTC/Oro',
  },
  {
    id: 'protector',
    name: 'Escudo Inflación',
    badge: 'Más ahorro',
    copPct: 35,
    usdcPct: 45,
    longTermPct: 20,
    summary: '35% COP · 45% USDC (+5.2%) · 20% BTC/Oro',
  },
  {
    id: 'liquidity',
    name: 'Liquidez rápida',
    badge: 'Uso diario',
    copPct: 80,
    usdcPct: 20,
    longTermPct: 0,
    summary: '80% COP · 20% USDC (+5.2%)',
  },
] as const

const REMITTANCE_USDC_AMOUNT = 300
const REMITTANCE_COP_DISPLAY = 1250000

const SIMULATED_USD_RATES: Readonly<Record<string, number>> = {
  COP: 4180,
  ARS: 1185,
  BRL: 5.75,
  CLP: 965,
  MXN: 19.8,
  PEN: 3.74,
  USD: 1,
  EUR: 0.92,
}

export function HomeView({
  account,
  onLogout,
  onOpenTransfers,
  onOpenProtection,
  onOpenAssistant,
  onOpenInvestments,
  onOpenSimulator,
  onOpenAcademy,
  onCreatePocket,
  onOpenPocket,
}: HomeViewProps) {
  const { logout, updateAccessibilityPreferences } = useAuth()
  const [wallet, setWallet] = useState<Wallet | null>(() =>
    nexoraServices.wallet.getPrimaryWallet(account.id),
  )
  const [hideBalance, setHideBalance] = useState<boolean>(false)
  const [showCardNumber, setShowCardNumber] = useState<boolean>(true)
  const [activeSlide, setActiveSlide] = useState<0 | 1>(0)
  const [topUpFeedback, setTopUpFeedback] = useState<string | null>(null)
  const [openDrawer, setOpenDrawer] = useState<'none' | 'notifications' | 'profile'>('none')
  const [showRemittanceModal, setShowRemittanceModal] = useState<boolean>(false)
  const [selectedPlanId, setSelectedPlanId] = useState<SmartRemittancePlan['id']>('balanced')
  const [error, setError] = useState<string | null>(null)
  const [showPassport, setShowPassport] = useState(false)
  const [showPreferences, setShowPreferences] = useState(false)
  const [preferenceDraft, setPreferenceDraft] = useState(account.preferences.accessibility)
  const [preferencesSaved, setPreferencesSaved] = useState(false)
  const [preferencesSaving, setPreferencesSaving] = useState(false)
  const [preferencesError, setPreferencesError] = useState<string | null>(null)
  const [pendingExit, setPendingExit] = useState<'profile' | 'logout' | null>(null)

  const carouselRef = useRef<HTMLDivElement | null>(null)
  const feedbackTimerRef = useRef<number | null>(null)

  const accessibility = account.preferences.accessibility
  const textSizeClass =
    accessibility.textSize === 'largest'
      ? 'text-[17px]'
      : accessibility.textSize === 'large'
        ? 'text-[15.5px]'
        : 'text-[14px]'

  useEffect(() => {
    setWallet(nexoraServices.wallet.getPrimaryWallet(account.id))
    return () => {
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current)
    }
  }, [account.id])

  useEffect(() => setPreferenceDraft(account.preferences.accessibility), [account.preferences.accessibility])

  const preferencesDirty = JSON.stringify(preferenceDraft) !== JSON.stringify(account.preferences.accessibility)

  async function savePreferences() {
    if (!preferencesDirty || preferencesSaving) return
    setPreferencesError(null)
    setPreferencesSaving(true)
    try {
      await Promise.resolve(updateAccessibilityPreferences(preferenceDraft))
      setPreferencesSaved(true)
    } catch (reason) {
      setPreferencesError(getErrorMessage(reason, 'No pudimos guardar tus preferencias. Inténtalo nuevamente.'))
    } finally {
      setPreferencesSaving(false)
    }
  }

  function requestProfileClose() {
    if (preferencesDirty) return setPendingExit('profile')
    setShowPreferences(false)
    setOpenDrawer('none')
  }

  function discardPendingChanges() {
    setPreferenceDraft(account.preferences.accessibility)
    const action = pendingExit
    setPendingExit(null)
    if (action === 'logout') signOut(true)
    else { setShowPreferences(false);setOpenDrawer('none') }
  }

  function continueAfterSave() {
    setPreferencesSaved(false)
    const action = pendingExit
    setPendingExit(null)
    if (action === 'logout') signOut(true)
    else { setShowPreferences(false);setOpenDrawer('none') }
  }

  const recentTransfers = nexoraServices.wallet.getTransferHistory(account.id).slice(0, 3)
  const latestTransfer = recentTransfers[0] ?? null
  const welcomeNotification = nexoraServices.notifications.getWelcomeNotification(account.id)
  const passport = nexoraServices.passport.getInitialPassport(account.id)

  const primaryCurrency = wallet?.currency ?? account.preferences.primaryCurrency
  const majorBalance = wallet ? wallet.balanceMinorUnits / 100 : 0

  const formattedPrimaryBalance = useMemo(() => {
    if (!wallet) return 'No disponible'
    return new Intl.NumberFormat(account.preferences.locale, {
      style: 'currency',
      currency: wallet.currency,
      maximumFractionDigits:
        wallet.currency === 'COP' || wallet.currency === 'ARS' || wallet.currency === 'CLP' ? 0 : 2,
    }).format(majorBalance)
  }, [wallet, account.preferences.locale, majorBalance])

  const currencyEquivalents = useMemo(() => {
    const baseRate = SIMULATED_USD_RATES[primaryCurrency] ?? 1
    const usdAmount = majorBalance / baseRate
    const copAmount = usdAmount * SIMULATED_USD_RATES.COP
    const eurAmount = usdAmount * SIMULATED_USD_RATES.EUR

    return [
      {
        code: 'COP',
        label: 'Peso col.',
        formatted: new Intl.NumberFormat('es-CO', {
          style: 'currency',
          currency: 'COP',
          maximumFractionDigits: 0,
        }).format(copAmount),
      },
      {
        code: 'USD',
        label: 'Dólar USA',
        formatted: new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          maximumFractionDigits: 2,
        }).format(usdAmount),
      },
      {
        code: 'EUR',
        label: 'Euro',
        formatted: new Intl.NumberFormat('es-ES', {
          style: 'currency',
          currency: 'EUR',
          maximumFractionDigits: 2,
        }).format(eurAmount),
      },
    ]
  }, [majorBalance, primaryCurrency])

  function handleCarouselScroll() {
    const el = carouselRef.current
    if (!el) return
    const nextSlide: 0 | 1 = el.scrollLeft > el.clientWidth * 0.42 ? 1 : 0
    if (nextSlide !== activeSlide) setActiveSlide(nextSlide)
  }

  function scrollToSlide(index: 0 | 1) {
    const el = carouselRef.current
    if (!el) return
    const targetLeft = index === 0 ? 0 : el.scrollWidth - el.clientWidth
    el.scrollTo({
      left: targetLeft,
      behavior: accessibility.reducedMotion ? 'auto' : 'smooth',
    })
    setActiveSlide(index)
  }

  const selectedRemittancePlan =
    SMART_REMITTANCE_PLANS.find((plan) => plan.id === selectedPlanId) ?? SMART_REMITTANCE_PLANS[0]

  function handleApplyRemittancePlan() {
    setError(null)
    try {
      const targetWalletCurrency = wallet?.currency ?? account.preferences.primaryCurrency
      const creditMinorUnits =
        targetWalletCurrency === 'COP'
          ? REMITTANCE_COP_DISPLAY * 100
          : convertToWalletMinorUnits(REMITTANCE_USDC_AMOUNT, 'USDC', targetWalletCurrency)
      const creditMajor = creditMinorUnits / 100

      const result = nexoraServices.wallet.creditRemittance(account.id, creditMinorUnits, {
        referenceCode: `REM-${Math.floor(1000 + Math.random() * 9000)}`,
        planSummary: selectedRemittancePlan.summary,
        recipientName: 'Remesa recibida (+$300 USDC)',
        recipientTag: account.nexoraTag,
        targetCountryName: selectedRemittancePlan.name,
        sourceCurrency: targetWalletCurrency,
        targetCurrency: 'USDC',
        sendAmount: creditMajor,
        feeAmount: 0,
        totalDebit: creditMajor,
        walletDebitMinorUnits: creditMinorUnits,
        walletCurrency: targetWalletCurrency,
        recipientAmount: REMITTANCE_USDC_AMOUNT,
        routeName: selectedRemittancePlan.name,
        createdAt: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
      })
      setWallet(result.wallet)
      setShowRemittanceModal(false)
      setTopUpFeedback(`Plan "${selectedRemittancePlan.name}" aplicado: +$300 USDC sumados a tu saldo.`)
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current)
      feedbackTimerRef.current = window.setTimeout(() => {
        setTopUpFeedback(null)
      }, 3600)
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo acreditar la remesa simulada.'))
    }
  }

  function signOut(force = false) {
    if (preferencesDirty && !force) { setPendingExit('logout');return }
    setError(null)
    try {
      logout()
      onLogout()
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo cerrar la sesión.'))
    }
  }

  if (showPassport) return <PassportView account={account} onBack={() => setShowPassport(false)} />

  return (
    <main className={`nx-home-screen relative flex min-h-full w-full max-w-full flex-col bg-marfil text-petroleo ${textSizeClass}`}>
      {/* Contenido principal con espacio inferior reservado para la barra fija */}
      <div className="flex-1 px-4 pt-4 pb-24">
        {/* Header superior */}
        <header className="mb-4 flex items-center justify-between gap-2">
          <div>
            <span className="text-[22px] leading-none font-extrabold tracking-tight text-petroleo">
              Nexora<span className="text-coral">.</span>
            </span>
            <p className="mt-0.5 text-[11px] font-medium text-oceano/80">
              Hola, <span className="capitalize">{account.firstName}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <GuideHelpButton module="home" className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-petroleo/10 bg-menta text-sm font-black text-petroleo" />
            <button
              aria-label="Notificaciones"
              aria-expanded={openDrawer === 'notifications'}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-petroleo/10 bg-white text-petroleo shadow-2xs transition-transform hover:bg-menta/35 active:scale-[0.98]"
              onClick={() =>
                setOpenDrawer((prev) => (prev === 'notifications' ? 'none' : 'notifications'))
              }
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-coral ring-2 ring-white" />
            </button>

            <button
              aria-label="Perfil y sesión"
              aria-expanded={openDrawer === 'profile'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-petroleo/10 bg-white text-petroleo shadow-2xs transition-transform hover:bg-menta/35 active:scale-[0.98]"
              onClick={() => openDrawer === 'profile' ? requestProfileClose() : setOpenDrawer('profile')}
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" />
                <path d="M5 20a7 7 0 0114 0" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </header>

        {/* Panel desplegable discreto para notificaciones o perfil */}
        {openDrawer === 'notifications' && (
          <section className="mb-4 rounded-3xl border border-petroleo/10 bg-white p-3.5 shadow-xs">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-extrabold tracking-wider text-oceano uppercase">
                Avisos recientes
              </span>
              <button
                className="text-[11px] font-bold text-coral"
                onClick={() => setOpenDrawer('none')}
                type="button"
              >
                Cerrar
              </button>
            </div>
            <p className="text-xs font-bold text-petroleo">
              {welcomeNotification?.title ?? 'Tu cuenta Nexora está activa'}
            </p>
            <p className="mt-0.5 text-[11px] text-oceano/85">
              {latestTransfer
                ? `Último envío confirmado: ${formatMoney(latestTransfer.totalDebit, latestTransfer.sourceCurrency as TransferCurrency)} a ${latestTransfer.recipientName}.`
                : welcomeNotification?.message ?? 'Tus módulos simulados están listos para usar.'}
            </p>
          </section>
        )}

        {openDrawer === 'profile' && (
          <section className="mb-4 rounded-3xl border border-petroleo/10 bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-petroleo">{account.displayName}</p>
                <p className="truncate text-[11px] font-semibold text-oceano">{account.nexoraTag}</p>
              </div>
              <span className="shrink-0 rounded-full bg-menta px-2.5 py-0.5 text-[10px] font-extrabold text-petroleo">
                {passport ? 'Pasaporte activo' : 'Simulado'}
              </span>
            </div>
            <button
              className="mt-3 min-h-[44px] w-full rounded-2xl border border-petroleo/15 bg-menta/35 text-xs font-extrabold text-petroleo transition hover:bg-menta/55"
              onClick={() => setShowPreferences(value => !value)}
              type="button"
              aria-expanded={showPreferences}
            >
              Personalizar mi experiencia
            </button>
            {showPreferences && <div className="nx-profile-preferences">
              <PreferencesPanel compact value={preferenceDraft} onChange={setPreferenceDraft} />
              <button className="nx-profile-preferences__save" disabled={!preferencesDirty || preferencesSaving} onClick={() => void savePreferences()} type="button">{preferencesSaving ? 'Guardando preferencias...' : preferencesDirty ? 'Guardar preferencias' : 'Preferencias actualizadas'}</button>
              {preferencesError && <p className="nx-profile-preferences__error" role="alert">{preferencesError}</p>}
            </div>}
            <button
              className="mt-3 min-h-[44px] w-full rounded-2xl border border-coral/30 bg-coral/8 text-xs font-extrabold text-coral transition hover:bg-coral/15"
              onClick={() => signOut()}
              type="button"
            >
              Cerrar sesión
            </button>
          </section>
        )}

        <ContextualGuide module="home" contextNote={recentTransfers.length === 0 ? 'Todavía no tienes transferencias registradas. Puedes comenzar con una simulación, Academia o el botón Enviar dinero.' : `Tienes ${recentTransfers.length} movimiento${recentTransfers.length === 1 ? '' : 's'} reciente${recentTransfers.length === 1 ? '' : 's'} para consultar.`} />

        {accessibility.experience === 'advanced' && <details className="nx-advanced-details">
          <summary>Ver detalles financieros</summary>
          <div><span>Movimientos recientes <b>{recentTransfers.length}</b></span><span>Moneda principal <b>{primaryCurrency}</b></span><span>Passport <b>{passport ? 'Activo' : 'Pendiente'}</b></span></div>
          <p>Estos datos provienen exclusivamente de tu actividad registrada en Nexora.</p>
        </details>}

        {/* Carrusel deslizable horizontal: Slide 1 (Saldo) + Slide 2 (Tarjeta Virtual) */}
        <section aria-label="Tarjetas principales" className="mb-4">
          <div
            className="flex max-w-full snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            onScroll={handleCarouselScroll}
            ref={carouselRef}
          >
            {/* Slide 1: Saldo Total */}
            <article className="relative w-[92%] shrink-0 snap-center overflow-hidden rounded-[26px] bg-gradient-to-br from-petroleo via-oceano to-[#142d36] p-5 text-white shadow-sm">
              {/* SVG sutil de órbitas/globo */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute -top-6 -right-8 h-44 w-44 text-white/10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                viewBox="0 0 180 180"
              >
                <circle cx="90" cy="90" r="70" />
                <ellipse cx="90" cy="90" rx="70" ry="30" />
                <ellipse cx="90" cy="90" rx="32" ry="70" />
                <circle cx="90" cy="90" r="48" strokeDasharray="4 6" />
              </svg>

              <div className="relative flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white/80">Saldo disponible</span>
                <button
                  aria-label={hideBalance ? 'Mostrar saldo' : 'Ocultar saldo'}
                  aria-pressed={hideBalance}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                  onClick={() => setHideBalance((prev) => !prev)}
                  type="button"
                >
                  {hideBalance ? (
                    <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M17.94 17.94A10.94 10.94 0 0112 20C7 20 2.73 16.89 1 12c.73-2.06 2.02-3.85 3.66-5.18M9.9 4.24A10.94 10.94 0 0112 4c5 0 9.27 3.11 11 8a11.8 11.8 0 01-2.16 3.19M1 1l22 22" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>

              <div className="relative mt-2">
                <strong className="block text-[30px] leading-tight font-extrabold tracking-tight tabular-nums">
                  {hideBalance ? '••••••' : formattedPrimaryBalance}
                </strong>
                <span className="mt-1 block text-[11px] font-medium text-white/70">
                  {account.nexoraTag} · {primaryCurrency}
                </span>
              </div>

              <div className="relative mt-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-menta px-3 py-1 text-[10px] font-extrabold text-petroleo">
                  <svg aria-hidden="true" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24">
                    <path d="M12 19V5M5 12l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  +5.2% este mes · Simulado
                </span>
              </div>
            </article>

            {/* Slide 2: Tarjeta Virtual Nexora */}
            <article className="relative w-[92%] shrink-0 snap-center overflow-hidden rounded-[26px] bg-gradient-to-br from-coral to-salmon p-5 text-white shadow-sm">
              {/* Curvas SVG suaves de fondo */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -bottom-10 h-44 w-52 text-white/15"
                fill="none"
                stroke="currentColor"
                strokeWidth="22"
                viewBox="0 0 220 180"
              >
                <path d="M10 170C60 110 130 140 210 20" strokeLinecap="round" />
                <path d="M50 180C100 130 155 155 225 65" strokeLinecap="round" />
              </svg>

              <div className="relative flex items-center justify-between gap-2">
                {/* Chip metálico SVG + contactless */}
                <div className="flex items-center gap-2.5">
                  <svg aria-hidden="true" className="h-7 w-10" viewBox="0 0 40 28">
                    <rect fill="#F8F7F3" fillOpacity="0.92" height="28" rx="6" width="40" />
                    <path d="M0 10h13M27 10h13M0 18h13M27 18h13M13 0v28M27 0v28" stroke="#E45B38" strokeOpacity="0.45" strokeWidth="1.2" />
                  </svg>
                  <svg aria-hidden="true" className="h-5 w-5 text-white/90" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="M8.5 9.5a4 4 0 0 1 0 5" />
                    <path d="M12 7a7.5 7.5 0 0 1 0 10" />
                    <path d="M15.5 4.5a11 11 0 0 1 0 15" />
                  </svg>
                </div>

                <button
                  aria-label={showCardNumber ? 'Ocultar número de tarjeta' : 'Mostrar número de tarjeta'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/18 text-white transition hover:bg-white/28"
                  onClick={() => setShowCardNumber((prev) => !prev)}
                  type="button"
                >
                  {showCardNumber ? (
                    <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                      <path d="M17.94 17.94A10.94 10.94 0 0112 20C7 20 2.73 16.89 1 12a11.7 11.7 0 013.66-5.18M1 1l22 22" strokeLinecap="round" />
                    </svg>
                  )}
                </button>
              </div>

              <div className="relative mt-4">
                <span className="block text-[10px] font-bold tracking-wider text-white/80 uppercase">
                  Tarjeta Virtual Nexora · Simulada
                </span>
                <p className="mt-1 font-mono text-base font-bold tracking-[0.14em] text-white">
                  {showCardNumber ? '4578 9201 3847 1092' : '•••• •••• •••• 1092'}
                </p>
              </div>

              <div className="relative mt-4 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-[9px] font-semibold tracking-wider text-white/75 uppercase">
                    Titular
                  </span>
                  <strong className="block truncate text-xs font-extrabold tracking-wider text-white">
                    {account.displayName.toUpperCase()}
                  </strong>
                </div>
                <div className="text-right">
                  <span className="block text-[9px] font-semibold text-white/80">09/29</span>
                  <span className="block text-lg leading-none font-black tracking-tight text-white italic">
                    VISA
                  </span>
                </div>
              </div>
            </article>
          </div>

          {/* Indicadores de puntos del carrusel */}
          <div className="mt-2.5 flex items-center justify-center gap-1.5">
            {([0, 1] as const).map((index) => (
              <button
                aria-label={index === 0 ? 'Ver tarjeta de saldo' : 'Ver tarjeta virtual'}
                aria-pressed={activeSlide === index}
                className={`h-2 rounded-full transition-all ${
                  activeSlide === index ? 'w-6 bg-petroleo' : 'w-2 bg-petroleo/20'
                }`}
                key={index}
                onClick={() => scrollToSlide(index)}
                type="button"
              />
            ))}
          </div>
        </section>

        {/* Fila de monedas (COP, USD, EUR) minimalista */}
        <section aria-label="Equivalencias en monedas" className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-extrabold tracking-[0.12em] text-oceano uppercase">
              Tus monedas
            </span>
            <span className="text-[10px] text-oceano/70">Equivalencia simulada</span>
          </div>
          <div className="flex w-full max-w-full justify-start gap-2.5 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {currencyEquivalents.map((item) => {
              const topStripe =
                item.code === 'COP'
                  ? 'bg-gradient-to-r from-[#F4C430] via-[#2B59A2] to-[#D94B4B]'
                  : item.code === 'USD'
                    ? 'bg-gradient-to-r from-[#1E3A6D] via-[#4A6EA9] to-[#D64B4B]'
                    : 'bg-gradient-to-r from-[#1F3F8A] via-[#3A5BA0] to-[#E3BE4B]'

              return (
                <div
                  className="nx-currency-card group relative min-w-[158px] shrink-0 overflow-hidden rounded-[22px] border border-petroleo/10 bg-white shadow-[0_8px_18px_rgba(24,67,69,0.1)]"
                  data-currency={item.code}
                  key={item.code}
                >
                  <div aria-hidden="true" className={`nx-currency-card__stripe h-1 w-full ${topStripe}`} />
                  <span aria-hidden="true" className="nx-currency-card__watermark">{item.code === 'EUR' ? '€' : '$'}</span>
                  <div className="relative z-[1] px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="nx-currency-card__flag inline-flex h-5 w-8 shrink-0 overflow-hidden rounded-[5px] ring-1 ring-black/10 shadow-sm">
                        {item.code === 'COP' && (
                          <svg aria-hidden="true" className="h-full w-full" viewBox="0 0 24 16">
                            <rect fill="#F4C430" height="8" width="24" x="0" y="0" />
                            <rect fill="#1E4B94" height="4" width="24" x="0" y="8" />
                            <rect fill="#CE2B37" height="4" width="24" x="0" y="12" />
                          </svg>
                        )}
                        {item.code === 'USD' && (
                          <svg aria-hidden="true" className="h-full w-full" viewBox="0 0 24 16">
                            <rect fill="#FFFFFF" height="16" width="24" />
                            <rect fill="#C83E3B" height="2" width="24" y="0" />
                            <rect fill="#C83E3B" height="2" width="24" y="4" />
                            <rect fill="#C83E3B" height="2" width="24" y="8" />
                            <rect fill="#C83E3B" height="2" width="24" y="12" />
                            <rect fill="#1E3A6D" height="8" width="11" x="0" y="0" />
                            <circle cx="3" cy="2.5" fill="#FFFFFF" r="0.8" />
                            <circle cx="6" cy="2.5" fill="#FFFFFF" r="0.8" />
                            <circle cx="9" cy="2.5" fill="#FFFFFF" r="0.8" />
                            <circle cx="4.5" cy="5.5" fill="#FFFFFF" r="0.8" />
                            <circle cx="7.5" cy="5.5" fill="#FFFFFF" r="0.8" />
                          </svg>
                        )}
                        {item.code === 'EUR' && (
                          <svg aria-hidden="true" className="h-full w-full" viewBox="0 0 24 16">
                            <rect fill="#1F3F8A" height="16" width="24" />
                            <circle cx="12" cy="3.5" fill="#F2C94C" r="0.7" />
                            <circle cx="14.2" cy="4.2" fill="#F2C94C" r="0.7" />
                            <circle cx="15.8" cy="5.8" fill="#F2C94C" r="0.7" />
                            <circle cx="16.5" cy="8" fill="#F2C94C" r="0.7" />
                            <circle cx="15.8" cy="10.2" fill="#F2C94C" r="0.7" />
                            <circle cx="14.2" cy="11.8" fill="#F2C94C" r="0.7" />
                            <circle cx="12" cy="12.5" fill="#F2C94C" r="0.7" />
                            <circle cx="9.8" cy="11.8" fill="#F2C94C" r="0.7" />
                            <circle cx="8.2" cy="10.2" fill="#F2C94C" r="0.7" />
                            <circle cx="7.5" cy="8" fill="#F2C94C" r="0.7" />
                            <circle cx="8.2" cy="5.8" fill="#F2C94C" r="0.7" />
                            <circle cx="9.8" cy="4.2" fill="#F2C94C" r="0.7" />
                          </svg>
                        )}
                      </span>
                      <span className="text-[13px] font-black tracking-[0.04em] text-petroleo">
                        {item.code}
                      </span>
                    </div>

                    <strong className="mt-3 block text-[17px] leading-tight font-black tracking-tight text-petroleo tabular-nums">
                      {hideBalance ? '••••••' : item.formatted}
                    </strong>
                    <span className="mt-1 block text-[11px] font-semibold text-oceano/75">
                      {item.label}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Tarjeta protagonista y moderna del Asistente ("Tu contador Nexora") */}
        <button
          className="group relative mb-4 flex min-h-[112px] w-full items-center justify-between gap-3 overflow-hidden rounded-[26px] bg-gradient-to-br from-petroleo via-oceano to-[#132a33] p-4 text-left text-white shadow-sm ring-1 ring-white/10 transition-transform hover:brightness-105 active:scale-[0.98]"
          onClick={onOpenAssistant}
          type="button"
        >
          {/* Brillo ambiental suave */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -right-6 h-32 w-32 rounded-full bg-coral/25 blur-2xl"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 left-8 h-24 w-24 rounded-full bg-menta/15 blur-2xl"
          />

          <div className="relative z-10 min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[9px] font-extrabold tracking-[0.14em] text-menta uppercase">
              <span
                className={`h-1.5 w-1.5 rounded-full bg-coral ${
                  accessibility.reducedMotion ? '' : 'animate-pulse'
                }`}
              />
              <span>En vivo</span>
            </div>
            <strong className="mt-2 block text-[15px] leading-tight font-extrabold tracking-tight text-white">
              Tu contador Nexora
            </strong>
            <p className="mt-1 text-[11px] leading-snug text-white/80">
              ¿Te llegó plata o vas a enviar? Pregúntale a tu contador
            </p>
            <span className="mt-2.5 inline-flex items-center gap-1 text-[10px] font-extrabold text-menta">
              <span>Tocar para hablar</span>
              <svg aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>

          {/* Mini-orbe animado moderno a la derecha */}
          <div aria-hidden="true" className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center">
            <span
              className={`absolute inset-0 rounded-full border border-menta/30 ${
                accessibility.reducedMotion ? '' : 'animate-ping opacity-45 [animation-duration:2.6s]'
              }`}
            />
            <span className="absolute inset-1 rounded-full border border-coral/40 bg-coral/10" />
            <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-coral via-salmon to-coral shadow-md">
              <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4" viewBox="0 0 24 24">
                <path d="M5 10v4" />
                <path d="M9 7v10" />
                <path d="M13 5v14" />
                <path d="M17 8v8" />
                <path d="M21 11v2" />
              </svg>
            </span>
          </div>
        </button>

        {/* Bolsillo familiar multipaís: crear o abrir */}
        {onCreatePocket && onOpenPocket && (
          <TarjetaBolsilloMultipais onCrear={onCreatePocket} onVer={onOpenPocket} />
        )}

        {/* Fila de 3 acciones rápidas */}
        <section aria-label="Acciones r?pidas" className="mb-4">
          <div className="mb-2 flex items-end justify-between px-0.5">
            <div>
              <p className="text-[9px] font-extrabold tracking-[0.14em] text-oceano/75 uppercase">Resuelve en un toque</p>
              <h2 className="text-sm font-extrabold tracking-tight text-petroleo">Tu dinero</h2>
            </div>
            <span className="mb-0.5 rounded-full bg-white px-2.5 py-1 text-[9px] font-bold text-oceano shadow-2xs">Acciones</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <HomeActionCard title="Transferir" description={'Env\u00eda a otro pa\u00eds'} onClick={onOpenTransfers} illustration="transfer" tone="transfer" reducedMotion={accessibility.reducedMotion} />
            <HomeActionCard title={'Protecci\u00f3n'} description="Revisa mensajes y QR" onClick={onOpenProtection} illustration="protect" tone="protect" reducedMotion={accessibility.reducedMotion} />
            <HomeActionCard title="Recibir" description="Gestiona remesas" onClick={() => setShowRemittanceModal(true)} illustration="receive" tone="receive" reducedMotion={accessibility.reducedMotion} />
          </div>

          {topUpFeedback && (
            <p className="mt-2.5 flex items-center gap-2 rounded-2xl bg-menta/75 px-3 py-2 text-[11px] font-bold text-petroleo" role="status">
              <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-oceano" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{topUpFeedback}</span>
            </p>
          )}
        </section>

        <section aria-label="Aprender y planear" className="mb-4">
          <div className="mb-2 flex items-end justify-between px-0.5">
            <div>
              <p className="text-[9px] font-extrabold tracking-[0.14em] text-oceano/75 uppercase">Crece con confianza</p>
              <h2 className="text-sm font-extrabold tracking-tight text-petroleo">Aprende y planea</h2>
            </div>
            <span aria-hidden="true" className="mb-0.5 h-1.5 w-10 rounded-full bg-gradient-to-r from-[#37BBA8] to-[#E65D3D]" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <HomeActionCard title="Invertir" description="Explora escenarios" onClick={onOpenInvestments} illustration="invest" tone="invest" reducedMotion={accessibility.reducedMotion} />
            <HomeActionCard title="Simulador" description="Prueba sin riesgo" onClick={onOpenSimulator} illustration="simulate" tone="simulate" reducedMotion={accessibility.reducedMotion} />
            <HomeActionCard title="Academia" description="Aprende a tu ritmo" onClick={onOpenAcademy} illustration="learn" tone="learn" reducedMotion={accessibility.reducedMotion} />
          </div>
        </section>

        {/* Lista inferior minimalista: Passport + Movimientos + Seguridad y Anti-Estafas */}
        <section aria-label="Resumen y seguridad" className="space-y-3">
          <PassportEntryCard onClick={() => setShowPassport(true)} />

          <div className="overflow-hidden rounded-[22px] border border-[#DFEAE6] bg-white shadow-[0_5px_14px_rgba(25,69,67,0.05)]">
            <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
              <span className="text-[11px] font-extrabold tracking-[0.12em] text-oceano uppercase">
                Movimientos
              </span>
              <button
                className="min-h-[36px] rounded-lg px-2 text-[11px] font-bold text-oceano transition hover:bg-marfil hover:text-petroleo"
                onClick={onOpenTransfers}
                type="button"
              >
                Nuevo envío
              </button>
            </div>

            <div className="divide-y divide-petroleo/5">
              {recentTransfers.length > 0 ? (
                recentTransfers.map((tx) => {
                  const isIncoming = tx.direction === 'in'
                  return (
                    <button
                      className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-marfil/60 active:bg-marfil"
                      key={tx.id}
                      onClick={isIncoming ? () => setShowRemittanceModal(true) : onOpenTransfers}
                      type="button"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <strong className="truncate text-xs font-bold text-petroleo">
                            {tx.recipientName}
                          </strong>
                          <span className="shrink-0 rounded-full bg-menta/70 px-2 py-0.5 text-[9px] font-bold text-petroleo">
                            {isIncoming ? 'Plan activo' : 'Completada'}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-oceano/70">
                          {tx.planSummary ?? `${tx.targetCountryName} · ${tx.createdAt}`}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <strong
                          className={`block text-xs font-extrabold tabular-nums ${
                            isIncoming ? 'text-oceano' : 'text-petroleo'
                          }`}
                        >
                          {isIncoming ? '+' : '-'}
                          {formatMoney(tx.totalDebit, tx.sourceCurrency as TransferCurrency)}
                        </strong>
                        <span className="mt-0.5 block text-[10px] font-medium text-oceano/70 tabular-nums">
                          {formatMoney(tx.recipientAmount, tx.targetCurrency as TransferCurrency)}
                        </span>
                      </div>
                    </button>
                  )
                })
              ) : (
                <>
                  <div className="flex min-h-[62px] items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <strong className="truncate text-xs font-bold text-petroleo">
                          Saldo inicial de prueba
                        </strong>
                        <span className="shrink-0 rounded-full bg-menta/70 px-2 py-0.5 text-[9px] font-bold text-petroleo">
                          Simulado
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-oceano/70">
                        Billetera activa · {primaryCurrency}
                      </p>
                    </div>
                    <strong className="shrink-0 text-xs font-extrabold text-petroleo tabular-nums">
                      {hideBalance ? '••••••' : `+${formattedPrimaryBalance}`}
                    </strong>
                  </div>

                  <button
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-marfil/60"
                    onClick={onOpenTransfers}
                    type="button"
                  >
                    <span className="text-xs font-semibold text-oceano">
                      Haz tu primer envío internacional
                    </span>
                    <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-oceano/60" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                      <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>

          <button
            className="flex min-h-[64px] w-full items-center gap-3 rounded-[22px] border border-[#DFEAE6] bg-white p-4 text-left shadow-[0_5px_14px_rgba(25,69,67,0.05)] transition-transform hover:border-oceano/25 active:scale-[0.98]"
            onClick={onOpenProtection}
            type="button"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#DDF7EF] to-[#BDE7D9] text-[#167A70] shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_3px_8px_rgba(22,67,63,0.1)]">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.5 12.2l1.8 1.8 3.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <strong className="block text-xs font-extrabold text-petroleo">
                Seguridad y Anti-Estafas
              </strong>
              <p className="mt-0.5 truncate text-[11px] text-oceano/75">
                Analiza chats, QR y ofertas
              </p>
            </div>
            <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-oceano/60" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </section>

        {error && (
          <p className="mt-3 rounded-2xl bg-coral/12 px-3.5 py-2.5 text-xs font-bold text-coral" role="alert">
            {error}
          </p>
        )}

        <p className="mt-4 text-center text-[10px] leading-relaxed text-oceano/70">
          Prototipo en memoria · Saldos y tarjeta simulados sin dinero real.
        </p>
      </div>

      {/* Barra de navegación inferior fija dentro de la vista con botón flotante central */}
      <nav
        aria-label="Navegación principal"
        className="sticky right-0 bottom-0 left-0 z-20 border-t border-petroleo/10 bg-white/95 px-2 pt-1.5 pb-2 backdrop-blur-sm"
      >
        <div className="grid grid-cols-5 items-center">
          <button
            aria-current="page"
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-petroleo"
            onClick={() => scrollToSlide(0)}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6h-5v6H4a1 1 0 01-1-1v-9.5z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-[10px] font-extrabold">Inicio</span>
          </button>

          <button
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-oceano/75 transition hover:text-petroleo"
            onClick={onOpenTransfers}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-[10px] font-bold">Transferir</span>
          </button>

          {/* Botón central flotante elevado con halo pulsante sutil */}
          <div className="flex justify-center">
            <div className="relative -mt-6 flex items-center justify-center">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -inset-1 rounded-full bg-coral/35 ${
                  accessibility.reducedMotion ? '' : 'animate-pulse'
                }`}
              />
              <button
                aria-label="Abrir asistente de voz en vivo"
                className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-coral to-salmon text-white shadow-lg ring-4 ring-white transition hover:brightness-95 active:scale-95"
                onClick={onOpenAssistant}
                type="button"
              >
                <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.3" viewBox="0 0 24 24">
                  <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          <button
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-oceano/75 transition hover:text-petroleo"
            onClick={onOpenProtection}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-[10px] font-bold">Protección</span>
          </button>

          <button
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-oceano/75 transition hover:text-coral"
            onClick={() => signOut()}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-[10px] font-bold">Salir</span>
          </button>
        </div>
      </nav>

      {/* Bottom-Sheet Modal "Anti-Pasamanos" al recibir remesa simulada */}
      {showRemittanceModal && (
        <div
          aria-labelledby="remittance-modal-title"
          aria-modal="true"
          className="fixed inset-0 z-40 flex items-end justify-center bg-petroleo/55 backdrop-blur-[2px]"
          role="dialog"
        >
          <div className="box-border max-h-[88%] w-full max-w-full overflow-y-auto rounded-t-[28px] bg-white px-5 pt-3 pb-6 text-petroleo shadow-xl">
            <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-petroleo/15" />

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-menta/80 px-2.5 py-0.5 text-[10px] font-extrabold text-petroleo uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-oceano" />
                  Remesa entrante · Anti-Pasamanos
                </span>
                <h2 className="mt-1.5 text-lg font-extrabold tracking-tight text-petroleo" id="remittance-modal-title">
                  Te llegaron +$300 USDC
                </h2>
                <p className="text-xs font-semibold text-oceano tabular-nums">
                  Aproximadamente $1.250.000 COP · Simulado
                </p>
              </div>

              <button
                aria-label="Cerrar ventana"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-marfil text-petroleo transition hover:bg-petroleo/10"
                onClick={() => setShowRemittanceModal(false)}
                type="button"
              >
                <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.3" viewBox="0 0 24 24">
                  <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {/* Comparativa Anti-Pasamanos */}
            <div className="mt-3.5 rounded-2xl border border-coral/25 bg-coral/8 p-3.5">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-coral/15 text-coral">
                  <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.3" viewBox="0 0 24 24">
                    <path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1 text-xs">
                  <strong className="block font-extrabold text-petroleo">
                    Protege tu dinero del efecto pasamanos
                  </strong>
                  <p className="mt-0.5 leading-snug text-petroleo/85">
                    Si retiras el 100% hoy a pesos, en 6 meses pierdes aprox.{' '}
                    <strong className="text-coral tabular-nums">$112.000 COP</strong> por inflación y cambio.
                  </p>
                </div>
              </div>
            </div>

            {/* Selector de Plan Inteligente */}
            <div className="mt-4">
              <p className="mb-2 text-[10px] font-extrabold tracking-[0.12em] text-oceano uppercase">
                Elige tu Plan Inteligente
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {SMART_REMITTANCE_PLANS.map((plan) => {
                  const active = plan.id === selectedRemittancePlan.id
                  return (
                    <button
                      aria-pressed={active}
                      className={`min-h-[54px] rounded-2xl border px-2 py-2 text-center transition-transform active:scale-[0.98] ${
                        active
                          ? 'border-petroleo bg-petroleo text-white'
                          : 'border-petroleo/10 bg-marfil text-petroleo hover:border-oceano/35'
                      }`}
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      type="button"
                    >
                      <span className="block text-[11px] leading-tight font-extrabold">
                        {plan.name}
                      </span>
                      <span
                        className={`mt-0.5 block text-[9px] font-bold ${
                          active ? 'text-menta' : 'text-oceano/75'
                        }`}
                      >
                        {plan.badge}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Barra visual de distribución */}
              <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-marfil">
                <div
                  className="bg-petroleo transition-all duration-300"
                  style={{ width: `${selectedRemittancePlan.copPct}%` }}
                />
                <div
                  className="bg-oceano transition-all duration-300"
                  style={{ width: `${selectedRemittancePlan.usdcPct}%` }}
                />
                <div
                  className="bg-coral transition-all duration-300"
                  style={{ width: `${selectedRemittancePlan.longTermPct}%` }}
                />
              </div>

              {/* Desglose claro del plan */}
              <div className="mt-3 space-y-2 rounded-2xl border border-petroleo/8 bg-marfil/70 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-petroleo" />
                    <span className="truncate font-semibold text-petroleo">
                      {selectedRemittancePlan.copPct}% Gastos del mes (COP)
                    </span>
                  </div>
                  <strong className="shrink-0 font-extrabold text-petroleo tabular-nums">
                    ${Math.round((REMITTANCE_COP_DISPLAY * selectedRemittancePlan.copPct) / 100).toLocaleString('es-CO')}
                  </strong>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-oceano" />
                    <span className="truncate font-semibold text-petroleo">
                      {selectedRemittancePlan.usdcPct}% Dólares digitales (USDC +5.2% anual)
                    </span>
                  </div>
                  <strong className="shrink-0 font-extrabold text-oceano tabular-nums">
                    US${Math.round((REMITTANCE_USDC_AMOUNT * selectedRemittancePlan.usdcPct) / 100)}
                  </strong>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-coral" />
                    <span className="truncate font-semibold text-petroleo">
                      {selectedRemittancePlan.longTermPct}% Ahorro largo plazo (BTC / Oro digital)
                    </span>
                  </div>
                  <strong className="shrink-0 font-extrabold text-coral tabular-nums">
                    US${Math.round((REMITTANCE_USDC_AMOUNT * selectedRemittancePlan.longTermPct) / 100)}
                  </strong>
                </div>
              </div>
            </div>

            <button
              className="mt-4 min-h-[50px] w-full rounded-2xl bg-petroleo px-4 text-sm font-extrabold text-white shadow-xs transition-transform hover:bg-oceano active:scale-[0.98]"
              onClick={handleApplyRemittancePlan}
              type="button"
            >
              Aplicar plan y sumar a mi saldo
            </button>
            <p className="mt-2 text-center text-[10px] text-oceano/70">
              Control humano · Solo se acredita cuando tú confirmas. Datos simulados en memoria.
            </p>
          </div>
        </div>
      )}
      {typeof document !== 'undefined' && document.querySelector('.nx-modal-root') && createPortal(<>
      {pendingExit && !preferencesSaved && <div className="nx-preferences-confirm" role="dialog" aria-modal="true" aria-labelledby="pending-preferences-title"><div>
        <h2 id="pending-preferences-title">Tienes cambios sin guardar</h2><p>Guarda tus preferencias, descártalas o continúa editando.</p>
        <button onClick={() => void savePreferences()} disabled={preferencesSaving} type="button">{preferencesSaving ? 'Guardando preferencias...' : 'Guardar cambios'}</button>
        <button onClick={discardPendingChanges} type="button">Descartar cambios</button>
        <button onClick={() => setPendingExit(null)} type="button">Seguir editando</button>
      </div></div>}
      {preferencesSaved && <div className="nx-preferences-success" role="status" aria-live="polite" aria-labelledby="preferences-success-title"><div>
        <span aria-hidden="true">✓</span><small>PERSONALIZACIÓN NEXORA</small><h2 id="preferences-success-title">¡Preferencias guardadas!</h2><p>Tu experiencia Nexora se ha actualizado correctamente.</p><button onClick={continueAfterSave} type="button">Continuar</button>
      </div></div>}
      </>, document.querySelector('.nx-modal-root')!)}
    </main>
  )
}
