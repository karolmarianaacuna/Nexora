export type AccountStatus = 'pending_verification' | 'pending_onboarding' | 'active'
export type CountryCode = 'AR' | 'BR' | 'CL' | 'CO' | 'ES' | 'MX' | 'PE' | 'US'
export type CurrencyCode = 'ARS' | 'BRL' | 'CLP' | 'COP' | 'EUR' | 'MXN' | 'PEN' | 'USD'
export type FinancialInterest =
  | 'international_income'
  | 'learn'
  | 'receive_payments'
  | 'save'
  | 'send_money'
  | 'support_family'
  | 'travel'

export interface AccessibilityPreferences {
  readonly experience: 'essential' | 'advanced' | 'assisted'
  readonly textSize: 'small' | 'normal' | 'large' | 'largest'
  readonly highContrast: boolean
  readonly simpleExplanations: boolean
  readonly reducedMotion: boolean
}

export interface UserPreferences {
  readonly countryCode: CountryCode
  readonly primaryCurrency: CurrencyCode
  readonly locale: string
  readonly financialInterests: readonly FinancialInterest[]
  readonly accessibility: AccessibilityPreferences
}

export interface Account {
  readonly id: string
  readonly firstName: string
  readonly lastName: string
  readonly displayName: string
  readonly alias: string
  readonly email: string
  readonly nexoraTag: string
  readonly status: AccountStatus
  readonly preferences: UserPreferences
  readonly createdAt: string
}

export interface MockSession {
  readonly id: string
  readonly userId: string
  readonly expiresAt: string
}

export interface RegisterAccountInput {
  readonly firstName: string
  readonly lastName: string
  readonly alias: string
  readonly email: string
  readonly password: string
}

export interface VerificationChallenge {
  readonly code: string
  readonly expiresAt: string
}

export interface OnboardingInput {
  readonly countryCode: CountryCode
  readonly primaryCurrency: CurrencyCode
  readonly language: 'es' | 'en' | 'pt'
  readonly financialInterests: readonly FinancialInterest[]
  readonly accessibility: AccessibilityPreferences
}

export interface OnboardingProgress {
  readonly currentStep: 1 | 2 | 3
  readonly preferences: Partial<OnboardingInput>
}

export interface Wallet {
  readonly id: string
  readonly ownerId: string
  readonly currency: CurrencyCode
  readonly balanceMinorUnits: number
  readonly createdAt: string
}

export interface WalletTransferRecord {
  readonly id: string
  readonly referenceCode: string
  readonly ownerId: string
  readonly direction?: 'out' | 'in'
  readonly planSummary?: string
  readonly recipientName: string
  readonly recipientTag: string
  readonly targetCountryName: string
  readonly targetCountryCode?: CountryCode
  readonly sourceCurrency: string
  readonly targetCurrency: string
  readonly sendAmount: number
  readonly feeAmount: number
  readonly totalDebit: number
  readonly walletDebitMinorUnits: number
  readonly walletCurrency: CurrencyCode
  readonly recipientAmount: number
  readonly routeName: string
  readonly createdAt: string
}

export interface FinancialPassport {
  readonly id: string
  readonly ownerId: string
  readonly status: 'initialized'
  readonly createdAt: string
  readonly events: readonly PassportEvent[]
  readonly stamps: readonly PassportStamp[]
}

export type PassportEventType =
  | 'account_activated' | 'wallet_activated' | 'security_configured'
  | 'budget_organized' | 'savings_goal_created' | 'savings_goal_completed'
  | 'education_completed' | 'exchange_lesson_completed'
  | 'international_planning_completed' | 'international_transfer_completed'
  | 'protection_activated' | 'family_home_started' | 'smart_route_used'
  | 'currency_exchange_completed' | 'transfer_received'

export interface PassportEvent {
  readonly id: string
  readonly ownerId: string
  readonly type: PassportEventType
  readonly occurredAt: string
  readonly referenceId: string
  readonly metadata?: Readonly<Record<string, string>>
}

export type StampId =
  | 'first-step' | 'borderless' | 'first-exchange' | 'money-received'
  | 'frequent-sender' | 'global-legend' | 'multicurrency' | 'saver'
  | 'protected' | 'future-home' | 'united-family' | 'learner'
  | 'smart-route' | 'goal-achieved' | 'organized' | 'global-explorer'
  | 'global-connector' | 'financial-strategist' | 'conscious-investor'
  | 'digital-guardian' | 'financial-master'

export interface PassportStamp {
  readonly id: StampId
  readonly earnedAt: string
  readonly sourceEventId: string
}

export interface WelcomeNotification {
  readonly id: string
  readonly ownerId: string
  readonly title: string
  readonly message: string
  readonly createdAt: string
}
