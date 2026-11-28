import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import type { ProtectionAnalysis, ProtectionMode } from '../features/protection/models'
import {
  INVOICE_OFFER_EXAMPLES,
  MESSAGE_EXAMPLES,
  QR_LINK_EXAMPLES,
  analyzeProtectionInput,
} from '../features/protection/service'

export interface ProtectionViewProps {
  readonly initialMessage?: string
  readonly onBack?: () => void
  readonly onReturnToTransfer?: () => void
}

const ANALYSIS_DELAY_MS = 1000

export function ProtectionView({
  initialMessage,
  onBack,
  onReturnToTransfer,
}: ProtectionViewProps) {
  const { account } = useAuth()
  const accessibility = account?.preferences.accessibility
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
        behavior: accessibility?.reducedMotion ? 'auto' : 'smooth',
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
          container: 'border-coral/40 bg-white',
          headerBg: 'bg-coral/10',
          badge: 'bg-coral text-white',
          bar: 'bg-coral',
          scoreColor: 'text-coral',
          label: 'Riesgo Alto',
        }
      : analysis?.riskLevel === 'medium'
        ? {
            container: 'border-salmon/80 bg-white',
            headerBg: 'bg-salmon/20',
            badge: 'bg-salmon text-petroleo',
            bar: 'bg-salmon',
            scoreColor: 'text-petroleo',
            label: 'Riesgo Medio',
          }
        : {
            container: 'border-oceano/25 bg-white',
            headerBg: 'bg-menta/55',
            badge: 'bg-oceano text-white',
            bar: 'bg-oceano',
            scoreColor: 'text-oceano',
            label: 'Riesgo Bajo',
          }

  return (
    <main className={`box-border min-h-full w-full max-w-full overflow-x-hidden bg-marfil px-4 py-4 text-petroleo ${textSizeClass}`}>
      {/* Header limpio */}
      <header className="mb-4 flex items-center justify-between gap-2">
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
            Escudo Anti-Estafas
          </h1>
          <p className="mt-0.5 truncate text-[11px] font-medium text-oceano/75">
            Protección financiera preventiva
          </p>
        </div>

        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-oceano shadow-2xs ring-1 ring-petroleo/10">
          <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
            <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9.5 12.2l1.8 1.8 3.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </header>

      {/* Banner superior nivel HomeView */}
      <section className="relative mb-4 overflow-hidden rounded-[24px] bg-gradient-to-br from-petroleo via-oceano to-[#132a33] p-4 text-white shadow-sm ring-1 ring-white/10">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 -right-6 h-28 w-28 rounded-full bg-menta/20 blur-2xl"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[9px] font-extrabold tracking-[0.14em] text-menta uppercase">
              <span
                className={`h-1.5 w-1.5 rounded-full bg-menta ${
                  accessibility?.reducedMotion ? '' : 'animate-pulse'
                }`}
              />
              <span>Antivirus IA · Simulado</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-white/90">
              Antes de pagar o responder bajo presión, carga un mensaje, QR o factura y pulsa analizar
              para ver alertas claras.
            </p>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/12 text-menta ring-1 ring-white/15">
            <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M9.5 12.2l1.8 1.8 3.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        {onReturnToTransfer && (
          <button
            className="relative mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white/14 px-3 text-xs font-bold text-menta transition hover:bg-white/22"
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

      {/* Segmented Control estilizado */}
      <div
        aria-label="Modo de análisis"
        className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-petroleo/10 bg-white p-1 shadow-2xs"
        role="tablist"
      >
        {(
          [
            { id: 'message', label: 'Mensaje' },
            { id: 'qr_link', label: 'QR / Enlace' },
            { id: 'invoice_offer', label: 'Factura' },
          ] as const
        ).map((tab) => {
          const active = mode === tab.id
          return (
            <button
              aria-selected={active}
              className={`min-h-[44px] rounded-xl px-2 text-xs font-extrabold transition ${
                active
                  ? 'bg-petroleo text-white shadow-xs'
                  : 'bg-transparent text-oceano hover:bg-marfil hover:text-petroleo'
              }`}
              key={tab.id}
              onClick={() => switchMode(tab.id)}
              role="tab"
              type="button"
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* MODO A: Mensaje WhatsApp / SMS */}
      {mode === 'message' && (
        <section className="mb-4 rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
          <h2 className="text-[11px] font-extrabold tracking-[0.12em] text-oceano uppercase">
            Mensaje de WhatsApp o SMS
          </h2>
          <p className="mt-1 text-[11px] leading-snug text-oceano/80">
            Carga uno de los 3 casos de ejemplo o pega tu mensaje y presiona «Analizar mensaje».
          </p>

          <div className="mt-3 grid gap-2">
            {MESSAGE_EXAMPLES.map((example) => {
              const isLoaded = loadedExampleId === example.id
              return (
                <button
                  className={`box-border flex min-h-[52px] w-full min-w-0 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    isLoaded
                      ? 'border-petroleo bg-menta/35 shadow-2xs'
                      : 'border-petroleo/10 bg-marfil/75 hover:border-oceano/35'
                  }`}
                  key={example.id}
                  onClick={() => handleSelectMessageExample(example.id, example.text)}
                  type="button"
                >
                  <div className="min-w-0 flex-1 text-left">
                    <span className="block text-xs leading-snug font-extrabold text-petroleo">
                      {example.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-oceano/80">
                      {example.channel}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold whitespace-nowrap ${
                      isLoaded ? 'bg-petroleo text-white' : 'bg-white text-oceano ring-1 ring-petroleo/10'
                    }`}
                  >
                    {isLoaded ? 'Cargado' : 'Probar'}
                  </span>
                </button>
              )
            })}
          </div>

          <label className="mt-3.5 block w-full min-w-0">
            <span className="mb-1.5 block text-[11px] font-bold text-petroleo">
              Texto del mensaje recibido
            </span>
            <textarea
              className="box-border min-h-[108px] w-full min-w-0 resize-none rounded-2xl border border-petroleo/12 bg-marfil/75 p-3.5 text-xs leading-relaxed text-petroleo outline-none transition focus:border-petroleo focus:bg-white"
              onChange={(e) => {
                setMessageText(e.target.value)
                setLoadedExampleId(null)
              }}
              placeholder="Ej. Hola, cambié de número y necesito que me envíes plata urgente..."
              value={messageText}
            />
          </label>

          <div className="mt-3 flex gap-2">
            <button
              className="min-h-[48px] flex-1 rounded-2xl bg-coral px-4 text-xs font-extrabold text-white shadow-2xs transition hover:brightness-95 active:scale-[0.99] disabled:opacity-45"
              disabled={!messageText.trim() || isAnalyzing}
              onClick={() => runOnDemandAnalysis('message', messageText)}
              type="button"
            >
              {isAnalyzing ? 'Analizando...' : 'Analizar mensaje'}
            </button>
            {messageText && (
              <button
                className="min-h-[48px] shrink-0 rounded-2xl border border-petroleo/12 bg-white px-3.5 text-xs font-bold text-oceano transition hover:bg-marfil"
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
        </section>
      )}

      {/* MODO B: QR o enlace sospechoso */}
      {mode === 'qr_link' && (
        <section className="mb-4 rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
          <h2 className="text-[11px] font-extrabold tracking-[0.12em] text-oceano uppercase">
            Escaneo de QR o enlace sospechoso
          </h2>

          <div className="mt-3 rounded-2xl bg-gradient-to-br from-petroleo via-oceano to-[#132a33] p-4 text-center text-white">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-dashed border-menta/75 bg-white/8">
              <svg aria-hidden="true" className="h-12 w-12 text-menta" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24">
                <rect height="6" rx="1" width="6" x="3" y="3" />
                <rect height="6" rx="1" width="6" x="15" y="3" />
                <rect height="6" rx="1" width="6" x="3" y="15" />
                <path d="M15 15h2v2h-2zM19 15h2v2h-2zM15 19h6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="mt-2.5 text-[11px] text-white/85">
              {isScanningQr
                ? 'Leyendo código QR simulado...'
                : 'Simula la cámara para cargar un QR y luego presiona analizar.'}
            </p>
            <button
              className="mt-3 min-h-[44px] w-full rounded-xl bg-menta px-4 text-xs font-extrabold text-petroleo transition hover:bg-white"
              disabled={isScanningQr}
              onClick={handleSimulateQrScan}
              type="button"
            >
              {isScanningQr ? 'Escaneando...' : 'Simular escaneo de QR'}
            </button>
          </div>

          <div className="mt-3 grid gap-2">
            {QR_LINK_EXAMPLES.map((item) => {
              const isLoaded = loadedExampleId === item.id
              return (
                <button
                  className={`box-border flex min-h-[52px] w-full min-w-0 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    isLoaded
                      ? 'border-petroleo bg-menta/35 shadow-2xs'
                      : 'border-petroleo/10 bg-marfil/75 hover:border-oceano/35'
                  }`}
                  key={item.id}
                  onClick={() => handleSelectQrExample(item.id, item.payload)}
                  type="button"
                >
                  <div className="min-w-0 flex-1 text-left">
                    <span className="block text-xs leading-snug font-extrabold text-petroleo">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-oceano/80">
                      {item.visualHint}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold whitespace-nowrap ${
                      isLoaded ? 'bg-petroleo text-white' : 'bg-white text-oceano ring-1 ring-petroleo/10'
                    }`}
                  >
                    {isLoaded ? 'Cargado' : 'Probar'}
                  </span>
                </button>
              )
            })}
          </div>

          <label className="mt-3.5 block w-full min-w-0">
            <span className="mb-1.5 block text-[11px] font-bold text-petroleo">
              Enlace o contenido del QR
            </span>
            <input
              className="box-border min-h-[46px] w-full min-w-0 rounded-2xl border border-petroleo/12 bg-marfil/75 px-3.5 text-xs text-petroleo outline-none transition focus:border-petroleo focus:bg-white"
              onChange={(e) => {
                setQrInput(e.target.value)
                setLoadedExampleId(null)
              }}
              placeholder="https://... o nexora://pay?..."
              type="text"
              value={qrInput}
            />
          </label>

          <button
            className="mt-3 min-h-[48px] w-full rounded-2xl bg-coral px-4 text-xs font-extrabold text-white shadow-2xs transition hover:brightness-95 disabled:opacity-45"
            disabled={!qrInput.trim() || isAnalyzing}
            onClick={() => runOnDemandAnalysis('qr_link', qrInput)}
            type="button"
          >
            {isAnalyzing ? 'Analizando...' : 'Analizar enlace o QR'}
          </button>
        </section>
      )}

      {/* MODO C: Oferta o factura */}
      {mode === 'invoice_offer' && (
        <section className="mb-4 rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
          <h2 className="text-[11px] font-extrabold tracking-[0.12em] text-oceano uppercase">
            Revisar oferta o factura
          </h2>
          <p className="mt-1 text-[11px] leading-snug text-oceano/80">
            Sube una captura local o carga un documento simulado y pulsa «Analizar documento».
          </p>

          <label className="mt-3 box-border flex min-h-[52px] w-full min-w-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-oceano/45 bg-marfil/80 px-3 py-3 text-xs font-bold text-oceano transition hover:bg-menta/30">
            <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="truncate">
              {uploadedFileName ? `Cambiar captura (${uploadedFileName})` : 'Subir captura (vista previa local)'}
            </span>
            <input accept="image/*" className="sr-only" onChange={handleFileChange} type="file" />
          </label>

          <div className="mt-3 grid gap-2">
            {INVOICE_OFFER_EXAMPLES.map((doc) => {
              const active = !uploadedPreviewUrl && selectedInvoiceId === doc.id
              return (
                <button
                  className={`box-border flex min-h-[52px] w-full min-w-0 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'border-petroleo bg-menta/35 shadow-2xs'
                      : 'border-petroleo/10 bg-marfil/75 text-petroleo hover:border-oceano/35'
                  }`}
                  key={doc.id}
                  onClick={() => handleSelectInvoiceExample(doc.id)}
                  type="button"
                >
                  <span className="min-w-0 flex-1 text-left text-xs leading-snug font-extrabold text-petroleo">
                    {doc.label}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold whitespace-nowrap ${
                      active ? 'bg-petroleo text-white' : 'bg-white text-oceano ring-1 ring-petroleo/10'
                    }`}
                  >
                    {active ? 'Cargado' : 'Probar'}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Vista previa de captura o factura simulada */}
          <div className="mt-3.5 rounded-2xl border border-petroleo/10 bg-marfil/80 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold tracking-wider text-oceano uppercase">
                Vista previa
              </span>
              <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-oceano/80">
                {uploadedPreviewUrl ? 'Imagen local' : selectedInvoice.badge}
              </span>
            </div>

            {uploadedPreviewUrl ? (
              <div className="space-y-2.5">
                <img
                  alt="Vista previa de captura subida"
                  className="max-h-44 w-full rounded-xl border border-petroleo/10 object-cover"
                  src={uploadedPreviewUrl}
                />
                <input
                  className="box-border min-h-[44px] w-full min-w-0 rounded-xl border border-petroleo/12 bg-white px-3 text-xs text-petroleo outline-none focus:border-oceano"
                  onChange={(e) => setUploadedCaption(e.target.value)}
                  placeholder="Opcional: escribe qué dice la captura (ej. 'multiplica x3 hoy')"
                  type="text"
                  value={uploadedCaption}
                />
              </div>
            ) : (
              <div className="rounded-xl border border-petroleo/10 bg-white p-3.5 shadow-2xs">
                <p className="text-xs font-extrabold text-petroleo">{selectedInvoice.documentTitle}</p>
                <p className="text-[11px] text-oceano/80">{selectedInvoice.issuer}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-petroleo/8 pt-2">
                  <span className="text-xs font-extrabold text-petroleo">{selectedInvoice.amountText}</span>
                  <span className="text-[10px] font-bold text-coral">{selectedInvoice.dueText}</span>
                </div>
                <p className="mt-2 rounded-lg bg-marfil p-2.5 text-[11px] leading-snug text-petroleo/85">
                  “{selectedInvoice.extractedText}”
                </p>
              </div>
            )}
          </div>

          <button
            className="mt-3 min-h-[48px] w-full rounded-2xl bg-coral px-4 text-xs font-extrabold text-white shadow-2xs transition hover:brightness-95 disabled:opacity-45"
            disabled={isAnalyzing}
            onClick={handleAnalyzeInvoice}
            type="button"
          >
            {isAnalyzing ? 'Analizando...' : 'Analizar documento'}
          </button>
        </section>
      )}

      {/* ANCLA DE RESULTADO: SKELETON LOADER O VEREDICTO REAL */}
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
              {/* Encabezado de riesgo + barra */}
              <div className="flex items-center justify-between">
                <div className="h-6 w-28 rounded-full bg-menta/70" />
                <div className="h-4 w-20 rounded-full bg-marfil" />
              </div>
              <div className="h-2 w-full rounded-full bg-marfil" />
              <div className="space-y-1.5 pt-1">
                <div className="h-4 w-3/4 rounded-lg bg-petroleo/12" />
                <div className="h-3 w-full rounded-lg bg-marfil" />
                <div className="h-3 w-5/6 rounded-lg bg-marfil" />
              </div>

              {/* 2 bloques simulados de señales */}
              <div className="space-y-2 pt-1">
                <div className="h-3 w-36 rounded-lg bg-petroleo/10" />
                <div className="rounded-2xl bg-marfil p-3">
                  <div className="h-3.5 w-2/3 rounded-md bg-petroleo/12" />
                  <div className="mt-2 h-3 w-full rounded-md bg-white" />
                </div>
                <div className="rounded-2xl bg-marfil p-3">
                  <div className="h-3.5 w-1/2 rounded-md bg-petroleo/12" />
                  <div className="mt-2 h-3 w-11/12 rounded-md bg-white" />
                </div>
              </div>

              {/* Bloque simulado de recomendaciones */}
              <div className="rounded-2xl bg-menta/35 p-3.5">
                <div className="h-3 w-40 rounded-md bg-oceano/20" />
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
            className={`mb-4 overflow-hidden rounded-2xl border-2 shadow-xs ${riskStyles.container}`}
          >
            {/* Cabecera del veredicto */}
            <div className={`px-4 py-3.5 ${riskStyles.headerBg}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${riskStyles.badge}`}>
                  {riskStyles.label}
                </span>
                <span className={`text-xs font-extrabold tabular-nums ${riskStyles.scoreColor}`}>
                  Puntaje {analysis.riskScore}/100
                </span>
              </div>

              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/80">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${riskStyles.bar}`}
                  style={{ width: `${Math.max(8, analysis.riskScore)}%` }}
                />
              </div>

              <h3 className="mt-3 text-sm font-extrabold text-petroleo">{analysis.headline}</h3>
              <p className="mt-1 text-xs leading-relaxed text-petroleo/85">{analysis.plainExplanation}</p>
            </div>

            <div className="p-4">
              {/* Tácticas detectadas */}
              {analysis.tactics.length > 0 && (
                <div>
                  <p className="mb-2 text-[10px] font-extrabold tracking-[0.12em] text-oceano uppercase">
                    Señales y tácticas detectadas
                  </p>
                  <div className="space-y-2">
                    {analysis.tactics.map((tactic) => (
                      <div
                        className={`rounded-2xl border p-3 text-xs ${
                          tactic.severity === 'danger'
                            ? 'border-coral/25 bg-coral/8 text-petroleo'
                            : tactic.severity === 'warning'
                              ? 'border-salmon/50 bg-salmon/18 text-petroleo'
                              : 'border-oceano/15 bg-menta/45 text-petroleo'
                        }`}
                        key={tactic.id}
                      >
                        <strong className="block font-extrabold">{tactic.label}</strong>
                        <span className="mt-0.5 block text-[11px] leading-snug text-petroleo/85">
                          {tactic.explanation}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Acciones recomendadas */}
              <div className="mt-3.5 rounded-2xl bg-marfil p-3.5">
                <p className="mb-2 text-[10px] font-extrabold tracking-[0.12em] text-oceano uppercase">
                  Qué te recomendamos hacer
                </p>
                <ul className="space-y-2">
                  {analysis.recommendedActions.map((action) => (
                    <li className="flex items-start gap-2 text-xs text-petroleo" key={action}>
                      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-oceano text-white">
                        <svg aria-hidden="true" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                          <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>

      <p className="pb-4 text-center text-[11px] leading-relaxed text-oceano/75">
        Análisis heurístico simulado en tu dispositivo. No envía tus datos a servidores externos y no
        reemplaza una verificación oficial.
      </p>
    </main>
  )
}
