import type {
  TransferCountryCode,
  TransferCurrency,
  TransferDraft,
} from '../transfers/models.ts'
import {
  SIMULATED_CONTACTS,
  compareTransferRoutes,
  formatExchangeRate,
  formatMoney,
  getCorridorByCountry,
  getCorridorByCurrency,
  getMidMarketRate,
} from '../transfers/service.ts'
import type { AssistantMessage, QuickCommandChip } from './models.ts'

export const ASSISTANT_QUICK_CHIPS: readonly QuickCommandChip[] = [
  {
    id: 'advisor-income',
    label: 'Me llegaron 40.000 pesos, ¿qué opinas?',
    prompt: 'Estaba trabajando y me llegaron 40.000 pesos, no sé qué hacer, ¿qué me recomiendas?',
  },
  {
    id: 'invest-money',
    label: '¿Cómo puedo invertir mi plata?',
    prompt: 'Quiero hacer crecer mi plata, ¿cómo puedo invertir?',
  },
  {
    id: 'send-mom-chile',
    label: 'Enviar 250.000 COP a mi mamá en Chile',
    prompt: 'Enviar 250.000 COP a mi mamá en Chile',
  },
  {
    id: 'check-scam-msg',
    label: '¿Es seguro este mensaje que me llegó?',
    prompt: '¿Es seguro este mensaje que me llegó? Me piden plata urgente desde un número nuevo.',
  },
  {
    id: 'fx-usd-ars',
    label: '¿Cuánto son 100 dólares en pesos argentinos?',
    prompt: '¿Cuánto son 100 dólares en pesos argentinos?',
  },
] as const

export const SIMULATED_VOICE_SAMPLES: readonly string[] = [
  'Estaba trabajando y me llegaron 40.000 pesos, no sé qué hacer, ¿qué opinas?',
  'Enviar 250.000 pesos a mi mamá en Chile',
  'Enviar 120.000 pesos a mi hermana en Chile',
  '¿Cuánto son 100 dólares en pesos argentinos?',
] as const

const UNSUPPORTED_COUNTRIES: readonly { readonly regex: RegExp; readonly displayName: string }[] = [
  { regex: /\bchina\b/, displayName: 'China' },
  { regex: /\bjapon\b/, displayName: 'Japón' },
  { regex: /\bfrancia\b/, displayName: 'Francia' },
  { regex: /\balemania\b/, displayName: 'Alemania' },
  { regex: /\bitalia\b/, displayName: 'Italia' },
  { regex: /\bespana\b/, displayName: 'España' },
  { regex: /\bcanada\b/, displayName: 'Canadá' },
  { regex: /\b(reino unido|inglaterra|londres)\b/, displayName: 'Reino Unido' },
  { regex: /\baustralia\b/, displayName: 'Australia' },
  { regex: /\bcorea\b/, displayName: 'Corea' },
  { regex: /\bindia\b/, displayName: 'India' },
  { regex: /\beuropa\b/, displayName: 'Europa' },
]

function currentTimeLabel(): string {
  return new Date().toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`
}

export function normalizeAssistantText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function parseAmountFromText(normalized: string): number | null {
  const millionsMatch = normalized.match(/(\d+(?:[.,]\d{1,2})?)\s*millon(?:es)?\b/)
  if (millionsMatch) {
    return Number(millionsMatch[1].replace(',', '.')) * 1000000
  }

  const thousandsWordMatch = normalized.match(/(\d+(?:[.,]\d{1,2})?)\s*mil\b/)
  if (thousandsWordMatch) {
    return Number(thousandsWordMatch[1].replace(',', '.')) * 1000
  }

  const spacedThousandsMatch = normalized.match(/(\d{1,3}(?:\s\d{3})+)/)
  if (spacedThousandsMatch) {
    return Number(spacedThousandsMatch[1].replace(/\s/g, ''))
  }

  const match = normalized.match(/(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)/)
  if (!match) return null
  const token = match[1]

  if (/^\d{1,3}(?:\.\d{3})+$/.test(token)) {
    return Number(token.replace(/\./g, ''))
  }
  if (/^\d{1,3}(?:,\d{3})+$/.test(token)) {
    return Number(token.replace(/,/g, ''))
  }
  return Number(token.replace(',', '.'))
}

function detectUnsupportedCountry(normalized: string): string | null {
  for (const entry of UNSUPPORTED_COUNTRIES) {
    if (entry.regex.test(normalized)) return entry.displayName
  }
  return null
}

function detectDestinationCountry(normalized: string): TransferCountryCode | null {
  const destinationPhrase = normalized.match(
    /\b(?:a|en|hacia|para)\s+(?:(?:mi|un|una)\s+\w+\s+(?:en|de)\s+)?(chile|argentina|peru|brasil|brazil|mexico|colombia|estados unidos|ee\.?uu\.?|usa)\b/,
  )
  const targetToken = destinationPhrase?.[1] ?? normalized

  if (/\b(chile|chilen[oa]s?|clp)\b/.test(targetToken)) return 'CL'
  if (/\b(argentina|argentin[oa]s?|ars)\b/.test(targetToken)) return 'AR'
  if (/\b(peru|peruan[oa]s?|pen|soles)\b/.test(targetToken)) return 'PE'
  if (/\b(brasil|brazil|brasilen[oa]s?|brl|reales)\b/.test(targetToken)) return 'BR'
  if (/\b(mexico|mexican[oa]s?|mxn)\b/.test(targetToken)) return 'MX'
  if (/\b(colombia|colombian[oa]s?)\b/.test(targetToken)) return 'CO'
  if (/\b(estados unidos|ee\.?uu\.?|usa)\b/.test(targetToken)) return 'US'

  if (/\b(chile|chilen[oa]s?)\b/.test(normalized)) return 'CL'
  if (/\b(argentina|argentin[oa]s?)\b/.test(normalized)) return 'AR'
  if (/\b(peru|peruan[oa]s?)\b/.test(normalized)) return 'PE'
  if (/\b(brasil|brazil|brasilen[oa]s?)\b/.test(normalized)) return 'BR'
  if (/\b(mexico|mexican[oa]s?)\b/.test(normalized)) return 'MX'
  if (/\b(colombia|colombian[oa]s?)\b/.test(normalized)) return 'CO'
  if (/\b(estados unidos|ee\.?uu\.?|usa)\b/.test(normalized)) return 'US'

  return null
}

function detectSourceCurrencyForTransfer(
  normalized: string,
  defaultSourceCurrency: TransferCurrency,
): TransferCurrency {
  const afterAmountMatch = normalized.match(
    /(?:\d{1,3}(?:[.,\s]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(?:mil|millones|millon)?\s*(usdc|usd|dolares|dolar|cop|ars|clp|mxn|brl|pen|pesos?\s+colombianos?|pesos?\s+argentinos?|pesos?\s+chilenos?|pesos?\s+mexicanos?|pesos?|reales|real|soles|sol)?/,
  )
  const unit = afterAmountMatch?.[1]?.trim() ?? ''

  if (unit) {
    if (unit === 'usdc') return 'USDC'
    if (unit === 'usd' || unit === 'dolar' || unit === 'dolares') return 'USD'
    if (unit === 'cop' || /pesos?\s+colombianos?/.test(unit)) return 'COP'
    if (unit === 'ars' || /pesos?\s+argentinos?/.test(unit)) return 'ARS'
    if (unit === 'clp' || /pesos?\s+chilenos?/.test(unit)) return 'CLP'
    if (unit === 'mxn' || /pesos?\s+mexicanos?/.test(unit)) return 'MXN'
    if (unit === 'brl' || unit === 'real' || unit === 'reales') return 'BRL'
    if (unit === 'pen' || unit === 'sol' || unit === 'soles') return 'PEN'
    if (/^pesos?$/.test(unit)) return defaultSourceCurrency
  }

  if (/\busdc\b/.test(normalized) && !/\b(?:a|en|para)\s+usdc\b/.test(normalized)) return 'USDC'
  if (/\b(?:usd|dolares|dolar)\b/.test(normalized) && !/\b(?:a|en|para)\s+(?:usd|dolares|dolar)\b/.test(normalized)) {
    return 'USD'
  }
  if (/\bcop\b/.test(normalized) && !/\b(?:a|en|para)\s+cop\b/.test(normalized)) return 'COP'

  return defaultSourceCurrency
}

function detectCurrenciesPairForFx(
  normalized: string,
  defaultSourceCurrency: TransferCurrency,
): { source: TransferCurrency; target: TransferCurrency } | null {
  const patterns: readonly { currency: TransferCurrency; regex: RegExp }[] = [
    { currency: 'USDC', regex: /\busdc\b/g },
    { currency: 'USD', regex: /\b(?:usd|dolares|dolar)\b/g },
    { currency: 'COP', regex: /\b(?:cop|pesos?\s+colombianos?)\b/g },
    { currency: 'ARS', regex: /\b(?:ars|pesos?\s+argentinos?)\b/g },
    { currency: 'CLP', regex: /\b(?:clp|pesos?\s+chilenos?)\b/g },
    { currency: 'MXN', regex: /\b(?:mxn|pesos?\s+mexicanos?)\b/g },
    { currency: 'BRL', regex: /\b(?:brl|reales|real)\b/g },
    { currency: 'PEN', regex: /\b(?:pen|soles|sol)\b/g },
  ]

  const positioned: { index: number; currency: TransferCurrency }[] = []
  for (const item of patterns) {
    let m: RegExpExecArray | null = item.regex.exec(normalized)
    while (m !== null) {
      positioned.push({ index: m.index, currency: item.currency })
      m = item.regex.exec(normalized)
    }
  }
  positioned.sort((a, b) => a.index - b.index)

  const unique: TransferCurrency[] = []
  for (const item of positioned) {
    if (!unique.includes(item.currency)) unique.push(item.currency)
  }

  if (unique.length >= 2) {
    return { source: unique[0], target: unique[1] }
  }

  if (unique.length === 1) {
    const destCountry = detectDestinationCountry(normalized)
    if (destCountry) {
      const target = getCorridorByCountry(destCountry).currency
      if (target !== unique[0]) return { source: unique[0], target }
    }
    if (/\bpesos?\b/.test(normalized) && unique[0] !== defaultSourceCurrency) {
      return { source: unique[0], target: defaultSourceCurrency }
    }
    if (unique[0] !== defaultSourceCurrency) {
      return { source: unique[0], target: defaultSourceCurrency }
    }
    return { source: 'USD', target: defaultSourceCurrency }
  }

  return null
}

interface MentionedUnregisteredRecipient {
  readonly displayLabel: string
  readonly conversationalPhrase: string
}

function extractUnregisteredRecipientMention(normalized: string): MentionedUnregisteredRecipient | null {
  const relationPatterns: readonly {
    readonly regex: RegExp
    readonly displayLabel: string
    readonly conversationalPhrase: string
  }[] = [
    { regex: /\b(?:mi\s+)?hermana\b/, displayLabel: 'Mi hermana', conversationalPhrase: 'tu hermana' },
    { regex: /\b(?:mi\s+)?prima\b/, displayLabel: 'Mi prima', conversationalPhrase: 'tu prima' },
    { regex: /\b(?:mi\s+)?primo\b/, displayLabel: 'Mi primo', conversationalPhrase: 'tu primo' },
    { regex: /\b(?:mi\s+)?papa\b|\b(?:mi\s+)?padre\b/, displayLabel: 'Mi papá', conversationalPhrase: 'tu papá' },
    { regex: /\b(?:mi\s+)?tia\b/, displayLabel: 'Mi tía', conversationalPhrase: 'tu tía' },
    { regex: /\b(?:mi\s+)?tio\b/, displayLabel: 'Mi tío', conversationalPhrase: 'tu tío' },
    { regex: /\b(?:mi\s+)?abuela\b/, displayLabel: 'Mi abuela', conversationalPhrase: 'tu abuela' },
    { regex: /\b(?:mi\s+)?abuelo\b/, displayLabel: 'Mi abuelo', conversationalPhrase: 'tu abuelo' },
    { regex: /\b(?:mi\s+)?esposa\b|\b(?:mi\s+)?novia\b|\b(?:mi\s+)?pareja\b/, displayLabel: 'Mi pareja', conversationalPhrase: 'tu pareja' },
    { regex: /\b(?:mi\s+)?esposo\b|\b(?:mi\s+)?novio\b/, displayLabel: 'Mi pareja', conversationalPhrase: 'tu pareja' },
    { regex: /\b(?:mi\s+)?hija\b/, displayLabel: 'Mi hija', conversationalPhrase: 'tu hija' },
    { regex: /\b(?:mi\s+)?hijo\b/, displayLabel: 'Mi hijo', conversationalPhrase: 'tu hijo' },
    { regex: /\b(?:un|mi)\s+amigo\b/, displayLabel: 'Un amigo', conversationalPhrase: 'ese amigo' },
    { regex: /\b(?:una|mi)\s+amiga\b/, displayLabel: 'Una amiga', conversationalPhrase: 'esa amiga' },
  ]

  for (const item of relationPatterns) {
    if (item.regex.test(normalized)) {
      return {
        displayLabel: item.displayLabel,
        conversationalPhrase: item.conversationalPhrase,
      }
    }
  }

  const namedMatch = normalized.match(/\b(?:a|para)\s+([a-z]{3,16})\b/)
  if (namedMatch) {
    const candidate = namedMatch[1]
    const blockedWords = new Set([
      'mi',
      'un',
      'una',
      'el',
      'la',
      'los',
      'las',
      'alguien',
      'chile',
      'argentina',
      'peru',
      'brasil',
      'brazil',
      'mexico',
      'colombia',
      'estados',
      'china',
      'japon',
      'espana',
      'europa',
      'usd',
      'usdc',
      'cop',
      'clp',
      'ars',
      'mxn',
      'brl',
      'pen',
      'dolares',
      'pesos',
      'cuenta',
      'saldo',
      'nuevo',
      'nueva',
    ])
    if (!blockedWords.has(candidate)) {
      const capitalized = candidate.charAt(0).toUpperCase() + candidate.slice(1)
      return {
        displayLabel: capitalized,
        conversationalPhrase: capitalized,
      }
    }
  }

  return null
}

function findRegisteredContactStrict(normalized: string) {
  if (/\b(mama|madre|mami)\b/.test(normalized)) {
    return SIMULATED_CONTACTS.find((c) => c.id === 'contact-mama-cl')
  }
  if (/\bhermano\b/.test(normalized)) {
    return SIMULATED_CONTACTS.find((c) => c.id === 'contact-carlos-mx')
  }
  return SIMULATED_CONTACTS.find((contact) => {
    const contactNorm = normalizeAssistantText(contact.name)
    const firstWord = contactNorm.split(/[\s(]/)[0]
    const matchesFirstName =
      firstWord.length >= 4 && new RegExp(`\\b${firstWord}\\b`).test(normalized)
    const matchesTag = normalized.includes(contact.nexoraTag.toLowerCase())
    return matchesFirstName || matchesTag
  })
}

function capitalizeFirstName(name?: string): string | undefined {
  const trimmed = name?.trim()
  if (!trimmed) return undefined
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

export function createInitialAssistantMessages(userFirstName?: string): readonly AssistantMessage[] {
  const formattedName = capitalizeFirstName(userFirstName)
  const greeting = formattedName
    ? `¡Hola, ${formattedName}! Qué bueno escucharte.`
    : '¡Hola! Qué bueno escucharte.'
  return [
    {
      id: 'welcome-assistant',
      role: 'assistant',
      text: `${greeting} Soy tu contador Nexora en modo En vivo. Cuéntame con total confianza si te llegó un dinero, si tienes dudas sobre qué hacer con él, si quieres revisar un mensaje sospechoso o preparar un envío. Nunca moveré tu plata sin tu confirmación.`,
      timestamp: currentTimeLabel(),
    },
  ]
}

export function processAssistantPrompt(
  prompt: string,
  defaultSourceCurrency: TransferCurrency = 'COP',
  userFirstName?: string,
): AssistantMessage {
  const cleanPrompt = prompt.trim()
  const normalized = normalizeAssistantText(cleanPrompt)
  const formattedName = capitalizeFirstName(userFirstName)
  const namePrefix = formattedName ? `${formattedName}, ` : ''
  const hiName = formattedName ? `¡Hola, ${formattedName}!` : '¡Hola!'
  const friendlyName = formattedName || 'amigo'

  // 1. Intención de seguridad / anti-estafas
  const isSafetyIntent =
    /\b(seguro|estafa|fraude|sospechos|mensaje|whatsapp|sms|qr|enlace|link|urgente|numero nuevo|me piden plata|me piden dinero|premio)\b/.test(
      normalized,
    )

  if (isSafetyIntent) {
    return {
      id: createId('msg'),
      role: 'assistant',
      text: `Hiciste muy bien en consultar antes de actuar, ${friendlyName}. Si alguien te pide dinero con urgencia, desde un número nuevo o con un enlace extraño, frena un momento. Podemos analizarlo ahora mismo en el Escudo Anti-Estafas.`,
      timestamp: currentTimeLabel(),
      protectionCard: {
        title: 'Revisar en Escudo Anti-Estafas',
        summary: 'Analiza mensajes de WhatsApp/SMS, códigos QR o facturas para detectar señales de engaño.',
        prefillText: cleanPrompt.length > 42 ? cleanPrompt : undefined,
      },
    }
  }

  // 2. Respuesta a chip contextual: "Sumar a mi saldo"
  const isAddToBalanceIntent =
    /\b(sumar|sumarlo|agregar|acreditar|guardar)\b.*\b(saldo|billetera|cuenta)\b/.test(normalized)

  if (isAddToBalanceIntent) {
    const amount = parseAmountFromText(normalized) ?? (defaultSourceCurrency === 'COP' ? 40000 : 25)
    const currency = detectSourceCurrencyForTransfer(normalized, defaultSourceCurrency)
    return {
      id: createId('msg'),
      role: 'assistant',
      text: `¡Me parece una decisión súper ordenada, ${friendlyName}! Preparé este ingreso simulado de ${formatMoney(amount, currency)} para que tú lo confirmes y se sume al instante a tu saldo disponible.`,
      timestamp: currentTimeLabel(),
      topUpCard: {
        amount,
        currency,
        title: `Sumar ${formatMoney(amount, currency)} a tu saldo`,
        summary: 'Movimiento simulado en memoria · Solo se acredita si tú confirmas.',
      },
      quickReplies: [
        {
          id: 'qr-split-after-sum',
          label: 'Ver cómo dividirlo',
          prompt: `Muéstrame cómo dividir esos ${amount} ${currency} entre ahorro y gastos`,
        },
        {
          id: 'qr-send-after-sum',
          label: 'Preparar un envío',
          prompt: `Sí, quiero enviar una parte de esos ${amount} ${currency}`,
        },
      ],
    }
  }

  // 3. Respuesta a chip contextual: "Ver cómo dividirlo"
  const isSplitPlanIntent = /\b(dividir|dividirlo|repartir|distribuir|presupuesto)\b/.test(normalized)

  if (isSplitPlanIntent) {
    const amount = parseAmountFromText(normalized) ?? (defaultSourceCurrency === 'COP' ? 40000 : 50)
    const currency = detectSourceCurrencyForTransfer(normalized, defaultSourceCurrency)
    const savePart = Math.round(amount * 0.4)
    const expensesPart = Math.round(amount * 0.4)
    const goalPart = Math.max(0, amount - savePart - expensesPart)
    const usdcRoutes = compareTransferRoutes(savePart, currency, 'USDC')
    const usdcEq = formatMoney(usdcRoutes[0].recipientAmount, 'USDC')

    return {
      id: createId('msg'),
      role: 'assistant',
      text: `Mira una división práctica para tus ${formatMoney(amount, currency)}, ${friendlyName}: guarda ${formatMoney(savePart, currency)} en dólares digitales (aprox. ${usdcEq}) para protegerte de la inflación, deja ${formatMoney(expensesPart, currency)} en tu saldo para gastos cercanos y separa ${formatMoney(goalPart, currency)} para una meta o apoyo familiar. ¿Cómo te suena esta idea?`,
      timestamp: currentTimeLabel(),
      quickReplies: [
        {
          id: 'qr-sum-after-split',
          label: 'Sumar a mi saldo',
          prompt: `Quiero sumar esos ${amount} ${currency} a mi saldo`,
        },
        {
          id: 'qr-send-after-split',
          label: 'Sí, quiero enviarlo',
          prompt: `Sí, quiero enviar ${goalPart} ${currency} a alguien`,
        },
      ],
    }
  }

  // 3.5. Intención de inversión / hacer crecer el dinero / rendimiento / portafolio
  const isInvestmentIntent =
    /\b(invertir|inversion|inversiones|hacer crecer|crecer mi plata|crecer mi dinero|rendimiento|rendimientos|rentabilidad|portafolio|donde meto mi plata|donde pongo mi plata|donde meto mi dinero|donde pongo mi dinero|acciones|fondos|cdt|cdts)\b/.test(
      normalized,
    )

  if (isInvestmentIntent) {
    const amount = parseAmountFromText(normalized)
    const sourceCurrency = detectSourceCurrencyForTransfer(normalized, defaultSourceCurrency)
    const amountPhrase = amount ? ` con ${formatMoney(amount, sourceCurrency)}` : ''

    return {
      id: createId('msg'),
      role: 'assistant',
      text: `¡Excelente iniciativa, ${friendlyName}! Para empezar${amountPhrase} sin apuros, lo más sano es definir primero tu objetivo y nivel de riesgo: combinar estabilidad en dólares digitales con opciones según tu plazo. Recuerda que yo te oriento, pero tú siempre tienes el control y decides antes de mover tu plata.`,
      timestamp: currentTimeLabel(),
      investmentCard: {
        badge: 'Inversión asistida · Simulado',
        title: 'Explora perfiles y escenarios de inversión',
        summary:
          'Compara portafolios conservadores, balanceados y de crecimiento según tus metas, sin arriesgar dinero real.',
      },
    }
  }

  // 4. SEPARACIÓN ESTRICTA: Consejo / duda / ingreso reportado vs orden directa de envío
  // Si hay frases de duda, pregunta o relato de ingreso, NUNCA crear borrador de transferencia ni asignar destinatario.
  const hasAdviceOrDoubtCue =
    /\b(me llegaron|me llego|recibi|me pagaron|estaba trabajando|gane|no se que hacer|que me recomiendas|que opinas|que deberia|deberia|sera que|tu que dices|que hago|consejo|vale la pena|mejor ahorrar|ahorrar|ahorro|inflacion)\b/.test(
      normalized,
    ) && !/\b(cuanto son|cuanto es|convertir|conversion|tasa)\b/.test(normalized)

  if (hasAdviceOrDoubtCue) {
    const amount = parseAmountFromText(normalized)
    const sourceCurrency = detectSourceCurrencyForTransfer(normalized, defaultSourceCurrency)
    const usdcPreview = amount
      ? formatMoney(compareTransferRoutes(amount, sourceCurrency, 'USDC')[0].recipientAmount, 'USDC')
      : null

    const amountMention = amount ? formatMoney(amount, sourceCurrency) : 'ese dinero'
    const amountForPrompt = amount ? `${amount} ${sourceCurrency}` : defaultSourceCurrency === 'COP' ? '40000 COP' : '50 USD'

    const text = amount
      ? `¡Qué bueno, ${friendlyName}! Felicitaciones por esos ${amountMention}. No tienes que apresurarte a gastarlos ni enviarlos hoy: puedes sumarlos a tu saldo disponible, separar una parte en dólares digitales (ese monto equivale hoy a ~${usdcPreview}) para proteger tu plata de la inflación, o destinar una parte a alguien si lo necesitas. ¿Qué te gustaría hacer primero?`
      : `Te escucho, ${friendlyName}. Antes de mover tu plata, pensemos con calma qué te conviene más: puedes sumarla a tu saldo para tener respaldo, proteger una parte en dólares digitales (USDC) frente a la inflación, o preparar un envío si ya tienes a alguien en mente. ¿Por cuál opción empezamos?`

    return {
      id: createId('msg'),
      role: 'assistant',
      text,
      timestamp: currentTimeLabel(),
      quickReplies: [
        {
          id: 'qr-sum-balance',
          label: 'Sumar a mi saldo',
          prompt: `Quiero sumar esos ${amountForPrompt} a mi saldo`,
        },
        {
          id: 'qr-split-money',
          label: 'Ver cómo dividirlo',
          prompt: `Muéstrame cómo dividir esos ${amountForPrompt} entre ahorro y gastos`,
        },
        {
          id: 'qr-yes-send',
          label: 'Sí, quiero enviarlo',
          prompt: `Sí, quiero enviar ${amountForPrompt} a alguien`,
        },
      ],
    }
  }

  // 5. Intención directa y clara de envío / transferencia
  const isDirectTransferIntent =
    /\b(enviar|envia|enviale|enviame|mandar|manda|mandale|transferir|transfiere|pasar|pasa|pasale|girar|remesa)\b/.test(
      normalized,
    )

  if (isDirectTransferIntent) {
    const parsedAmount = parseAmountFromText(normalized) ?? (defaultSourceCurrency === 'COP' ? 250000 : 100)
    const sourceCurrency = detectSourceCurrencyForTransfer(normalized, defaultSourceCurrency)
    const unsupportedCountry = detectUnsupportedCountry(normalized)

    if (unsupportedCountry) {
      const usdcDraft: TransferDraft = {
        sourceCurrency,
        targetCurrency: 'USDC',
        targetCountryCode: 'US',
        amount: parsedAmount,
        recipientName: '',
        recipientTag: '@',
        isNewRecipient: true,
        routeId: 'nexora_usdc',
        note: `Alternativa global USDC hacia ${unsupportedCountry}`,
        sourceLabel: 'Asistente virtual',
      }
      const usdcRoutes = compareTransferRoutes(usdcDraft.amount, usdcDraft.sourceCurrency, 'USDC')
      const usdcBest = usdcRoutes[0]

      return {
        id: createId('msg'),
        role: 'assistant',
        text: `${namePrefix}por ahora Nexora tiene envíos directos a moneda local en Colombia, Chile, Argentina, México, Brasil, Perú y Estados Unidos, así que todavía no contamos con corredor directo a ${unsupportedCountry}. Si la persona puede recibir dólares digitales (USDC), te dejé un borrador alternativo por ${formatMoney(parsedAmount, sourceCurrency)} (~${formatMoney(usdcBest.recipientAmount, 'USDC')}). ¿Quieres revisarlo o prefieres elegir otro país?`,
        timestamp: currentTimeLabel(),
        transferDraft: usdcDraft,
        transferSummary: {
          estimatedReceiveText: formatMoney(usdcBest.recipientAmount, 'USDC'),
          routeName: usdcBest.name,
          estimatedTime: usdcBest.estimatedTime,
        },
      }
    }

    const detectedCountry = detectDestinationCountry(normalized)
    const matchedContact = findRegisteredContactStrict(normalized)
    const unregisteredMention = matchedContact ? null : extractUnregisteredRecipientMention(normalized)
    const tagMatch = cleanPrompt.match(/@[a-zA-Z0-9._-]+/)
    const explicitTargetUsd = /\b(?:a|en|para)\s+(?:usd|dolares|dolar)\b/.test(normalized)
    const explicitTargetUsdc = /\b(?:a|en|para)\s+usdc\b/.test(normalized)

    // Si el usuario solo dijo "Sí, quiero enviar X a alguien" sin destino ni destinatario aún, preguntar en vez de inventar
    if (
      !matchedContact &&
      !unregisteredMention &&
      !detectedCountry &&
      !tagMatch &&
      !explicitTargetUsd &&
      !explicitTargetUsdc
    ) {
      return {
        id: createId('msg'),
        role: 'assistant',
        text: `¡Listo, ${friendlyName}! Para preparar el borrador por ${formatMoney(parsedAmount, sourceCurrency)}, dime a quién se lo quieres enviar y en qué país está (por ejemplo: "a mi mamá en Chile" o "a mi hermana en México").`,
        timestamp: currentTimeLabel(),
        quickReplies: [
          {
            id: 'qr-send-mom-cl',
            label: 'A mi mamá en Chile',
            prompt: `Enviar ${parsedAmount} ${sourceCurrency} a mi mamá en Chile`,
          },
          {
            id: 'qr-send-new-mx',
            label: 'A mi hermana en México',
            prompt: `Enviar ${parsedAmount} ${sourceCurrency} a mi hermana en México`,
          },
        ],
      }
    }

    let targetCountryCode: TransferCountryCode =
      detectedCountry ?? matchedContact?.countryCode ?? (explicitTargetUsd || explicitTargetUsdc ? 'US' : 'CL')
    let targetCurrency: TransferCurrency = explicitTargetUsdc
      ? 'USDC'
      : explicitTargetUsd
        ? 'USD'
        : getCorridorByCountry(targetCountryCode).currency

    if (matchedContact && !detectedCountry && !explicitTargetUsd && !explicitTargetUsdc) {
      targetCountryCode = matchedContact.countryCode
      targetCurrency = matchedContact.currency
    }

    const targetCorridor = getCorridorByCurrency(targetCurrency)

    const isNewRecipient = !matchedContact
    const recipientName = matchedContact
      ? matchedContact.name
      : unregisteredMention?.displayLabel ?? (tagMatch ? `Contacto ${tagMatch[0]}` : '')
    const recipientTag = matchedContact ? matchedContact.nexoraTag : tagMatch?.[0] ?? '@'

    const draft: TransferDraft = {
      sourceCurrency,
      targetCurrency,
      targetCountryCode,
      amount: parsedAmount,
      recipientId: matchedContact?.id,
      recipientName,
      recipientTag,
      isNewRecipient,
      routeId: 'nexora_usdc',
      note: 'Preparado desde el Asistente Nexora',
      sourceLabel: 'Asistente virtual',
    }

    const routes = compareTransferRoutes(draft.amount, draft.sourceCurrency, draft.targetCurrency)
    const recommended = routes[0]

    if (isNewRecipient) {
      const whoText = unregisteredMention
        ? `a ${unregisteredMention.conversationalPhrase} en ${targetCorridor.countryName}`
        : `ese destinatario en ${targetCorridor.countryName}`
      return {
        id: createId('msg'),
        role: 'assistant',
        text: `No tengo registrada en tu agenda ${whoText}. ¿Quieres que prepare el envío como nuevo destinatario o prefieres darme su Nexora Tag? Ya te dejé el borrador con ${formatMoney(draft.amount, draft.sourceCurrency)} hacia ${targetCorridor.countryName} (${draft.targetCurrency}) en modo nuevo destinatario para que completes el tag y lo revises con pausa de seguridad.`,
        timestamp: currentTimeLabel(),
        transferDraft: draft,
        transferSummary: {
          estimatedReceiveText: formatMoney(recommended.recipientAmount, draft.targetCurrency),
          routeName: recommended.name,
          estimatedTime: recommended.estimatedTime,
        },
      }
    }

    return {
      id: createId('msg'),
      role: 'assistant',
      text: `Perfecto, ${friendlyName}. Preparé un borrador para enviar ${formatMoney(draft.amount, draft.sourceCurrency)} a ${draft.recipientName} (${draft.recipientTag}) en ${targetCorridor.countryName}. Con la ${recommended.name} recibiría aproximadamente ${formatMoney(recommended.recipientAmount, draft.targetCurrency)} en ${recommended.estimatedTime}. No envié nada todavía: revísalo y confirma solo si todo está bien.`,
      timestamp: currentTimeLabel(),
      transferDraft: draft,
      transferSummary: {
        estimatedReceiveText: formatMoney(recommended.recipientAmount, draft.targetCurrency),
        routeName: recommended.name,
        estimatedTime: recommended.estimatedTime,
      },
    }
  }

  // 6. Saludo natural personalizado
  const isGreetingOnly =
    /^(hola|buenos dias|buenas tardes|buenas noches|hey|que tal|como estas|saludos)\b/.test(normalized) &&
    normalized.length < 45

  if (isGreetingOnly) {
    return {
      id: createId('msg'),
      role: 'assistant',
      text: `${hiName} Qué bueno escucharte. Soy tu contador Nexora: cuéntame si te llegó algún ingreso y quieres ideas para cuidarlo, si necesitas revisar una tasa de cambio o preparar un envío internacional. ¿En qué te ayudo hoy?`,
      timestamp: currentTimeLabel(),
      quickReplies: [
        {
          id: 'qr-greet-income',
          label: 'Me llegó un ingreso',
          prompt: 'Me llegaron 40.000 pesos, ¿qué opinas?',
        },
        {
          id: 'qr-greet-send',
          label: 'Quiero enviar dinero',
          prompt: 'Enviar 250.000 COP a mi mamá en Chile',
        },
      ],
    }
  }

  // 7. País fuera de corredor mencionado en una consulta general
  const mentionedUnsupported = detectUnsupportedCountry(normalized)
  if (mentionedUnsupported) {
    return {
      id: createId('msg'),
      role: 'assistant',
      text: `${namePrefix}actualmente Nexora opera en corredores de LATAM (Colombia, Chile, Argentina, México, Brasil y Perú) además de Estados Unidos y dólares digitales USDC, por lo que ${mentionedUnsupported} aún no está disponible en moneda local. Si deseas, podemos explorar una transferencia global en USDC. ¿Te gustaría intentarlo?`,
      timestamp: currentTimeLabel(),
    }
  }

  // 8. Intención de conversión / tasa de cambio
  const isFxIntent =
    /\b(cuanto son|cuanto es|convertir|conversion|cambio|tasa|equivalen|valen|dolar|dolares|pesos|reales|soles)\b/.test(
      normalized,
    )

  if (isFxIntent) {
    const amount = parseAmountFromText(normalized) ?? 100
    const pair = detectCurrenciesPairForFx(normalized, defaultSourceCurrency) ?? {
      source: 'USD' as TransferCurrency,
      target: 'ARS' as TransferCurrency,
    }

    const routes = compareTransferRoutes(amount, pair.source, pair.target)
    const best = routes[0]
    const midRate = getMidMarketRate(pair.source, pair.target)
    const targetCorridor = getCorridorByCurrency(pair.target)

    const draft: TransferDraft = {
      sourceCurrency: pair.source,
      targetCurrency: pair.target,
      targetCountryCode: targetCorridor.countryCode,
      amount,
      recipientName: '',
      recipientTag: '@',
      isNewRecipient: true,
      routeId: 'nexora_usdc',
      note: 'Cotización convertida en borrador',
      sourceLabel: 'Asistente virtual',
    }

    return {
      id: createId('msg'),
      role: 'assistant',
      text: `${formatMoney(amount, pair.source)} equivalen hoy (tasa simulada ${formatExchangeRate(midRate, pair.source, pair.target)}) a aproximadamente ${formatMoney(best.recipientAmount, pair.target)} usando ${best.name}. Si quieres enviarlo, te dejé el borrador listo para que agregues el destinatario y lo revises.`,
      timestamp: currentTimeLabel(),
      transferDraft: draft,
      transferSummary: {
        estimatedReceiveText: formatMoney(best.recipientAmount, pair.target),
        routeName: best.name,
        estimatedTime: best.estimatedTime,
      },
    }
  }

  // 9. Respuesta guía cercana y personalizada
  return {
    id: createId('msg'),
    role: 'assistant',
    text: `${hiName} Te escucho. Puedes contarme cómo va tu plata (por ejemplo: "Me llegaron 40.000 pesos, ¿qué opinas?"), pedirme un envío directo o revisar si un mensaje es seguro. Yo te acompaño y preparo borradores; tú siempre decides.`,
    timestamp: currentTimeLabel(),
  }
}
