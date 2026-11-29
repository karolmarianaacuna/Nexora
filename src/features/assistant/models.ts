import type { TransferCurrency, TransferDraft } from '../transfers/models.ts'

export type AssistantMessageRole = 'assistant' | 'user'

export interface AssistantProtectionCard {
  readonly title: string
  readonly summary: string
  readonly prefillText?: string
}

export interface AssistantTopUpCard {
  readonly amount: number
  readonly currency: TransferCurrency
  readonly title: string
  readonly summary: string
}

export interface AssistantInvestmentCard {
  readonly badge: string
  readonly title: string
  readonly summary: string
}

export interface QuickCommandChip {
  readonly id: string
  readonly label: string
  readonly prompt: string
}

export interface AssistantMessage {
  readonly id: string
  readonly role: AssistantMessageRole
  readonly text: string
  readonly timestamp: string
  readonly transferDraft?: TransferDraft
  readonly transferSummary?: {
    readonly estimatedReceiveText: string
    readonly routeName: string
    readonly estimatedTime: string
  }
  readonly protectionCard?: AssistantProtectionCard
  readonly topUpCard?: AssistantTopUpCard
  readonly investmentCard?: AssistantInvestmentCard
  readonly quickReplies?: readonly QuickCommandChip[]
}
