import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import type { ProtectionAnalysis, ProtectionMode } from '../features/protection/models'
import {
  INVOICE_OFFER_EXAMPLES,
  MESSAGE_EXAMPLES,
  QR_LINK_EXAMPLES,
  analyzeProtectionInput,
} from '../features/protection/service'
import { nexoraServices } from '../lib/nexora-services'
import { ContextualGuide, GuideHelpButton } from '../components/preferences/ContextualGuide'

export interface ProtectionViewProps {
  readonly initialMessage?: string
  readonly onBack?: () => void
  readonly onReturnToTransfer?: () => void
}

const ANALYSIS_DELAY_MS = 1000

const MESSAGE_CHIP_META: Readonly<Record<string, { readonly shortTitle: string; readonly dotClass: string }>> = {
  'family-urgency': { shortTitle: 'Urgencia familiar', dotClass: 'bg-coral' },
  'fake-investment-x3': { shortTitle: 'Inversión x3', dotClass: 'bg-coral' },
  'legit-payment': { shortTitle: 'Cobro legítimo', dotClass: 'bg-oceano' },
}

const QR_CHIP_META: Readonly<Record<string, { readonly shortTitle: string; readonly dotClass: string }>> = {
  'qr-phishing': { shortTitle: 'QR premio falso', dotClass: 'bg-coral' },
  'qr-shortener': { shortTitle: 'Link acortado', dotClass: 'bg-salmon' },
  'qr-safe-cafe': { shortTitle: 'QR verificado', dotClass: 'bg-oceano' },
}

const INVOICE_CHIP_META: Readonly<Record<string, { readonly shortTitle: string; readonly dotClass: string }>> = {
  'invoice-altered-account': { shortTitle: 'Cuenta cambiada', dotClass: 'bg-coral' },
  'offer-crypto-x3': { shortTitle: 'Oferta cripto x3', dotClass: 'bg-coral' },
  'invoice-legit-internet': { shortTitle: 'Factura regular', dotClass: 'bg-oceano' },
}

export function ProtectionView({
  initialMessage,
  onBack,
  onReturnToTransfer,
}: ProtectionViewProps) {
  const { account } = useAuth()
  const accessibility = account?.preferences.accessibility
  const reducedMotion = Boolean(accessibility?.reducedMotion)
  const textSizeClass =
    accessibility?.textSize === 'largest'
      ? 'text-[17px]'
      : accessibility?.textSize === 'large'
        ? 'text-[15.5px]'
        : 'text-[14px]'

  const [mode, setMode] = useState<ProtectionMode>('message')
  const [messageText, setMessageText] = useState<string>(initialMessage ?? '')
  const [loadedExampleId, setLoadedExampleId] = useState<string | null>(null)

  const [qrInput, setQrInput] = useState<string>('')
  const [qrScanIndex, setQrScanIndex] = useState<number>(0)
  const [isScanningQr, setIsScanningQr] = useState<boolean>(false)

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(INVOICE_OFFER_EXAMPLES[0].id)
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null)
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null)
  const [uploadedCaption, setUploadedCaption] = useState<string>('')

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false)
  const [analysis, setAnalysis] = useState<ProtectionAnalysis | null>(null)

  const analysisTimerRef = useRef<number | null>(null)
  const scanTimerRef = useRef<number | null>(null)
  const resultSectionRef = useRef<HTMLDivElement | null>(null)

  function cancelPendingAnalysis() {
    if (analysisTimerRef.current !== null) {
      window.clearTimeout(analysisTimerRef.current)
      analysisTimerRef.current = null
    }
    setIsAnalyzing(false)
  }

  useEffect(() => {
    if (initialMessage?.trim()) {
      cancelPendingAnalysis()
      setMode('message')
      setMessageText(initialMessage)
      setLoadedExampleId(null)
      setAnalysis(null)
    }
  }, [initialMessage])

  useEffect(() => {
    return () => {
      if (analysisTimerRef.current !== null) window.clearTimeout(analysisTimerRef.current)
      if (scanTimerRef.current !== null) window.clearTimeout(scanTimerRef.current)
    }
  }, [])

  const selectedInvoice =
    INVOICE_OFFER_EXAMPLES.find((item) => item.id === selectedInvoiceId) ?? INVOICE_OFFER_EXAMPLES[0]

  function scrollToResultArea() {
    window.requestAnimationFrame(() => {
      resultSectionRef.current?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      })
    })
  }

  function runOnDemandAnalysis(targetMode: ProtectionMode, payload: string) {
    if (!payload.trim()) return
    cancelPendingAnalysis()
    setAnalysis(null)
    setIsAnalyzing(true)
    scrollToResultArea()

    analysisTimerRef.current = window.setTimeout(() => {
      analysisTimerRef.current = null
      const result = analyzeProtectionInput(targetMode, payload)
      setIsAnalyzing(false)
      setAnalysis(result)
      if (account) {
        nexoraServices.passport.recordVerifiedEvent(
          account.id,
          'protection_activated',
          'protection:first-analysis',
          { mode: targetMode, riskLevel: result.riskLevel },
        )
      }
      scrollToResultArea()
    }, ANALYSIS_DELAY_MS)
  }

  function switchMode(nextMode: ProtectionMode) {
    cancelPendingAnalysis()
    setMode(nextMode)
    setLoadedExampleId(null)
    setAnalysis(null)
  }

  function handleSelectMessageExample(id: string, text: string) {
    cancelPendingAnalysis()
    setMessageText(text)
    setLoadedExampleId(id)
    setAnalysis(null)
  }

  function handleSelectQrExample(id: string, payload: string) {
    cancelPendingAnalysis()
    setQrInput(payload)
    setLoadedExampleId(id)
    setAnalysis(null)
  }

  function handleSimulateQrScan() {
    cancelPendingAnalysis()
    setAnalysis(null)
    setIsScanningQr(true)
    const sample = QR_LINK_EXAMPLES[qrScanIndex % QR_LINK_EXAMPLES.length]
    setQrScanIndex((prev) => prev + 1)
    if (scanTimerRef.current !== null) window.clearTimeout(scanTimerRef.current)
    scanTimerRef.current = window.setTimeout(() => {
      scanTimerRef.current = null
      setIsScanningQr(false)
      setQrInput(sample.payload)
      setLoadedExampleId(sample.id)
    }, 450)
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    cancelPendingAnalysis()
    setAnalysis(null)
    setLoadedExampleId(null)
    setUploadedFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedPreviewUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  function handleSelectInvoiceExample(exampleId: string) {
    cancelPendingAnalysis()
    setSelectedInvoiceId(exampleId)
    setLoadedExampleId(exampleId)
    setUploadedPreviewUrl(null)
    setUploadedFileName(null)
    setAnalysis(null)
  }

  function handleAnalyzeInvoice() {
    if (uploadedPreviewUrl) {
      const textToScan =
        uploadedCaption.trim() ||
        `Captura subida (${uploadedFileName ?? 'imagen'}): oferta o factura enviada para revisión preventiva.`
      runOnDemandAnalysis('invoice_offer', textToScan)
      return
    }
    runOnDemandAnalysis('invoice_offer', selectedInvoice.extractedText)
  }

  const riskStyles =
    analysis?.riskLevel === 'high'
      ? {
          border: 'border-coral/35',
          headerBg: 'bg-coral/8',
          badge: 'bg-coral text-white',
          barFill: 'bg-coral',
          scoreText: 'text-coral',
          label: 'Riesgo Alto',
          segmentIndex: 2,
        }
      : analysis?.riskLevel === 'medium'
        ? {
            border: 'border-amber-400/50',
            headerBg: 'bg-amber-50',
            badge: 'bg-amber-500 text-white',
            barFill: 'bg-amber-500',
            scoreText: 'text-amber-700',
            label: 'Riesgo Medio',
            segmentIndex: 1,
          }
        : {
            border: 'border-oceano/25',
            headerBg: 'bg-menta/50',
            badge: 'bg-oceano text-white',
            barFill: 'bg-emerald-600',
            scoreText: 'text-oceano',
            label: 'Riesgo Bajo',
            segmentIndex: 0,
          }

  return (
    <main className={`nx-protection-view box-border min-h-full w-full max-w-full overflow-x-hidden bg-marfil px-4 py-4 text-petroleo ${textSizeClass}`}>
      <ContextualGuide module="protection" suggestedStep={analysis ? 2 : 0} contextNote={analysis ? 'El análisis disponible debe interpretarse junto con sus señales y recomendaciones.' : `Seleccionaste analizar ${mode === 'message' ? 'un mensaje' : mode === 'qr_link' ? 'un código QR o enlace' : 'un documento'}. Nexora no actuará sobre el contenido.`} />
      {/* Header limpio */}
      <header className="mb-3.5 flex items-center justify-between gap-2">
        {onBack ? (
          <button
            aria-label="Volver"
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
            Centro de Protección
          </h1>
          <p className="mt-0.5 truncate text-[11px] font-medium text-oceano/75">
            Escudo Anti-Estafas Nexora
          </p>
        </div>

        <GuideHelpButton module="protection" />
      </header>

      {/* 1. Hero compacto "Centro de Protección" */}
      <section className="relative mb-3.5 overflow-hidden rounded-2xl bg-gradient-to-br from-petroleo via-oceano to-[#132a33] p-4 text-white shadow-sm ring-1 ring-white/10">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 -right-6 h-28 w-28 rounded-full bg-menta/20 blur-2xl"
        />

        <div className="relative flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-menta">
              <span
                className={`h-1.5 w-1.5 rounded-full bg-menta ${
                  reducedMotion ? '' : 'animate-pulse'
                }`}
              />
              Escudo activo · Simulado
            </span>
            <h2 className="mt-1.5 text-[15px] leading-tight font-extrabold tracking-tight text-white">
              Verifica antes de enviar
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-white/80">
              Detecta engaños en chats, QR y facturas.
            </p>
          </div>

          {/* Escudo SVG dentro de círculo luminoso con anillos concéntricos suaves */}
          <div aria-hidden="true" className="relative flex h-14 w-14 shrink-0 items-center justify-center">
            <span className="absolute inset-0 rounded-full border border-menta/25" />
            <span className="absolute inset-1.5 rounded-full border border-menta/40 bg-menta/10" />
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-menta">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.5 12.2l1.8 1.8 3.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
        </div>

        {onReturnToTransfer && (
          <button
            className="relative mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/14 px-3 text-[11px] font-bold text-menta transition hover:bg-white/22"
            onClick={onReturnToTransfer}
            type="button"
          >
            <svg aria-hidden="true" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Volver a mi borrador de transferencia</span>
          </button>
        )}
      </section>

      {/* 2. Pestañas modernas con íconos SVG */}
      <div
        aria-label="Modo de análisis"
        className="mb-3.5 grid grid-cols-3 gap-1 rounded-2xl bg-petroleo/5 p-1"
        role="tablist"
      >
        {(
          [
            {
              id: 'message',
              label: 'Mensaje',
              icon: (
                <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ),
            },
            {
              id: 'qr_link',
              label: 'QR / Enlace',
              icon: (
                <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <rect height="6" rx="1" width="6" x="3" y="3" />
                  <rect height="6" rx="1" width="6" x="15" y="3" />
                  <rect height="6" rx="1" width="6" x="3" y="15" />
                  <path d="M15 15h2v2h-2zM19 15h2v2h-2zM15 19h6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ),
            },
            {
              id: 'invoice_offer',
              label: 'Factura',
              icon: (
                <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M14 2v6h6M8 13h8M8 17h5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ),
            },
          ] as const
        ).map((tab) => {
          const active = mode === tab.id
          return (
            <button
              aria-selected={active}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition ${
                active
                  ? 'bg-white text-petroleo shadow-xs'
                  : 'text-oceano hover:text-petroleo'
              }`}
              key={tab.id}
              onClick={() => switchMode(tab.id)}
              role="tab"
              type="button"
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* 3. Carrusel horizontal de ejemplos rápidos + 4. Área protagonista (visible sin scroll) */}
      {mode === 'message' && (
        <section className="mb-4 space-y-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2 pr-1">
              <span className="text-[10px] font-extrabold tracking-[0.12em] text-oceano uppercase">
                Ejemplos rápidos
              </span>
              <span className="shrink-0 text-[10px] text-oceano/70">Toca para cargar</span>
            </div>
            <div className="flex w-full max-w-full justify-start gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {MESSAGE_EXAMPLES.map((example) => {
                const isLoaded = loadedExampleId === example.id
                const meta = MESSAGE_CHIP_META[example.id] ?? {
                  shortTitle: example.label,
                  dotClass: 'bg-oceano',
                }
                return (
                  <button
                    aria-pressed={isLoaded}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold transition ${
                      isLoaded
                        ? 'border-petroleo bg-petroleo text-white shadow-2xs'
                        : 'border-petroleo/10 bg-white text-petroleo hover:border-oceano/35'
                    }`}
                    key={example.id}
                    onClick={() => handleSelectMessageExample(example.id, example.text)}
                    type="button"
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${isLoaded ? 'bg-menta' : meta.dotClass}`} />
                    <span className="whitespace-nowrap">{meta.shortTitle}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Contenedor protagonista estilo mensaje recibido */}
          <div className="rounded-2xl border border-petroleo/10 bg-white p-3.5 shadow-xs">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-marfil text-oceano">
                  <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="text-xs font-extrabold text-petroleo">Mensaje recibido</span>
              </div>

              {messageText && (
                <button
                  className="min-h-[34px] rounded-lg px-2 text-[11px] font-bold text-oceano transition hover:bg-marfil hover:text-coral"
                  onClick={() => {
                    cancelPendingAnalysis()
                    setMessageText('')
                    setLoadedExampleId(null)
                    setAnalysis(null)
                  }}
                  type="button"
                >
                  Limpiar
                </button>
              )}
            </div>

            <textarea
              aria-label="Texto del mensaje recibido"
              className="box-border min-h-[104px] w-full min-w-0 resize-none rounded-2xl rounded-tl-md border border-petroleo/10 bg-marfil/80 p-3 text-xs leading-relaxed text-petroleo outline-none transition focus:border-oceano focus:bg-white"
              onChange={(e) => {
                setMessageText(e.target.value)
                setLoadedExampleId(null)
              }}
              placeholder="Pega aquí un mensaje de WhatsApp o SMS, o elige un ejemplo arriba..."
              value={messageText}
            />

            <button
              className={`mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-all ${
                !messageText.trim() || isAnalyzing
                  ? 'cursor-not-allowed bg-petroleo/15 text-petroleo/45'
                  : 'bg-petroleo text-white shadow-xs hover:bg-oceano active:scale-[0.98]'
              }`}
              disabled={!messageText.trim() || isAnalyzing}
              onClick={() => runOnDemandAnalysis('message', messageText)}
              type="button"
            >
              <svg
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 ${
                  !messageText.trim() || isAnalyzing ? 'text-petroleo/45' : 'text-menta'
                }`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.5 12.2l1.8 1.8 3.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{isAnalyzing ? 'Analizando...' : 'Analizar mensaje'}</span>
            </button>
          </div>
        </section>
      )}

      {mode === 'qr_link' && (
        <section className="mb-4 space-y-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2 pr-1">
              <span className="text-[10px] font-extrabold tracking-[0.12em] text-oceano uppercase">
                Ejemplos de QR y enlaces
              </span>
              <span className="shrink-0 text-[10px] text-oceano/70">Toca para cargar</span>
            </div>
            <div className="flex w-full max-w-full justify-start gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {QR_LINK_EXAMPLES.map((item) => {
                const isLoaded = loadedExampleId === item.id
                const meta = QR_CHIP_META[item.id] ?? {
                  shortTitle: item.label,
                  dotClass: 'bg-oceano',
                }
                return (
                  <button
                    aria-pressed={isLoaded}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold transition ${
                      isLoaded
                        ? 'border-petroleo bg-petroleo text-white shadow-2xs'
                        : 'border-petroleo/10 bg-white text-petroleo hover:border-oceano/35'
                    }`}
                    key={item.id}
                    onClick={() => handleSelectQrExample(item.id, item.payload)}
                    type="button"
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${isLoaded ? 'bg-menta' : meta.dotClass}`} />
                    <span className="whitespace-nowrap">{meta.shortTitle}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-petroleo/10 bg-white p-3.5 shadow-xs">
            {/* Visor de escáner real con 4 esquinas de enfoque en SVG */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-petroleo via-oceano to-[#132a33] p-4 text-center text-white">
              <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
                {/* 4 esquinas de enfoque SVG */}
                <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full text-menta" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3" viewBox="0 0 112 112">
                  <path d="M6 26V12a6 6 0 016-6h14" />
                  <path d="M86 6h14a6 6 0 016 6v14" />
                  <path d="M106 86v14a6 6 0 01-6 6H86" />
                  <path d="M26 106H12a6 6 0 01-6-6V86" />
                </svg>

                {/* Línea de escaneo sutil */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-4 top-1/2 h-0.5 rounded-full bg-coral/90 ${
                    isScanningQr && !reducedMotion ? 'animate-ping' : 'opacity-70'
                  }`}
                />

                <svg aria-hidden="true" className="h-12 w-12 text-white/85" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24">
                  <rect height="6" rx="1" width="6" x="3" y="3" />
                  <rect height="6" rx="1" width="6" x="15" y="3" />
                  <rect height="6" rx="1" width="6" x="3" y="15" />
                  <path d="M15 15h2v2h-2zM19 15h2v2h-2zM15 19h6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              <button
                className="mt-3 min-h-[44px] w-full rounded-xl bg-white/14 px-4 text-xs font-extrabold text-menta transition hover:bg-white/22"
                disabled={isScanningQr}
                onClick={handleSimulateQrScan}
                type="button"
              >
                {isScanningQr ? 'Leyendo código QR...' : 'Simular escaneo de QR'}
              </button>
            </div>

            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-petroleo" htmlFor="protection-qr-input">
                  Enlace o contenido del QR
                </label>
                {qrInput && (
                  <button
                    className="text-[11px] font-bold text-oceano hover:text-coral"
                    onClick={() => {
                      cancelPendingAnalysis()
                      setQrInput('')
                      setLoadedExampleId(null)
                      setAnalysis(null)
                    }}
                    type="button"
                  >
                    Limpiar
                  </button>
                )}
              </div>
              <input
                className="box-border min-h-[46px] w-full min-w-0 rounded-2xl border border-petroleo/12 bg-marfil/80 px-3.5 text-xs text-petroleo outline-none transition focus:border-oceano focus:bg-white"
                id="protection-qr-input"
                onChange={(e) => {
                  setQrInput(e.target.value)
                  setLoadedExampleId(null)
                }}
                placeholder="https://... o nexora://pay?..."
                type="text"
                value={qrInput}
              />
            </div>

            <button
              className={`mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-all ${
                !qrInput.trim() || isAnalyzing
                  ? 'cursor-not-allowed bg-petroleo/15 text-petroleo/45'
                  : 'bg-petroleo text-white shadow-xs hover:bg-oceano active:scale-[0.98]'
              }`}
              disabled={!qrInput.trim() || isAnalyzing}
              onClick={() => runOnDemandAnalysis('qr_link', qrInput)}
              type="button"
            >
              <svg
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 ${
                  !qrInput.trim() || isAnalyzing ? 'text-petroleo/45' : 'text-menta'
                }`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <path d="M4 7V5a1 1 0 011-1h2M20 7V5a1 1 0 00-1-1h-2M4 17v2a1 1 0 001 1h2M20 17v2a1 1 0 01-1 1h-2M7 12h10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{isAnalyzing ? 'Analizando...' : 'Analizar enlace o QR'}</span>
            </button>
          </div>
        </section>
      )}

      {mode === 'invoice_offer' && (
        <section className="mb-4 space-y-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2 pr-1">
              <span className="text-[10px] font-extrabold tracking-[0.12em] text-oceano uppercase">
                Documentos de prueba
              </span>
              <span className="shrink-0 text-[10px] text-oceano/70">Toca para cargar</span>
            </div>
            <div className="flex w-full max-w-full justify-start gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {INVOICE_OFFER_EXAMPLES.map((doc) => {
                const active = !uploadedPreviewUrl && selectedInvoiceId === doc.id
                const meta = INVOICE_CHIP_META[doc.id] ?? {
                  shortTitle: doc.badge,
                  dotClass: 'bg-oceano',
                }
                return (
                  <button
                    aria-pressed={active}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold transition ${
                      active
                        ? 'border-petroleo bg-petroleo text-white shadow-2xs'
                        : 'border-petroleo/10 bg-white text-petroleo hover:border-oceano/35'
                    }`}
                    key={doc.id}
                    onClick={() => handleSelectInvoiceExample(doc.id)}
                    type="button"
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${active ? 'bg-menta' : meta.dotClass}`} />
                    <span className="whitespace-nowrap">{meta.shortTitle}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-petroleo/10 bg-white p-3.5 shadow-xs">
            {/* Zona de carga estilizada con borde punteado suave */}
            <label className="box-border flex min-h-[52px] w-full min-w-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-oceano/35 bg-marfil/70 px-3 py-2.5 text-xs font-bold text-oceano transition hover:border-petroleo hover:bg-menta/25">
              <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="truncate">
                {uploadedFileName ? `Cambiar captura (${uploadedFileName})` : 'Subir captura local (opcional)'}
              </span>
              <input accept="image/*" className="sr-only" onChange={handleFileChange} type="file" />
            </label>

            {/* Tarjeta compacta de vista previa */}
            <div className="mt-3 rounded-2xl border border-petroleo/10 bg-marfil/80 p-3">
              {uploadedPreviewUrl ? (
                <div className="space-y-2">
                  <img
                    alt="Vista previa de captura subida"
                    className="max-h-36 w-full rounded-xl border border-petroleo/10 object-cover"
                    src={uploadedPreviewUrl}
                  />
                  <input
                    className="box-border min-h-[44px] w-full min-w-0 rounded-xl border border-petroleo/12 bg-white px-3 text-xs text-petroleo outline-none focus:border-oceano"
                    onChange={(e) => setUploadedCaption(e.target.value)}
                    placeholder="Opcional: escribe qué dice la captura..."
                    type="text"
                    value={uploadedCaption}
                  />
                </div>
              ) : (
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-petroleo">
                        {selectedInvoice.documentTitle}
                      </p>
                      <p className="truncate text-[10px] text-oceano/80">{selectedInvoice.issuer}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-petroleo">
                      {selectedInvoice.amountText}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-3 rounded-xl bg-white p-2.5 text-[11px] leading-snug text-petroleo/85">
                    “{selectedInvoice.extractedText}”
                  </p>
                </div>
              )}
            </div>

            <button
              className={`mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-all ${
                isAnalyzing
                  ? 'cursor-not-allowed bg-petroleo/15 text-petroleo/45'
                  : 'bg-petroleo text-white shadow-xs hover:bg-oceano active:scale-[0.98]'
              }`}
              disabled={isAnalyzing}
              onClick={handleAnalyzeInvoice}
              type="button"
            >
              <svg
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 ${isAnalyzing ? 'text-petroleo/45' : 'text-menta'}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.5 12.2l1.8 1.8 3.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{isAnalyzing ? 'Analizando...' : 'Analizar documento'}</span>
            </button>
          </div>
        </section>
      )}

      {/* 5. Skeleton Loader y Tarjeta de Veredicto nivel pro */}
      <div ref={resultSectionRef}>
        {isAnalyzing && (
          <section
            aria-busy="true"
            aria-live="polite"
            className="mb-4 rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs"
          >
            <div className="mb-3 flex items-center gap-2 text-xs font-bold text-oceano">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-coral" />
              <span>Analizando señales de riesgo...</span>
            </div>

            <div className="animate-pulse space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-6 w-28 rounded-full bg-menta/70" />
                <div className="h-4 w-20 rounded-full bg-marfil" />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div className="h-2 rounded-full bg-marfil" />
                <div className="h-2 rounded-full bg-marfil" />
                <div className="h-2 rounded-full bg-marfil" />
              </div>
              <div className="space-y-1.5 pt-1">
                <div className="h-4 w-3/4 rounded-lg bg-petroleo/12" />
                <div className="h-3 w-full rounded-lg bg-marfil" />
                <div className="h-3 w-5/6 rounded-lg bg-marfil" />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <div className="h-7 w-28 rounded-full bg-marfil" />
                <div className="h-7 w-32 rounded-full bg-marfil" />
              </div>
              <div className="rounded-2xl bg-menta/30 p-3.5">
                <div className="h-3 w-36 rounded-md bg-oceano/20" />
                <div className="mt-2.5 space-y-2">
                  <div className="h-3 w-full rounded-md bg-white/80" />
                  <div className="h-3 w-4/5 rounded-md bg-white/80" />
                </div>
              </div>
            </div>
          </section>
        )}

        {!isAnalyzing && analysis && (
          <section
            aria-live="polite"
            className={`mb-4 overflow-hidden rounded-2xl border-2 bg-white shadow-xs ${riskStyles.border}`}
          >
            {/* Cabecera del veredicto con barra visual de 3 niveles */}
            <div className={`px-4 py-3.5 ${riskStyles.headerBg}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${riskStyles.badge}`}>
                  {riskStyles.label}
                </span>
                <span className={`text-xs font-extrabold tabular-nums ${riskStyles.scoreText}`}>
                  Nivel {analysis.riskScore}/100
                </span>
              </div>

              {/* Barra visual de nivel de riesgo (Bajo / Medio / Alto) */}
              <div className="mt-3">
                <div className="grid grid-cols-3 gap-1.5">
                  <div
                    className={`h-2 rounded-full transition-colors ${
                      riskStyles.segmentIndex === 0 ? 'bg-emerald-600' : 'bg-petroleo/12'
                    }`}
                  />
                  <div
                    className={`h-2 rounded-full transition-colors ${
                      riskStyles.segmentIndex === 1 ? 'bg-amber-500' : 'bg-petroleo/12'
                    }`}
                  />
                  <div
                    className={`h-2 rounded-full transition-colors ${
                      riskStyles.segmentIndex === 2 ? 'bg-coral' : 'bg-petroleo/12'
                    }`}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[9px] font-bold text-oceano/75 uppercase">
                  <span>Bajo</span>
                  <span>Medio</span>
                  <span>Alto</span>
                </div>
              </div>

              <h3 className="mt-2.5 text-sm font-extrabold text-petroleo">{analysis.headline}</h3>
              <p className="mt-1 text-xs leading-relaxed text-petroleo/85">{analysis.plainExplanation}</p>
            </div>

            <div className="p-4">
              {/* Tácticas detectadas como chips compactos */}
              {analysis.tactics.length > 0 && (
                <div>
                  <p className="mb-2 text-[10px] font-extrabold tracking-[0.12em] text-oceano uppercase">
                    Tácticas detectadas
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.tactics.map((tactic) => (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                          tactic.severity === 'danger'
                            ? 'border-coral/25 bg-coral/10 text-petroleo'
                            : tactic.severity === 'warning'
                              ? 'border-amber-400/40 bg-amber-50 text-petroleo'
                              : 'border-oceano/20 bg-menta/55 text-petroleo'
                        }`}
                        key={tactic.id}
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            tactic.severity === 'danger'
                              ? 'bg-coral'
                              : tactic.severity === 'warning'
                                ? 'bg-amber-500'
                                : 'bg-oceano'
                          }`}
                        />
                        <span>{tactic.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Lista numerada limpia de "Qué hacer ahora" */}
              <div className="mt-3.5 rounded-2xl bg-marfil p-3.5">
                <p className="mb-2.5 text-[10px] font-extrabold tracking-[0.12em] text-oceano uppercase">
                  Qué hacer ahora
                </p>
                <ol className="space-y-2">
                  {analysis.recommendedActions.map((action, index) => (
                    <li className="flex items-start gap-2.5 text-xs text-petroleo" key={action}>
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-petroleo text-[10px] font-extrabold text-white">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">{action}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>
        )}
      </div>

      <p className="pb-4 text-center text-[11px] leading-relaxed text-oceano/75">
        Análisis heurístico simulado en tu dispositivo. No envía tus datos a servidores externos ni
        reemplaza una verificación oficial.
      </p>
    </main>
  )
}
