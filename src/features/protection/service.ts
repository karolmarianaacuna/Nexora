import type {
  DetectedTactic,
  InvoiceOfferExample,
  MessageExample,
  ProtectionAnalysis,
  ProtectionMode,
  QrLinkExample,
  RiskLevel,
} from './models.ts'

export const MESSAGE_EXAMPLES: readonly MessageExample[] = [
  {
    id: 'family-urgency',
    label: 'Estafa de urgencia familiar',
    categoryTag: 'WhatsApp',
    channel: 'WhatsApp · Número desconocido',
    text: 'Hola ma, se me rompió el celular y te escribo desde el número de un amigo. Necesito urgente 350.000 COP en 10 minutos para pagar una grúa. No me llames porque no sirve el micrófono. Transfiere ya a este tag nuevo @pago.rapido99.',
  },
  {
    id: 'fake-investment-x3',
    label: 'Oferta falsa de inversión x3',
    categoryTag: 'SMS / Telegram',
    channel: 'Mensaje promocional',
    text: '¡Oportunidad exclusiva hoy! Multiplica x3 tu dinero en 24 horas con arbitraje garantizado y sin riesgo. Envía 200 USD ahora y recibe 600 USD mañana. Activa tu bono aquí: http://nex0ra-bono.xyz/claim',
  },
  {
    id: 'legit-payment',
    label: 'Mensaje legítimo de cobro',
    categoryTag: 'WhatsApp',
    channel: 'Contacto conocido',
    text: 'Hola, te paso el valor del almuerzo familiar del domingo: quedaron 45.000 COP por persona. Cuando puedas me lo envías a mi Nexora Tag @carlosmendez-MX, sin afán. ¡Un abrazo!',
  },
] as const

export const QR_LINK_EXAMPLES: readonly QrLinkExample[] = [
  {
    id: 'qr-phishing',
    label: 'QR con enlace falso de premio',
    payload: 'http://nex0ra-premio-urgente.xyz/verificar-clave?token=991',
    merchantLabel: 'Supuesto bono de bienvenida',
    visualHint: 'Dominio .xyz sin HTTPS y solicita clave',
  },
  {
    id: 'qr-shortener',
    label: 'Enlace acortado sospechoso',
    payload: 'https://bit.ly/pago-multa-inmediato-24h',
    merchantLabel: 'Aviso urgente de multa',
    visualHint: 'Oculta el destino real del sitio web',
  },
  {
    id: 'qr-safe-cafe',
    label: 'QR verificado de comercio local',
    payload: 'nexora://pay?tag=@cafemontana-CO&amount=18500&currency=COP&verified=true',
    merchantLabel: 'Café Montaña · Comercio verificado',
    visualHint: 'Protocolo interno Nexora con monto claro',
  },
] as const

export const INVOICE_OFFER_EXAMPLES: readonly InvoiceOfferExample[] = [
  {
    id: 'invoice-altered-account',
    label: 'Factura con cuenta cambiada de último minuto',
    documentTitle: 'Factura #F-8841 · Servicio Técnico',
    issuer: 'Soporte Express (correo no oficial)',
    amountText: '$620.000 COP',
    dueText: 'Vence HOY en 1 hora · Recargo inmediato',
    badge: 'Cambio de cuenta',
    extractedText:
      'ATENCIÓN URGENTE: Cambiamos nuestra cuenta bancaria hoy mismo. No pague a la cuenta anterior. Transfiera 620.000 COP de inmediato a una cuenta personal nueva para evitar suspensión y multa inmediata.',
  },
  {
    id: 'offer-crypto-x3',
    label: 'Captura de oferta de rentabilidad x3',
    documentTitle: 'Plan VIP Cripto Garantizado x3',
    issuer: 'Academia FX Flash',
    amountText: 'Invierte US$250 → Recibe US$750',
    dueText: 'Últimos 2 cupos hoy',
    badge: 'Ganancia irreal',
    extractedText:
      'Duplica o triplica x3 tu capital en 48 horas con 100% ganancia garantizada sin riesgo. Envía tu código de verificación y transfiere hoy mismo para reservar el cupo.',
  },
  {
    id: 'invoice-legit-internet',
    label: 'Factura habitual de internet hogar',
    documentTitle: 'Estado de cuenta mensual · Fibra Hogar',
    issuer: 'Conexión Andina S.A.',
    amountText: '$89.900 COP',
    dueText: 'Fecha límite: 15 del mes',
    badge: 'Documento regular',
    extractedText:
      'Resumen mensual de servicio de internet hogar. Plan 300 Megas. Valor a pagar 89.900 COP hasta el 15 del mes mediante los canales habituales de pago.',
  },
] as const

interface HeuristicRule {
  readonly id: string
  readonly label: string
  readonly explanation: string
  readonly severity: 'warning' | 'danger'
  readonly points: number
  readonly patterns: readonly RegExp[]
}

const HEURISTIC_RULES: readonly HeuristicRule[] = [
  {
    id: 'false-urgency',
    label: 'Falsa urgencia o presión de tiempo',
    explanation: 'Busca que actúes rápido sin darte tiempo de pensar ni confirmar.',
    severity: 'danger',
    points: 28,
    patterns: [
      /\burgente\b/i,
      /\bahora mismo\b/i,
      /\bde inmediato\b/i,
      /\ben \d+ minutos?\b/i,
      /\búltima oportunidad\b/i,
      /\búltimos?\s+\d+\s+cupos?\b/i,
      /\bsuspensión\b/i,
      /\bbloqueo inmediato\b/i,
      /\bmulta inmediata\b/i,
      /\bvence hoy\b/i,
    ],
  },
  {
    id: 'impersonation',
    label: 'Posible suplantación de identidad',
    explanation: 'Finge ser un familiar con número nuevo o una entidad oficial para ganar tu confianza.',
    severity: 'danger',
    points: 30,
    patterns: [
      /\bse me rompió el celular\b/i,
      /\bnúmero de un amigo\b/i,
      /\bcambi[eé] de n[uú]mero\b/i,
      /\bno me llames\b/i,
      /\bno sirve el micr[oó]fono\b/i,
      /\bcambiamos nuestra cuenta\b/i,
      /\bsoporte t[eé]cnico\b/i,
      /\bcuenta personal nueva\b/i,
      /\btag nuevo\b/i,
    ],
  },
  {
    id: 'unrealistic-return',
    label: 'Promesa de ganancia irreal',
    explanation: 'Ninguna inversión seria garantiza duplicar o triplicar dinero en horas y sin riesgo.',
    severity: 'danger',
    points: 35,
    patterns: [
      /\bx3\b/i,
      /\bx2\b/i,
      /\btriplica\b/i,
      /\bduplica\b/i,
      /\bmultiplica\b/i,
      /\bgarantizad[oa]\b/i,
      /\bsin riesgo\b/i,
      /\b300%\b/i,
      /\ben 24 horas\b/i,
      /\ben 48 horas\b/i,
      /\bbono\b.*\bclaim\b/i,
    ],
  },
  {
    id: 'sensitive-data-request',
    label: 'Solicitud de códigos o claves privadas',
    explanation: 'Ni Nexora ni un familiar legítimo necesitan tu contraseña, PIN ni código de verificación.',
    severity: 'danger',
    points: 35,
    patterns: [
      /\bc[oó]digo de verificaci[oó]n\b/i,
      /\bverificar-clave\b/i,
      /\bcontrase[ñn]a\b/i,
      /\bclave\b/i,
      /\botp\b/i,
      /\bpin\b/i,
      /\btoken=\d+/i,
      /\bcvv\b/i,
    ],
  },
  {
    id: 'suspicious-link',
    label: 'Enlace o dominio sospechoso',
    explanation: 'Usa direcciones acortadas, sin cifrado seguro o imitaciones de marcas conocidas.',
    severity: 'danger',
    points: 32,
    patterns: [
      /http:\/\//i,
      /bit\.ly|tinyurl\.com|cutt\.ly/i,
      /nex0ra|bancol0mbia|bel0-/i,
      /\.(xyz|top|click|ru|tk)(\/|$)/i,
      /premio|regalo|claim|urgente/i,
    ],
  },
  {
    id: 'third-party-payment',
    label: 'Presión para pagar a cuenta desconocida',
    explanation: 'Pide transferir a un destinatario distinto al habitual y evita canales de confirmación.',
    severity: 'warning',
    points: 20,
    patterns: [
      /\btransfiere ya\b/i,
      /\bm[aá]ndalo a este\b/i,
      /\bno pague a la cuenta anterior\b/i,
      /\b@pago\.rapido/i,
      /\benv[ií]a \d+ usd ahora\b/i,
    ],
  },
]

function normalizeSnippet(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ')
  if (cleaned.length <= 160) return cleaned
  return `${cleaned.slice(0, 157)}...`
}

export function analyzeProtectionInput(mode: ProtectionMode, rawInput: string): ProtectionAnalysis {
  const text = rawInput.trim()

  if (!text) {
    return {
      mode,
      riskLevel: 'low',
      riskScore: 0,
      headline: 'Listo para analizar',
      plainExplanation: 'Pega un mensaje, un enlace o elige un ejemplo para revisar posibles señales de estafa.',
      tactics: [],
      recommendedActions: [
        'Tómate un minuto antes de enviar dinero ante cualquier mensaje inesperado.',
      ],
      analyzedSnippet: '',
    }
  }

  // Enlace verificado interno simulado de Nexora
  if (mode === 'qr_link' && /^nexora:\/\/pay\?/i.test(text) && /verified=true/i.test(text)) {
    return {
      mode,
      riskLevel: 'low',
      riskScore: 8,
      headline: 'Riesgo bajo · QR interno verificado',
      plainExplanation:
        'Este código usa el formato verificado de Nexora, muestra el comercio y el monto con claridad, y no te redirige a páginas externas.',
      tactics: [
        {
          id: 'verified-qr',
          label: 'Sin señales de manipulación',
          explanation: 'No se detectaron enlaces externos, acortadores ni solicitudes de claves.',
          severity: 'info',
        },
      ],
      recommendedActions: [
        'Confirma en pantalla que el nombre del comercio y el monto coincidan con tu compra.',
        'Recuerda que tú siempre apruebas el pago manualmente.',
      ],
      analyzedSnippet: normalizeSnippet(text),
    }
  }

  const tactics: DetectedTactic[] = []
  let score = 0

  for (const rule of HEURISTIC_RULES) {
    // Evitar disparar "suspicious-link" por palabras sueltas si no hay URL o modo QR
    if (rule.id === 'suspicious-link' && mode !== 'qr_link' && !/(https?:\/\/|www\.|\.[a-z]{2,4}\/)/i.test(text)) {
      continue
    }
    const matched = rule.patterns.some((pattern) => pattern.test(text))
    if (matched) {
      score += rule.points
      tactics.push({
        id: rule.id,
        label: rule.label,
        explanation: rule.explanation,
        severity: rule.severity,
      })
    }
  }

  // Señales adicionales para modo QR / Enlace genérico sin https
  if (mode === 'qr_link' && !/^https:\/\//i.test(text) && !/^nexora:\/\//i.test(text) && tactics.length === 0) {
    score += 22
    tactics.push({
      id: 'unencrypted-or-unknown-link',
      label: 'Destino web sin verificación clara',
      explanation: 'El enlace no comienza con un protocolo verificado y podría llevarte a un sitio falso.',
      severity: 'warning',
    })
  }

  const clampedScore = Math.min(98, Math.max(6, score))

  let riskLevel: RiskLevel = 'low'
  if (clampedScore >= 55) riskLevel = 'high'
  else if (clampedScore >= 25) riskLevel = 'medium'

  if (riskLevel === 'high') {
    return {
      mode,
      riskLevel,
      riskScore: clampedScore,
      headline: 'Riesgo alto · Probable intento de estafa',
      plainExplanation:
        'Detectamos varias señales típicas de engaño financiero. Te recomendamos frenar por completo y no enviar dinero ni abrir enlaces hasta verificar por tu cuenta.',
      tactics,
      recommendedActions: [
        'Pausa y verifica llamando a tu familiar o empresa a su número habitual (no al número nuevo).',
        'No compartas códigos de verificación, contraseñas ni datos de tu tarjeta.',
        'No hagas clic en el enlace ni transfieras a cuentas o tags desconocidos.',
        'Bloquea y reporta el contacto si insiste en presionarte.',
      ],
      analyzedSnippet: normalizeSnippet(text),
    }
  }

  if (riskLevel === 'medium') {
    return {
      mode,
      riskLevel,
      riskScore: clampedScore,
      headline: 'Riesgo medio · Conviene verificar antes',
      plainExplanation:
        'Encontramos al menos una señal que merece precaución. Antes de mover tu dinero, confirma los datos por un segundo canal confiable.',
      tactics,
      recommendedActions: [
        'Confirma el monto y el destinatario hablando directamente con la persona o comercio.',
        'Verifica que la dirección web pertenezca al sitio oficial.',
        'Nunca transfieras bajo presión de tiempo.',
      ],
      analyzedSnippet: normalizeSnippet(text),
    }
  }

  return {
    mode,
    riskLevel: 'low',
    riskScore: clampedScore,
    headline: 'Riesgo bajo · Sin señales claras de estafa',
    plainExplanation:
      'El contenido usa un tono tranquilo, no pide claves privadas ni te presiona con urgencias irreales. Aun así, revisa siempre el nombre del destinatario antes de enviar.',
    tactics: [
      {
        id: 'calm-tone',
        label: 'Sin tácticas de manipulación detectadas',
        explanation: 'No aparecen amenazas, promesas irreales ni enlaces engañosos.',
        severity: 'info',
      },
    ],
    recommendedActions: [
      'Confirma que conoces al destinatario y que el monto sea el acordado.',
      'Recuerda: en Nexora siempre revisas el Espejo Financiero antes de confirmar.',
    ],
    analyzedSnippet: normalizeSnippet(text),
  }
}
