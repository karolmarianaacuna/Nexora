import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import type { AssistantMessage } from '../features/assistant/models'
import {
  ASSISTANT_QUICK_CHIPS,
  SIMULATED_VOICE_SAMPLES,
  createInitialAssistantMessages,
  processAssistantPrompt,
} from '../features/assistant/service'
import type { TransferCurrency, TransferDraft } from '../features/transfers/models'
import {
  convertToWalletMinorUnits,
  formatMoney,
  getCorridorByCurrency,
} from '../features/transfers/service'
import { nexoraServices } from '../lib/nexora-services'

export interface AssistantViewProps {
  readonly onBack?: () => void
  readonly onOpenTransferDraft?: (draft: TransferDraft) => void
  readonly onOpenProtection?: (prefillText?: string) => void
  readonly onOpenInvestments?: () => void
}

type LiveStatus = 'idle' | 'listening' | 'thinking' | 'speaking'

interface SpeechRecognitionAlternativeLike {
  readonly transcript: string
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean
  readonly 0: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  readonly results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

interface SpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

function resolveUserCurrency(currency?: string): TransferCurrency {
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

function pickSpanishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  return (
    voices.find((v) => /^es-CO$/i.test(v.lang)) ??
    voices.find((v) => /^es-419$/i.test(v.lang)) ??
    voices.find((v) => /^es-MX$/i.test(v.lang)) ??
    voices.find((v) => /^es-ES$/i.test(v.lang)) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('es')) ??
    null
  )
}

function NexoraVoiceOrb({ speaking, listening, reducedMotion }: { speaking: boolean; listening: boolean; reducedMotion: boolean }) {
  const state = speaking ? 'is-speaking' : listening ? 'is-listening' : 'is-waiting'
  return (
    <div className="nx-assistant-orb-wrap relative grid h-[104px] w-[104px] shrink-0 place-items-center">
      <span aria-hidden="true" className={`absolute inset-0 rounded-full border border-[#8AF0D8]/50 ${!reducedMotion && (speaking || listening) ? 'animate-ping' : ''}`} />
      <span aria-hidden="true" className="absolute inset-[5px] rounded-full border border-white/25 shadow-[0_0_20px_rgba(106,232,208,0.22)]" />
      <div aria-hidden="true" className={`nx-assistant-orb ${state} ${reducedMotion ? 'is-static' : ''}`}>
        <span className="nx-assistant-orb__fluid nx-assistant-orb__fluid--one" />
        <span className="nx-assistant-orb__fluid nx-assistant-orb__fluid--two" />
        <span className="nx-assistant-orb__fluid nx-assistant-orb__fluid--three" />
        <span className="nx-assistant-orb__shine" />
        {(speaking || listening) && <span className={`nx-assistant-orb__voice-wave ${reducedMotion ? 'is-static' : ''}`}><i /><i /><i /><i /><i /></span>}
      </div>
      <span aria-hidden="true" className={`absolute right-[5px] bottom-[5px] h-4 w-4 rounded-full border-[3px] border-[#173F48] ${listening ? 'bg-[#E65D3D]' : speaking ? 'bg-[#77E2C8]' : 'bg-[#A8D9C9]'}`} />
    </div>
  )
}

export function AssistantView({
  onBack,
  onOpenTransferDraft,
  onOpenProtection,
  onOpenInvestments,
}: AssistantViewProps) {
  const { account } = useAuth()
  const defaultCurrency = resolveUserCurrency(account?.preferences.primaryCurrency)
  const accessibility = account?.preferences.accessibility
  const reducedMotion = Boolean(accessibility?.reducedMotion)
  const textSizeClass =
    accessibility?.textSize === 'largest'
      ? 'text-[17px]'
      : accessibility?.textSize === 'large'
        ? 'text-[15.5px]'
        : 'text-[14px]'

  const [messages, setMessages] = useState<readonly AssistantMessage[]>(() =>
    createInitialAssistantMessages(account?.firstName),
  )
  const [creditedMessageIds, setCreditedMessageIds] = useState<readonly string[]>([])
  const [inputText, setInputText] = useState<string>('')
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('idle')
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState<boolean>(true)
  const [voiceSubcaption, setVoiceSubcaption] = useState<string>('Toca el orbe o el micrófono para hablar')
  const [simulatedVoiceIndex, setSimulatedVoiceIndex] = useState<number>(0)

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const fallbackTimerRef = useRef<number | null>(null)
  const thinkingTimerRef = useRef<number | null>(null)
  const endOfChatRef = useRef<HTMLDivElement | null>(null)

  const stopSpeechOutput = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setLiveStatus((current) => (current === 'speaking' ? 'idle' : current))
  }, [])

  const speakReply = useCallback(
    (text: string) => {
      if (!voiceOutputEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setLiveStatus('idle')
        setVoiceSubcaption('Toca el orbe o escribe cuando quieras')
        return
      }

      try {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        const spanishVoice = pickSpanishVoice()
        if (spanishVoice) {
          utterance.voice = spanishVoice
          utterance.lang = spanishVoice.lang
        } else {
          utterance.lang = 'es-CO'
        }
        utterance.rate = 1.02
        utterance.pitch = 1

        utterance.onstart = () => {
          setLiveStatus('speaking')
          setVoiceSubcaption('Respondiendo por voz · Toca para interrumpir')
        }
        utterance.onend = () => {
          setLiveStatus('idle')
          setVoiceSubcaption('Te escucho cuando quieras continuar')
        }
        utterance.onerror = () => {
          setLiveStatus('idle')
          setVoiceSubcaption('Toca el orbe o el micrófono para hablar')
        }

        setLiveStatus('speaking')
        setVoiceSubcaption('Respondiendo por voz · Toca para interrumpir')
        window.speechSynthesis.speak(utterance)
      } catch {
        setLiveStatus('idle')
        setVoiceSubcaption('Toca el orbe o el micrófono para hablar')
      }
    },
    [voiceOutputEnabled],
  )

  useEffect(() => {
    endOfChatRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  }, [messages, reducedMotion])

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices()
    }
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // ignore cleanup stop errors
        }
      }
      if (fallbackTimerRef.current !== null) window.clearTimeout(fallbackTimerRef.current)
      if (thinkingTimerRef.current !== null) window.clearTimeout(thinkingTimerRef.current)
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function sendPrompt(prompt: string) {
    const clean = prompt.trim()
    if (!clean) return

    stopSpeechOutput()
    if (thinkingTimerRef.current !== null) {
      window.clearTimeout(thinkingTimerRef.current)
      thinkingTimerRef.current = null
    }

    const userMessage: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: new Date().toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputText('')
    setLiveStatus('thinking')
    setVoiceSubcaption('Pensando la mejor respuesta para ti...')

    const delayMs = reducedMotion ? 120 : 420
    thinkingTimerRef.current = window.setTimeout(() => {
      thinkingTimerRef.current = null
      const assistantReply = processAssistantPrompt(clean, defaultCurrency, account?.firstName)
      setMessages((prev) => [...prev, assistantReply])
      speakReply(assistantReply.text)
    }, delayMs)
  }

  function handleConfirmTopUp(messageId: string, amount: number, currency: TransferCurrency) {
    if (!account || creditedMessageIds.includes(messageId)) return
    const wallet = nexoraServices.wallet.getPrimaryWallet(account.id)
    const minorUnits = convertToWalletMinorUnits(amount, currency, wallet?.currency ?? 'COP')
    nexoraServices.wallet.topUpTestBalance(account.id, minorUnits)
    setCreditedMessageIds((prev) => [...prev, messageId])
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    sendPrompt(inputText)
  }

  function toggleVoiceOutput() {
    if (voiceOutputEnabled) {
      stopSpeechOutput()
      setVoiceOutputEnabled(false)
      setVoiceSubcaption('Voz silenciada · Solo respuestas en texto')
    } else {
      setVoiceOutputEnabled(true)
      setVoiceSubcaption('Voz activada · Te responderé hablando')
    }
  }

  function triggerSimulatedVoice() {
    const sample = SIMULATED_VOICE_SAMPLES[simulatedVoiceIndex % SIMULATED_VOICE_SAMPLES.length]
    setSimulatedVoiceIndex((prev) => prev + 1)
    setLiveStatus('listening')
    setVoiceSubcaption('Escuchando (dictado simulado)...')

    fallbackTimerRef.current = window.setTimeout(() => {
      fallbackTimerRef.current = null
      sendPrompt(sample)
    }, 1150)
  }

  function handleToggleMicrophone() {
    stopSpeechOutput()

    if (liveStatus === 'listening') {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // ignore
        }
      }
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current)
        fallbackTimerRef.current = null
      }
      setLiveStatus('idle')
      setVoiceSubcaption('Toca el orbe o el micrófono para hablar')
      return
    }

    const speechWindow = window as SpeechWindow
    const SpeechRecognitionApi =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition

    if (!SpeechRecognitionApi) {
      triggerSimulatedVoice()
      return
    }

    try {
      const recognition = new SpeechRecognitionApi()
      recognition.lang = 'es-CO'
      recognition.interimResults = true
      recognition.continuous = false
      recognitionRef.current = recognition

      let latestTranscript = ''
      let receivedFinal = false

      recognition.onresult = (event) => {
        const lastIndex = event.results.length - 1
        if (lastIndex < 0) return
        const result = event.results[lastIndex]
        latestTranscript = result[0]?.transcript ?? ''
        setInputText(latestTranscript)
        if (result.isFinal && latestTranscript.trim()) {
          receivedFinal = true
          sendPrompt(latestTranscript)
        }
      }

      recognition.onerror = () => {
        recognitionRef.current = null
        setLiveStatus('idle')
        triggerSimulatedVoice()
      }

      recognition.onend = () => {
        recognitionRef.current = null
        if (!receivedFinal) {
          if (latestTranscript.trim()) {
            sendPrompt(latestTranscript)
          } else {
            setLiveStatus((current) => (current === 'listening' ? 'idle' : current))
            setVoiceSubcaption('Toca el orbe o el micrófono para hablar')
          }
        }
      }

      setLiveStatus('listening')
      setVoiceSubcaption('Escuchando tu voz en español...')
      recognition.start()
    } catch {
      triggerSimulatedVoice()
    }
  }

  const statusMeta =
    liveStatus === 'listening'
      ? {
          label: 'Escuchando...',
          badgeClass: 'bg-coral text-white',
          orbCore: 'from-coral via-salmon to-coral scale-105',
          ringClass: 'border-coral/65',
          glowPrimary: 'bg-coral/45 scale-115',
          glowSecondary: 'bg-salmon/35',
        }
      : liveStatus === 'thinking'
        ? {
            label: 'Pensando...',
            badgeClass: 'bg-menta text-petroleo',
            orbCore: 'from-oceano via-menta/90 to-petroleo',
            ringClass: 'border-menta/75',
            glowPrimary: 'bg-menta/35 scale-105',
            glowSecondary: 'bg-oceano/45',
          }
        : liveStatus === 'speaking'
          ? {
              label: 'Hablando...',
              badgeClass: 'bg-menta text-petroleo',
              orbCore: 'from-menta via-oceano to-coral scale-105',
              ringClass: 'border-menta/80',
              glowPrimary: 'bg-menta/40 scale-115',
              glowSecondary: 'bg-coral/35',
            }
          : {
              label: 'En espera',
              badgeClass: 'bg-white/15 text-menta',
              orbCore: 'from-oceano via-[#1e4854] to-petroleo',
              ringClass: 'border-menta/35',
              glowPrimary: 'bg-menta/20',
              glowSecondary: 'bg-coral/15',
            }

  return (
    <main className={`nx-assistant-screen flex min-h-full w-full max-w-full flex-col bg-marfil text-petroleo ${textSizeClass}`}>
      {/* Barra superior compacta + Escenario Conversation Live */}
      <header className="sticky top-0 z-10 bg-gradient-to-b from-petroleo via-petroleo to-oceano px-4 pt-2.5 pb-3 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          {onBack ? (
            <button
              aria-label="Volver al inicio"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-transform hover:bg-white/20 active:scale-[0.98]"
              onClick={() => {
                stopSpeechOutput()
                onBack()
              }}
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ) : (
            <span className="w-11" />
          )}

          <div className="min-w-0 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[9px] font-extrabold tracking-[0.12em] text-menta uppercase">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  liveStatus === 'listening' ? 'bg-coral' : 'bg-menta'
                } ${!reducedMotion && liveStatus !== 'idle' ? 'animate-pulse' : ''}`}
              />
              <span>En vivo</span>
            </div>
            <h1 className="mt-0.5 truncate text-[15px] font-extrabold tracking-tight text-white">
              Tu contador Nexora
            </h1>
          </div>

          <button
            aria-label={voiceOutputEnabled ? 'Silenciar voz del asistente' : 'Activar voz del asistente'}
            aria-pressed={voiceOutputEnabled}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-transform active:scale-[0.98] ${
              voiceOutputEnabled
                ? 'border-menta/40 bg-menta/20 text-menta hover:bg-menta/30'
                : 'border-white/15 bg-white/10 text-white/65 hover:bg-white/20'
            }`}
            onClick={toggleVoiceOutput}
            type="button"
          >
            {voiceOutputEnabled ? (
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <path d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
        </div>

        {/* Presencia visual y control de voz de Nexora */}
        <section className="nx-assistant-voice-panel relative mt-3 overflow-hidden rounded-[26px] border border-white/15 bg-[radial-gradient(circle_at_88%_0%,rgba(47,190,170,0.26),transparent_42%),linear-gradient(135deg,#173F49,#24505C_58%,#0D5555)] px-3 py-3 shadow-[0_12px_28px_rgba(5,35,42,0.25)]">
          <span aria-hidden="true" className="pointer-events-none absolute -right-8 -bottom-12 h-36 w-36 rounded-full border border-white/10 shadow-[0_0_0_14px_rgba(255,255,255,0.025),0_0_0_30px_rgba(255,255,255,0.02)]" />
          <div className="relative flex items-center gap-2.5">
            <button
              aria-label={liveStatus === 'listening' ? 'Detener escucha' : liveStatus === 'speaking' ? 'Interrumpir a Nexora y hablar' : 'Hablar con Nexora'}
              aria-pressed={liveStatus === 'listening'}
              className="grid shrink-0 place-items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9CF3DC]"
              onClick={handleToggleMicrophone}
              type="button"
            >
              <NexoraVoiceOrb speaking={liveStatus === 'speaking'} listening={liveStatus === 'listening'} reducedMotion={reducedMotion} />
            </button>
            <div className="min-w-0 flex-1 py-1 text-left">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[9px] font-black tracking-[0.16em] text-[#9CEBDD]">NEXORA</span>
                <span className="h-1 w-1 rounded-full bg-[#E65D3D]" />
                <span className="text-[9px] font-semibold text-white/60">Tu gu?a personal</span>
              </div>
              <h2 className="mt-1 text-[17px] font-extrabold leading-tight tracking-tight text-white">Hola, {account?.firstName || 'estoy contigo'}</h2>
              <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-white/75">{voiceSubcaption}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
                <span aria-hidden="true" className="flex h-4 items-center gap-[2px]">
                  {[0, 1, 2, 3, 4, 5, 6].map((bar) => <span className={`w-[2px] rounded-full ${liveStatus === 'listening' ? 'bg-[#E65D3D]' : 'bg-[#8AE7D2]'} ${liveStatus !== 'idle' && !reducedMotion ? 'animate-pulse' : ''}`} key={bar} style={{ height: `${5 + ((bar * 7) % 9)}px`, animationDelay: `${bar * 70}ms` }} />)}
                </span>
                <span className="text-[9px] font-semibold text-white/55">{voiceOutputEnabled ? 'voz activa' : 'voz apagada'}</span>
              </div>
              {liveStatus === 'speaking' && <button className="mt-1.5 min-h-8 rounded-full border border-white/20 bg-white/10 px-3 text-[10px] font-bold text-white hover:bg-white/20" onClick={stopSpeechOutput} type="button">Interrumpir</button>}
            </div>
          </div>
        </section>
      </header>

      {/* Historial conversacional */}
      <section aria-label="Conversación con el asistente" className="mt-2 flex-1 space-y-3.5 px-4 pt-4 pb-4">
        {messages.map((message) => {
          const isUser = message.role === 'user'
          const draft = message.transferDraft
          const draftCorridor = draft ? getCorridorByCurrency(draft.targetCurrency) : null
          const isCredited = creditedMessageIds.includes(message.id)

          return (
            <div
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              key={message.id}
            >
              <div
                className={`nx-assistant-message max-w-[94%] px-4 py-3 text-[14px] leading-relaxed shadow-[0_8px_22px_rgba(25,69,67,0.07)] ${
                  isUser
                    ? 'rounded-[22px] rounded-br-md bg-gradient-to-br from-[#24505C] to-[#173B45] text-white'
                    : 'rounded-[22px] rounded-bl-md border border-[#DDEBE6] bg-gradient-to-br from-white to-[#F5FAF7] text-petroleo'
                }`}
              >
                {!isUser && (
                  <div className="mb-2.5 flex items-center gap-2 border-b border-petroleo/8 pb-2">
                    <span className="grid h-7 w-7 place-items-center rounded-[10px] bg-gradient-to-br from-[#6EDBC5] to-[#168C8C] text-[12px] font-black text-white shadow-sm">N</span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-[10px] font-extrabold text-petroleo">Nexora</strong>
                      <span className="block text-[9px] font-medium text-oceano/65">Tu guía personal</span>
                    </span>
                    <button aria-label="Escuchar respuesta de Nexora" className="grid h-8 w-8 place-items-center rounded-full bg-menta/55 text-oceano transition hover:bg-menta" onClick={() => speakReply(message.text)} type="button">
                      <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12" /></svg>
                    </button>
                  </div>
                )}
                <p>{message.text}</p>
                <span
                  className={`mt-1.5 block text-[10px] ${
                    isUser ? 'text-right text-menta/80' : 'text-oceano/70'
                  }`}
                >
                  {message.timestamp}
                </span>
              </div>

              {/* Chips de respuesta rápida contextuales */}
              {!isUser && message.quickReplies && message.quickReplies.length > 0 && (
                <div className="mt-2 flex max-w-[96%] flex-wrap gap-1.5">
                  {message.quickReplies.map((reply) => (
                    <button
                      className="min-h-[44px] rounded-2xl border border-oceano/25 bg-white px-3 py-2 text-xs font-bold text-petroleo shadow-2xs transition hover:border-petroleo hover:bg-menta/40 active:scale-[0.98]"
                      key={reply.id}
                      onClick={() => sendPrompt(reply.prompt)}
                      type="button"
                    >
                      {reply.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Tarjeta para sumar ingreso simulado al saldo con confirmación humana */}
              {message.topUpCard && (
                <article className="mt-2.5 w-full max-w-[96%] rounded-3xl border border-oceano/20 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-menta px-2.5 py-0.5 text-[10px] font-extrabold text-petroleo uppercase">
                      Ingreso simulado
                    </span>
                    <span className="text-[10px] font-bold text-oceano">Control humano</span>
                  </div>
                  <h2 className="mt-2 text-sm font-extrabold text-petroleo">
                    {message.topUpCard.title}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-oceano/85">{message.topUpCard.summary}</p>
                  <button
                    className={`mt-3 min-h-[46px] w-full rounded-2xl px-4 text-xs font-extrabold transition ${
                      isCredited
                        ? 'bg-menta text-petroleo'
                        : 'bg-petroleo text-white hover:bg-oceano active:scale-[0.99]'
                    }`}
                    disabled={isCredited}
                    onClick={() =>
                      handleConfirmTopUp(
                        message.id,
                        message.topUpCard!.amount,
                        message.topUpCard!.currency,
                      )
                    }
                    type="button"
                  >
                    {isCredited ? 'Sumado a tu saldo disponible' : 'Confirmar y sumar a mi saldo'}
                  </button>
                </article>
              )}

              {/* Tarjeta de Borrador de Operación (control humano obligatorio) */}
              {draft && draftCorridor && (
                <article className="mt-2.5 w-full max-w-[96%] rounded-3xl border border-petroleo/15 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-menta px-2.5 py-0.5 text-[10px] font-extrabold text-petroleo uppercase">
                      {draft.isNewRecipient ? 'Borrador · Nuevo destinatario' : 'Borrador de operación'}
                    </span>
                    <span className="text-[10px] font-bold text-coral">Sin enviar aún</span>
                  </div>

                  <div className="mt-3 space-y-1.5 rounded-2xl bg-marfil p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-oceano/80">Destinatario</span>
                      <strong className="text-right font-bold text-petroleo">
                        {draft.recipientName || 'Completar en Transferencias'}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-oceano/80">Destino</span>
                      <strong className="font-bold text-petroleo">
                        {draftCorridor.countryName} ({draft.targetCurrency})
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-oceano/80">Envías</span>
                      <strong className="font-extrabold text-petroleo">
                        {formatMoney(draft.amount, draft.sourceCurrency)}
                      </strong>
                    </div>
                    {message.transferSummary && (
                      <div className="flex items-center justify-between gap-2 border-t border-petroleo/10 pt-1.5">
                        <span className="text-oceano/80">Recibe estimado</span>
                        <strong className="font-extrabold text-oceano">
                          {message.transferSummary.estimatedReceiveText}
                        </strong>
                      </div>
                    )}
                  </div>

                  <p className="mt-2.5 text-[11px] leading-snug text-oceano/85">
                    Control humano activo: revisa la ruta y el espejo financiero antes de confirmar.
                  </p>

                  {onOpenTransferDraft && (
                    <button
                      className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-coral px-4 text-xs font-extrabold text-white transition hover:brightness-95 active:scale-[0.99]"
                      onClick={() => {
                        stopSpeechOutput()
                        onOpenTransferDraft(draft)
                      }}
                      type="button"
                    >
                      <span>Revisar en Transferencias</span>
                      <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                        <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  )}
                </article>
              )}

              {/* Tarjeta de acceso al Escudo Anti-Estafas */}
              {message.protectionCard && (
                <article className="mt-2.5 w-full max-w-[96%] rounded-3xl border border-coral/35 bg-white p-4 shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coral/12 text-coral">
                      <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                        <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-xs font-extrabold text-petroleo">
                        {message.protectionCard.title}
                      </h2>
                      <p className="mt-0.5 text-[11px] leading-snug text-oceano/85">
                        {message.protectionCard.summary}
                      </p>
                    </div>
                  </div>

                  {onOpenProtection && (
                    <button
                      className="mt-3 min-h-[46px] w-full rounded-2xl bg-petroleo px-4 text-xs font-extrabold text-white transition active:scale-[0.99]"
                      onClick={() => {
                        stopSpeechOutput()
                        onOpenProtection(message.protectionCard?.prefillText)
                      }}
                      type="button"
                    >
                      Abrir Escudo Anti-Estafas
                    </button>
                  )}
                </article>
              )}

              {/* Tarjeta interactiva de acceso al módulo de Inversiones */}
              {message.investmentCard && (
                <article className="mt-2.5 w-full max-w-[96%] rounded-3xl border border-petroleo/15 bg-gradient-to-br from-white via-white to-menta/30 p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-menta px-2.5 py-0.5 text-[10px] font-extrabold text-petroleo uppercase">
                      {message.investmentCard.badge}
                    </span>
                    <span className="text-[10px] font-bold text-oceano">Control humano</span>
                  </div>

                  <div className="mt-2.5 flex items-start gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-petroleo text-white">
                      <svg aria-hidden="true" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                        <path d="M3 17l6-6 4 4 8-8" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M15 7h6v6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xs font-extrabold text-petroleo">
                        {message.investmentCard.title}
                      </h2>
                      <p className="mt-0.5 text-[11px] leading-snug text-oceano/85">
                        {message.investmentCard.summary}
                      </p>
                    </div>
                  </div>

                  {onOpenInvestments && (
                    <button
                      className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-2xl bg-petroleo px-4 text-xs font-extrabold text-white transition hover:bg-oceano active:scale-[0.98]"
                      onClick={() => {
                        stopSpeechOutput()
                        onOpenInvestments()
                      }}
                      type="button"
                    >
                      <span>Ir al módulo de Inversiones →</span>
                    </button>
                  )}
                </article>
              )}
            </div>
          )
        })}

        {liveStatus === 'thinking' && (
          <div className="flex items-start">
            <div className="inline-flex items-center gap-1.5 rounded-3xl rounded-bl-md border border-petroleo/10 bg-white px-4 py-3 text-xs font-semibold text-oceano">
              <span className="h-2 w-2 animate-bounce rounded-full bg-oceano" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-coral [animation-delay:120ms]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-menta [animation-delay:240ms]" />
              <span className="ml-1">Pensando...</span>
            </div>
          </div>
        )}

        <div ref={endOfChatRef} />
      </section>

      {/* Chips rápidos + barra compacta integrada de voz y texto */}
      <footer className="nx-assistant-footer sticky bottom-0 border-t border-petroleo/8 bg-white/95 px-4 pt-2.5 pb-3 backdrop-blur-xs">
        <div className="mb-2">
          <p className="mb-1 text-[9px] font-extrabold tracking-[0.12em] text-oceano/80 uppercase">
            Prueba en vivo con un toque
          </p>
          <div className="flex max-w-full gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {ASSISTANT_QUICK_CHIPS.map((chip) => (
              <button
                className="min-h-[40px] shrink-0 rounded-full border border-petroleo/10 bg-marfil px-3 py-1.5 text-left text-[11px] font-bold text-petroleo transition-transform hover:border-oceano/35 hover:bg-menta/35 active:scale-[0.98]"
                key={chip.id}
                onClick={() => sendPrompt(chip.prompt)}
                type="button"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <form className="flex items-center gap-2" onSubmit={handleSubmit}>
          <button
            aria-label={
              liveStatus === 'listening'
                ? 'Detener micrófono'
                : liveStatus === 'speaking'
                  ? 'Interrumpir y hablar'
                  : 'Hablar en vivo'
            }
            aria-pressed={liveStatus === 'listening'}
            className={`inline-flex h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-3.5 text-xs font-extrabold transition-transform active:scale-[0.98] ${
              liveStatus === 'listening'
                ? 'bg-coral text-white shadow-xs'
                : 'bg-petroleo text-white hover:bg-oceano'
            }`}
            onClick={handleToggleMicrophone}
            type="button"
          >
            <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.3" viewBox="0 0 24 24">
              <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{liveStatus === 'listening' ? 'Parar' : 'Hablar'}</span>
          </button>

          <input
            aria-label="Escribe tu consulta o instrucción"
            className="box-border min-h-[46px] min-w-0 flex-1 rounded-2xl border border-petroleo/12 bg-marfil px-3.5 text-xs text-petroleo outline-none focus:border-oceano focus:bg-white"
            onChange={(e) => setInputText(e.target.value)}
            placeholder="O escribe tu pregunta..."
            type="text"
            value={inputText}
          />

          <button
            aria-label="Enviar mensaje"
            className={`inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl transition-all ${
              !inputText.trim()
                ? 'cursor-not-allowed bg-petroleo/15 text-petroleo/45'
                : 'bg-oceano text-white hover:bg-petroleo active:scale-[0.98]'
            }`}
            disabled={!inputText.trim()}
            type="submit"
          >
            <svg aria-hidden="true" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </form>

        <p className="mt-1.5 text-center text-[10px] text-oceano/70">
          Conversación simulada · Nunca ejecuta transferencias sin ti.
        </p>
      </footer>
    </main>
  )
}
