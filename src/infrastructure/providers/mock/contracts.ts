import type {
  Account,
  FinancialPassport,
  MockSession,
  OnboardingInput,
  OnboardingProgress,
  RegisterAccountInput,
  VerificationChallenge,
  Wallet,
  WalletTransferRecord,
  WelcomeNotification,
  PassportEvent,
} from '../../../features/auth/models.ts'

export interface PasswordCredential {
  readonly salt: string
  readonly hash: string
}

export interface SessionIdentity {
  readonly account: Account
  readonly session: MockSession
}

export interface MockProviderContract {
  register(input: RegisterAccountInput, credential: PasswordCredential): Promise<SessionIdentity>
  login(identifier: string, password: string): Promise<SessionIdentity>
  getCurrentUser(sessionId: string): Account
  logout(sessionId: string): void
  requestVerificationCode(userId: string): Promise<VerificationChallenge>
  verifyAccount(userId: string, code: string): Promise<Account>
  getOnboardingProgress(userId: string): OnboardingProgress
  saveOnboardingProgress(userId: string, progress: OnboardingProgress): OnboardingProgress
  activateAccount(userId: string, input: OnboardingInput): Account
  updateAccessibilityPreferences(userId: string, accessibility: Account['preferences']['accessibility']): Account
  getWallet(userId: string): Wallet | null
  debitWallet(userId: string, amountMinorUnits: number): Wallet
  topUpWallet(userId: string, amountMinorUnits: number): Wallet
  recordTransfer(userId: string, record: WalletTransferRecord): WalletTransferRecord
  getTransfers(userId: string): readonly WalletTransferRecord[]
  getPassport(userId: string): FinancialPassport | null
  recordPassportEvent(userId: string, event: PassportEvent): FinancialPassport
  getWelcomeNotification(userId: string): WelcomeNotification | null
}
