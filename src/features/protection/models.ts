export type ProtectionMode = 'message' | 'qr_link' | 'invoice_offer'

export type RiskLevel = 'low' | 'medium' | 'high'

export interface DetectedTactic {
  readonly id: string
  readonly label: string
  readonly explanation: string
  readonly severity: 'info' | 'warning' | 'danger'
}

export interface ProtectionAnalysis {
  readonly mode: ProtectionMode
  readonly riskLevel: RiskLevel
  readonly riskScore: number
  readonly headline: string
  readonly plainExplanation: string
  readonly tactics: readonly DetectedTactic[]
  readonly recommendedActions: readonly string[]
  readonly analyzedSnippet: string
}

export interface MessageExample {
  readonly id: string
  readonly label: string
  readonly categoryTag: string
  readonly channel: string
  readonly text: string
}

export interface QrLinkExample {
  readonly id: string
  readonly label: string
  readonly payload: string
  readonly merchantLabel: string
  readonly visualHint: string
}

export interface InvoiceOfferExample {
  readonly id: string
  readonly label: string
  readonly documentTitle: string
  readonly issuer: string
  readonly amountText: string
  readonly dueText: string
  readonly extractedText: string
  readonly badge: string
}
