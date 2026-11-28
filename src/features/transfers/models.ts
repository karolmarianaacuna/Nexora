export type TransferCurrency = 'COP' | 'ARS' | 'BRL' | 'CLP' | 'MXN' | 'PEN' | 'USD' | 'USDC'

export type TransferCountryCode = 'CO' | 'AR' | 'BR' | 'CL' | 'MX' | 'PE' | 'US'

export type TransferRouteId = 'nexora_usdc' | 'remitter' | 'bank_swift'

export interface CorridorInfo {
  readonly countryCode: TransferCountryCode
  readonly countryName: string
  readonly currency: TransferCurrency
  readonly currencyName: string
  readonly locale: string
  readonly symbol: string
  readonly usdRate: number
  readonly decimals: number
}

export interface SimulatedContact {
  readonly id: string
  readonly name: string
  readonly relation: string
  readonly nexoraTag: string
  readonly countryCode: TransferCountryCode
  readonly currency: TransferCurrency
  readonly verified: boolean
}

export interface TransferDraft {
  readonly sourceCurrency: TransferCurrency
  readonly targetCurrency: TransferCurrency
  readonly targetCountryCode: TransferCountryCode
  readonly amount: number
  readonly recipientId?: string
  readonly recipientName: string
  readonly recipientTag: string
  readonly isNewRecipient: boolean
  readonly routeId?: TransferRouteId
  readonly note?: string
  readonly sourceLabel?: string
}

export interface RouteComparison {
  readonly id: TransferRouteId
  readonly name: string
  readonly subtitle: string
  readonly recommended: boolean
  readonly estimatedTime: string
  readonly feeInSource: number
  readonly feeInUsd: number
  readonly appliedRate: number
  readonly recipientAmount: number
  readonly totalDebitInSource: number
  readonly savingsVsBankInSource: number
  readonly savingsVsRemitterInSource: number
  readonly highlights: readonly string[]
}

export type TrafficLightStatus = 'green' | 'amber' | 'red'

export interface TrafficLightCheck {
  readonly id: string
  readonly label: string
  readonly detail: string
  readonly status: 'ok' | 'warn' | 'error'
}

export interface FinancialMirror {
  readonly sourceCurrency: TransferCurrency
  readonly targetCurrency: TransferCurrency
  readonly sendAmount: number
  readonly feeAmount: number
  readonly totalDebit: number
  readonly appliedRate: number
  readonly recipientAmount: number
  readonly usdEquivalent: number
  readonly requiresHumanPause: boolean
  readonly humanPauseReasons: readonly string[]
  readonly trafficLight: {
    readonly status: TrafficLightStatus
    readonly title: string
    readonly summary: string
    readonly checks: readonly TrafficLightCheck[]
  }
}

export interface SimulatedTransferReceipt {
  readonly referenceCode: string
  readonly createdAt: string
  readonly senderTag: string
  readonly recipientName: string
  readonly recipientTag: string
  readonly targetCountryName: string
  readonly routeName: string
  readonly estimatedTime: string
  readonly sourceCurrency: TransferCurrency
  readonly targetCurrency: TransferCurrency
  readonly sendAmount: number
  readonly feeAmount: number
  readonly totalDebit: number
  readonly appliedRate: number
  readonly recipientAmount: number
  readonly savingsVsBankInSource: number
  readonly note: string
}
