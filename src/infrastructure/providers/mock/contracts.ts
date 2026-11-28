import type {
  Account,
  FinancialPassport,
  MockSession,
  OnboardingInput,
  OnboardingProgress,
  RegisterAccountInput,
  VerificationChallenge,
  Wallet,
  WelcomeNotification,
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
  getWallet(userId: string): Wallet | null
  getPassport(userId: string): FinancialPassport | null
  getWelcomeNotification(userId: string): WelcomeNotification | null
}
