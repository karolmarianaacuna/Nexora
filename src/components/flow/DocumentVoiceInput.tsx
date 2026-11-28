import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { spokenDocumentToDigits } from '../../views/demoCredentials'

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: { readonly results: ArrayLike<ArrayLike<{ readonly transcript: string }>> }) => void) | null
  onerror: ((event: { readonly error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike
  webkitSpeechRecognition?: new () => SpeechRecognitionLike
}

interface DocumentVoiceInputProps {
  readonly onTranscript: (digits: string) => void
  readonly compact?: boolean
}

function MicrophoneIcon() {
  return <svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><rect height="11" rx="5.5" stroke="currentColor" strokeWidth="2" width="7" x="8.5" y="3" /><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-4 0h8" stroke="currentColor" strokeLinecap="round" strokeWidth="2" /></svg>
}

export function DocumentVoiceInput({ onTranscript, compact = false }: DocumentVoiceInputProps) {
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [message, setMessage] = useState('')
  const [voiceError, setVoiceError] = useState('')
  const [pendingDigits, setPendingDigits] = useState('')
  const reviewTitle = useRef<HTMLHeadingElement>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const dialogOpen = listening || Boolean(pendingDigits) || Boolean(voiceError)

  const chooseManualEntry = useCallback(() => {
    recognitionRef.current?.abort()
    recognitionRef.current = null
    window.speechSynthesis?.cancel()
    setListening(false)
    setSpeaking(false)
    setPendingDigits('')
    setVoiceError('')
    setMessage(compact ? '' : 'Escribe tu cédula en el campo.')
    window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>('input[name="documentNumber"]')?.focus())
  }, [compact])

  useEffect(() => {
    if (!dialogOpen) return
    reviewTitle.current?.focus()
    function handleDialogKeys(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        chooseManualEntry()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = document.querySelector<HTMLElement>('.nx-voice-review-dialog')
      const focusable = dialog?.querySelectorAll<HTMLElement>('button:not(:disabled)')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === reviewTitle.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleDialogKeys)
    return () => document.removeEventListener('keydown', handleDialogKeys)
  }, [chooseManualEntry, dialogOpen])

  function startListening() {
    const speechWindow = window as SpeechWindow
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
    if (!Recognition) {
      setVoiceError('Este navegador no permite dictar. Puedes escribir tu cédula en el campo.')
      return
    }

    setMessage('')
    setVoiceError('')
    setPendingDigits('')
    const recognition = new Recognition()
    recognitionRef.current = recognition
    recognition.lang = 'es-CO'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onresult = (event) => {
      const digits = spokenDocumentToDigits(event.results[0]?.[0]?.transcript ?? '')
      setListening(false)
      if (digits) setPendingDigits(digits)
      else setVoiceError('No reconocí los números. Puedes intentarlo otra vez o escribirlos.')
    }
    recognition.onerror = (event) => {
      setListening(false)
      if (event.error !== 'aborted') {
        setVoiceError(event.error === 'not-allowed' ? 'Permite el acceso al micrófono para dictar tu cédula.' : 'No se pudo usar el micrófono. Puedes intentarlo otra vez o escribir tu cédula.')
      }
    }
    recognition.onend = () => {
      setListening(false)
      if (recognitionRef.current === recognition) recognitionRef.current = null
    }
    setListening(true)
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      setListening(false)
      setVoiceError('No se pudo iniciar el micrófono. Inténtalo otra vez o escribe la cédula.')
    }
  }

  function readNumber() {
    if (!('speechSynthesis' in window)) {
      setMessage('No se puede leer en voz alta. Revisa el número en pantalla.')
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(pendingDigits.split('').join(', '))
    utterance.lang = 'es-CO'
    utterance.rate = 0.78
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    setSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  function stopReading() {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
    setMessage('Lectura detenida. Ya puedes volver a dictar.')
  }

  function cancelListening() {
    recognitionRef.current?.abort()
    recognitionRef.current = null
    setListening(false)
    setMessage('')
    setVoiceError('')
    window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>('input[name="documentNumber"]')?.focus())
  }

  const screen = document.querySelector<HTMLElement>('.nx-screen') ?? document.body

  return (
    <div className={`nx-voice-input${compact ? ' nx-voice-input--compact' : ''}`}>
      <button aria-label={listening ? 'Escuchando la cédula' : 'Dictar número de cédula'} aria-pressed={listening} className="nx-voice-input__button" disabled={listening} onClick={startListening} type="button">
        <MicrophoneIcon />
        <span className={compact ? 'nx-visually-hidden' : ''}>{listening ? 'Escuchando…' : 'Dictar mi cédula'}</span>
      </button>
      {!compact && message && !dialogOpen && <span aria-live="polite" className="nx-voice-input__message">{message}</span>}
      {dialogOpen && createPortal(<div className="nx-voice-review-backdrop" onClick={chooseManualEntry}>
        <section aria-describedby="nx-voice-review-instructions" aria-labelledby="nx-voice-review-title" aria-modal="true" className="nx-voice-review-dialog" onClick={(event) => event.stopPropagation()} role="dialog">
          <span aria-hidden="true" className={`nx-voice-review-icon${listening ? ' is-listening' : ''}`}><MicrophoneIcon /></span>
          {listening ? <>
            <h2 id="nx-voice-review-title" ref={reviewTitle} tabIndex={-1}>Di tu cédula</h2>
            <p id="nx-voice-review-instructions">Di los números despacio, uno por uno.</p>
            <span aria-live="polite" className="nx-voice-review-message">Te estamos escuchando…</span>
            <button className="nx-voice-review-retry" onClick={cancelListening} type="button">Cancelar dictado</button>
          </> : pendingDigits ? <>
            <h2 id="nx-voice-review-title" ref={reviewTitle} tabIndex={-1}>¿Esta es tu cédula?</h2>
            <p id="nx-voice-review-instructions">Escucha el número. Si coincide con tu documento, confírmalo.</p>
            <strong aria-label={`Número reconocido: ${pendingDigits.split('').join(', ')}`} className="nx-voice-review-digits">{pendingDigits.split('').join(' ')}</strong>
            <button className="nx-voice-review-listen" onClick={speaking ? stopReading : readNumber} type="button"><span aria-hidden="true">{speaking ? '■' : '▶'}</span> {speaking ? 'Detener lectura' : 'Escuchar número'}</button>
            {speaking && <span aria-live="polite" className="nx-voice-review-message">Espera a que termine la lectura para dictar otra vez.</span>}
            {message && !speaking && <span aria-live="polite" className="nx-voice-review-message">{message}</span>}
            <button className="nx-voice-review-confirm" disabled={speaking} onClick={() => { onTranscript(pendingDigits); setPendingDigits(''); setMessage(''); setVoiceError('') }} type="button">Sí, esta es mi cédula</button>
            <button className="nx-voice-review-retry" disabled={speaking} onClick={startListening} type="button">{speaking ? 'Espera para volver a dictar' : 'Volver a dictar'}</button>
            <button className="nx-voice-review-manual" disabled={speaking} onClick={chooseManualEntry} type="button">Prefiero escribirla</button>
          </> : <>
            <h2 id="nx-voice-review-title" ref={reviewTitle} tabIndex={-1}>No pudimos dictarla</h2>
            <p id="nx-voice-review-instructions">{voiceError}</p>
            <button className="nx-voice-review-confirm" onClick={startListening} type="button">Intentar otra vez</button>
            <button className="nx-voice-review-manual" onClick={chooseManualEntry} type="button">Prefiero escribirla</button>
          </>}
        </section>
      </div>, screen)}
    </div>
  )
}
