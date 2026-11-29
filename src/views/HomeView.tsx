import { useEffect, useMemo, useRef, useState } from 'react'
import type { Account, Wallet } from '../features/auth/models'
import type { TransferCurrency } from '../features/transfers/models'
import { formatMoney } from '../features/transfers/service'
import { useAuth } from '../context/AuthContext'
import { nexoraServices } from '../lib/nexora-services'
import { getErrorMessage } from '../utils/errors'
import { PassportView } from './PassportView'

interface HomeViewProps {
  readonly account: Account
  readonly onLogout: () => void
  readonly onOpenTransfers?: () => void
  readonly onOpenProtection?: () => void
  readonly onOpenAssistant?: () => void
}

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
}: HomeViewProps) {
  const { logout } = useAuth()
  const [wallet, setWallet] = useState<Wallet | null>(() =>
    nexoraServices.wallet.getPrimaryWallet(account.id),
  )
  const [hideBalance, setHideBalance] = useState<boolean>(false)
  const [showCardNumber, setShowCardNumber] = useState<boolean>(true)
  const [activeSlide, setActiveSlide] = useState<0 | 1>(0)
  const [topUpFeedback, setTopUpFeedback] = useState<string | null>(null)
  const [openDrawer, setOpenDrawer] = useState<'none' | 'notifications' | 'profile'>('none')
  const [error, setError] = useState<string | null>(null)
  const [showPassport, setShowPassport] = useState(false)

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

  const latestTransfer = nexoraServices.wallet.getLatestTransfer(account.id)
  const transfersCount = nexoraServices.wallet.getTransferHistory(account.id).length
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

  function handleQuickTopUp() {
    setError(null)
    try {
      const updated = nexoraServices.wallet.topUpTestBalance(account.id)
      setWallet(updated)
      setTopUpFeedback('Saldo de prueba recargado al instante.')
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current)
      feedbackTimerRef.current = window.setTimeout(() => {
        setTopUpFeedback(null)
      }, 2800)
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo recargar el saldo de prueba.'))
    }
  }

  function signOut() {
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
    <main className={`relative flex min-h-full w-full max-w-full flex-col bg-marfil text-petroleo ${textSizeClass}`}>
      {/* Contenido principal con espacio inferior reservado para la barra fija */}
      <div className="flex-1 px-4 pt-4 pb-24">
        {/* Header superior */}
        <header className="mb-4 flex items-center justify-between gap-2">
          <div>
            <span className="text-[22px] leading-none font-extrabold tracking-tight text-petroleo">
              Nexora<span className="text-coral">.</span>
            </span>
            <p className="mt-0.5 text-[11px] font-medium text-oceano/80">
              Hola, {account.firstName}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              aria-label="Notificaciones"
              aria-expanded={openDrawer === 'notifications'}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-petroleo/10 bg-white text-petroleo shadow-2xs transition hover:bg-menta/35 active:scale-[0.97]"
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
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-petroleo/10 bg-white text-petroleo shadow-2xs transition hover:bg-menta/35 active:scale-[0.97]"
              onClick={() => setOpenDrawer((prev) => (prev === 'profile' ? 'none' : 'profile'))}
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
              className="mt-3 min-h-[44px] w-full rounded-2xl border border-coral/30 bg-coral/8 text-xs font-extrabold text-coral transition hover:bg-coral/15"
              onClick={signOut}
              type="button"
            >
              Cerrar sesión
            </button>
          </section>
        )}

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
                  <svg aria-hidden="true" className="h-5 w-5 text-white/90" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="M8.5 16.5a5 5 0 010-9M12 19a8.5 8.5 0 010-14M15.5 21.5a12 12 0 010-19" strokeLinecap="round" />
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
                  className="min-w-[138px] shrink-0 overflow-hidden rounded-2xl border border-petroleo/10 bg-white shadow-xs"
                  key={item.code}
                >
                  <div aria-hidden="true" className={`h-[3px] w-full ${topStripe}`} />
                  <div className="px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-4 w-6 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10">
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
                      <span className="text-xs font-extrabold tracking-wide text-petroleo">
                        {item.code}
                      </span>
                    </div>

                    <strong className="mt-2.5 block text-[14px] leading-tight font-extrabold text-petroleo tabular-nums">
                      {hideBalance ? '••••••' : item.formatted}
                    </strong>
                    <span className="mt-0.5 block text-[10px] font-medium text-oceano/65">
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
          className="group relative mb-4 flex min-h-[112px] w-full items-center justify-between gap-3 overflow-hidden rounded-[26px] bg-gradient-to-br from-petroleo via-oceano to-[#132a33] p-4 text-left text-white shadow-sm ring-1 ring-white/10 transition hover:brightness-105 active:scale-[0.99]"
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

        {/* Fila de 3 acciones rápidas */}
        <section aria-label="Acciones rápidas" className="mb-4">
          <div className="grid grid-cols-3 gap-2.5">
            <button
              className="flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-petroleo px-2 py-3 text-white shadow-xs transition hover:bg-oceano active:scale-[0.98]"
              onClick={onOpenTransfers}
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-[11px] font-extrabold">Transferir</span>
            </button>

            <button
              className="flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-petroleo/10 bg-white px-2 py-3 text-petroleo shadow-2xs transition hover:bg-menta/30 active:scale-[0.98]"
              onClick={onOpenProtection}
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5 text-oceano" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.5 12.2l1.8 1.8 3.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-[11px] font-extrabold">Protección</span>
            </button>

            <button
              className="flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-petroleo/10 bg-white px-2 py-3 text-petroleo shadow-2xs transition hover:bg-menta/30 active:scale-[0.98]"
              onClick={handleQuickTopUp}
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5 text-coral" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
              <span className="text-[11px] font-extrabold">Recargar</span>
            </button>
          </div>

          {topUpFeedback && (
            <p
              className="mt-2.5 flex items-center gap-2 rounded-2xl bg-menta/75 px-3 py-2 text-[11px] font-bold text-petroleo"
              role="status"
            >
              <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-oceano" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{topUpFeedback}</span>
            </p>
          )}
        </section>

        {/* Lista inferior limpia: Passport + Movimientos + Seguridad y Anti-Estafas */}
        <section aria-label="Resumen y seguridad" className="space-y-2.5">
          <button
            className="flex min-h-[68px] w-full items-center gap-3 rounded-3xl border border-petroleo/10 bg-white p-3.5 text-left shadow-2xs transition hover:border-coral/30 active:scale-[0.99]"
            onClick={() => setShowPassport(true)}
            type="button"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-petroleo text-menta">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2V3z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8 3v18M11 8h5M11 12h5" strokeLinecap="round" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-xs font-extrabold text-petroleo">Pasaporte financiero</strong>
                <span className="shrink-0 rounded-full bg-menta px-2 py-0.5 text-[9px] font-extrabold text-petroleo">
                  {passport ? 'Activo' : 'Pendiente'}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-oceano/80">
                Sellos, misiones y conexiones internacionales
              </p>
            </div>
            <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-coral" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            className="flex min-h-[68px] w-full items-center gap-3 rounded-3xl border border-petroleo/10 bg-white p-3.5 text-left shadow-2xs transition hover:border-petroleo/25 active:scale-[0.99]"
            onClick={onOpenTransfers}
            type="button"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-coral/12 text-coral">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <path d="M7 17L17 7M8 7h9v9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-xs font-extrabold text-petroleo">Movimientos</strong>
                {latestTransfer && (
                  <span className="shrink-0 text-xs font-extrabold text-coral tabular-nums">
                    -{formatMoney(latestTransfer.totalDebit, latestTransfer.sourceCurrency as TransferCurrency)}
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] text-oceano/80">
                {latestTransfer
                  ? `Último envío a ${latestTransfer.recipientName} (${transfersCount})`
                  : 'Sin envíos todavía · Saldo inicial listo para probar'}
              </p>
            </div>
            <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-oceano/70" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            className="flex min-h-[68px] w-full items-center gap-3 rounded-3xl border border-petroleo/10 bg-white p-3.5 text-left shadow-2xs transition hover:border-oceano/30 active:scale-[0.99]"
            onClick={onOpenProtection}
            type="button"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-menta text-petroleo">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.5 12.2l1.8 1.8 3.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <strong className="block text-xs font-extrabold text-petroleo">
                Seguridad y Anti-Estafas
              </strong>
              <p className="mt-0.5 truncate text-[11px] text-oceano/80">
                Analiza chats, QR y ofertas
              </p>
            </div>
            <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-oceano/70" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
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
            onClick={signOut}
            type="button"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-[10px] font-bold">Salir</span>
          </button>
        </div>
      </nav>
    </main>
  )
}
