import { AppError } from '../../../shared/errors/AppError.ts'
import type {
  Account,
  AccessibilityPreferences,
  CurrencyCode,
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
import {
  JURY_DEMO_ALIAS,
  JURY_DEMO_EMAIL,
  juryDemoPassword,
} from '../../../features/auth/juryDemoAccount.ts'
import {
  hashPassword,
  hashVerificationCode,
  randomId,
  randomTagSuffix,
  randomVerificationCode,
  verifyCode,
  verifyPassword,
} from './crypto.ts'
import type { MockProviderContract, PasswordCredential, SessionIdentity } from './contracts.ts'

interface StoredCredential extends PasswordCredential {
  readonly userId: string
}

interface StoredChallenge extends PasswordCredential {
  readonly expiresAt: number
  attempts: number
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000
const CHALLENGE_TTL_MS = 10 * 60 * 1000
const JURY_DEMO_USER_ID = 'nexora-jury-demo-account'
const DEFAULT_ACCESSIBILITY = {
  experience: 'essential',
  textSize: 'normal',
  highContrast: false,
  simpleExplanations: false,
  reducedMotion: false,
} as const

const PREFERENCES_STORAGE_PREFIX = 'nexora:accessibility:'

function readStoredAccessibility(userId: string): AccessibilityPreferences | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(`${PREFERENCES_STORAGE_PREFIX}${userId}`)
    if (!raw) return null
    const stored = JSON.parse(raw) as Partial<AccessibilityPreferences>
    const experience = ['essential', 'advanced', 'assisted'].includes(String(stored.experience)) ? stored.experience : DEFAULT_ACCESSIBILITY.experience
    const textSize = ['small', 'normal', 'large', 'largest'].includes(String(stored.textSize)) ? stored.textSize : DEFAULT_ACCESSIBILITY.textSize
    return {
      experience: experience as AccessibilityPreferences['experience'],
      textSize: textSize as AccessibilityPreferences['textSize'],
      highContrast: Boolean(stored.highContrast),
      simpleExplanations: Boolean(stored.simpleExplanations),
      reducedMotion: Boolean(stored.reducedMotion),
    }
  } catch {
    return null
  }
}

function storeAccessibility(userId: string, accessibility: AccessibilityPreferences): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(`${PREFERENCES_STORAGE_PREFIX}${userId}`, JSON.stringify(accessibility))
  } catch {
    // El almacenamiento puede estar deshabilitado; la sesión activa sigue funcionando en memoria.
  }
}

export const INITIAL_WALLET_BALANCES_MINOR_UNITS: Readonly<Record<CurrencyCode, number>> = {
  COP: 150000000, // $1.500.000 COP
  USD: 50000, // US$500.00
  ARS: 60000000, // $600.000 ARS
  CLP: 45000000, // $450.000 CLP
  BRL: 250000, // R$2.500,00 BRL
  MXN: 900000, // $9.000,00 MXN
  PEN: 180000, // S/1.800,00 PEN
  EUR: 45000, // €450,00 EUR
}

export class MockProvider implements MockProviderContract {
  private readonly accounts = new Map<string, Account>()
  private readonly credentialsByUser = new Map<string, StoredCredential>()
  private readonly sessions = new Map<string, MockSession>()
  private readonly challenges = new Map<string, StoredChallenge>()
  private readonly onboarding = new Map<string, OnboardingProgress>()
  private readonly wallets = new Map<string, Wallet>()
  private readonly transfers = new Map<string, WalletTransferRecord[]>()
  private readonly passports = new Map<string, FinancialPassport>()
  private readonly notifications = new Map<string, WelcomeNotification>()
  private readonly demoAccountReady: Promise<void>

  constructor() {
    this.demoAccountReady = this.seedJuryDemoAccount()
  }

  private async seedJuryDemoAccount(): Promise<void> {
    const now = '2026-01-01T12:00:00.000Z'
    const credential = await hashPassword(juryDemoPassword())
    const account: Account = {
      id: JURY_DEMO_USER_ID,
      firstName: 'Cuenta',
      lastName: 'Jurado',
      displayName: 'Cuenta Jurado',
      alias: JURY_DEMO_ALIAS,
      email: JURY_DEMO_EMAIL,
      nexoraTag: '@jurado-nexora',
      status: 'active',
      preferences: {
        countryCode: 'CO',
        primaryCurrency: 'COP',
        locale: 'es-CO',
        financialInterests: ['learn', 'send_money', 'save'],
        accessibility: readStoredAccessibility(JURY_DEMO_USER_ID) ?? { ...DEFAULT_ACCESSIBILITY },
      },
      createdAt: now,
    }

    this.accounts.set(account.id, account)
    this.credentialsByUser.set(account.id, { ...credential, userId: account.id })
    this.wallets.set(account.id, {
      id: 'nexora-jury-demo-wallet',
      ownerId: account.id,
      currency: 'COP',
      balanceMinorUnits: INITIAL_WALLET_BALANCES_MINOR_UNITS.COP,
      createdAt: now,
    })
    this.transfers.set(account.id, [])
    this.passports.set(account.id, {
      id: 'nexora-jury-demo-passport',
      ownerId: account.id,
      status: 'initialized',
      createdAt: now,
      events: [
        { id: 'jury-demo-account-active', ownerId: account.id, type: 'account_activated', occurredAt: now, referenceId: `account:${account.id}` },
        { id: 'jury-demo-wallet-active', ownerId: account.id, type: 'wallet_activated', occurredAt: now, referenceId: `wallet:${account.id}`, metadata: { currency: 'COP' } },
      ],
      stamps: [],
    })
    this.notifications.set(account.id, {
      id: 'nexora-jury-demo-welcome',
      ownerId: account.id,
      title: 'Bienvenido a Nexora',
      message: 'Esta cuenta de jurado usa datos de demostración.',
      createdAt: now,
    })
  }

  async register(input: RegisterAccountInput, credential: PasswordCredential): Promise<SessionIdentity> {
    await this.demoAccountReady
    const aliasTaken = [...this.accounts.values()].some((account) => account.alias === input.alias)
    const emailTaken = [...this.accounts.values()].some((account) => account.email === input.email)
    if (aliasTaken || emailTaken) {
      throw new AppError('DUPLICATE_ACCOUNT', 'Ese nombre de usuario o correo ya está registrado.')
    }

    const now = new Date()
    const account: Account = {
      id: randomId(),
      firstName: input.firstName,
      lastName: input.lastName,
      displayName: `${input.firstName} ${input.lastName}`,
      alias: input.alias,
      email: input.email,
      nexoraTag: '',
      status: 'pending_verification',
      preferences: {
        countryCode: 'CO',
        primaryCurrency: 'COP',
        locale: 'es-CO',
        financialInterests: [],
        accessibility: { ...DEFAULT_ACCESSIBILITY },
      },
      createdAt: now.toISOString(),
    }

    this.accounts.set(account.id, account)
    this.credentialsByUser.set(account.id, { ...credential, userId: account.id })
    return { account, session: this.createSession(account.id, now) }
  }

  async login(identifier: string, password: string): Promise<SessionIdentity> {
    await this.demoAccountReady
    const normalized = identifier.trim().toLowerCase()
    const account = [...this.accounts.values()].find(
      (candidate) => candidate.email === normalized || candidate.alias === normalized,
    )
    const credential = account ? this.credentialsByUser.get(account.id) : undefined
    const isValid = credential ? await verifyPassword(password, credential.salt, credential.hash) : false
    if (!account || !credential || !isValid) {
      throw new AppError('INVALID_CREDENTIALS', 'No se pudo iniciar sesión con esos datos.')
    }
    return { account, session: this.createSession(account.id) }
  }

  getCurrentUser(sessionId: string): Account {
    const session = this.sessions.get(sessionId)
    if (!session || Date.parse(session.expiresAt) <= Date.now()) {
      this.sessions.delete(sessionId)
      throw new AppError('SESSION_EXPIRED', 'La sesión ya no está disponible. Inicia sesión nuevamente.')
    }
    const account = this.accounts.get(session.userId)
    if (!account) throw new AppError('USER_NOT_FOUND', 'No se encontró la cuenta de la sesión.')
    return account
  }

  logout(sessionId: string): void {
    this.sessions.delete(sessionId)
  }

  async requestVerificationCode(userId: string): Promise<VerificationChallenge> {
    const account = this.requireAccount(userId)
    if (account.status !== 'pending_verification') {
      throw new AppError('INVALID_STATE_TRANSITION', 'La cuenta no requiere verificación.')
    }
    const code = randomVerificationCode()
    const { salt, hash } = await hashVerificationCode(code)
    const expiresAt = Date.now() + CHALLENGE_TTL_MS
    this.challenges.set(userId, { salt, hash, expiresAt, attempts: 0 })
    return { code, expiresAt: new Date(expiresAt).toISOString() }
  }

  async verifyAccount(userId: string, code: string): Promise<Account> {
    const account = this.requireAccount(userId)
    if (account.status !== 'pending_verification') {
      throw new AppError('INVALID_STATE_TRANSITION', 'La cuenta no requiere verificación.')
    }
    const challenge = this.challenges.get(userId)
    if (!challenge || challenge.expiresAt <= Date.now()) {
      this.challenges.delete(userId)
      throw new AppError('VERIFICATION_CODE_EXPIRED', 'El código venció. Genera uno nuevo.')
    }
    const matches = await verifyCode(code, challenge.salt, challenge.hash)
    if (!matches) {
      challenge.attempts += 1
      if (challenge.attempts >= 5) this.challenges.delete(userId)
      throw new AppError('INVALID_VERIFICATION_CODE', 'El código no es válido.')
    }
    this.challenges.delete(userId)
    const verified: Account = { ...account, status: 'pending_onboarding' }
    this.accounts.set(userId, verified)
    return verified
  }

  getOnboardingProgress(userId: string): OnboardingProgress {
    this.requireAccount(userId, 'pending_onboarding')
    return this.onboarding.get(userId) ?? { currentStep: 1, preferences: {} }
  }

  saveOnboardingProgress(userId: string, progress: OnboardingProgress): OnboardingProgress {
    this.requireAccount(userId, 'pending_onboarding')
    const previous = this.getOnboardingProgress(userId)
    const saved: OnboardingProgress = {
      currentStep: progress.currentStep,
      preferences: { ...previous.preferences, ...progress.preferences },
    }
    this.onboarding.set(userId, saved)
    return saved
  }

  activateAccount(userId: string, input: OnboardingInput): Account {
    const account = this.requireAccount(userId)
    if (account.status === 'active') return account
    if (account.status !== 'pending_onboarding') {
      throw new AppError('INVALID_STATE_TRANSITION', 'Verifica la cuenta antes de activarla.')
    }

    const now = new Date().toISOString()
    const active: Account = {
      ...account,
      status: 'active',
      nexoraTag: this.createNexoraTag(account.alias),
      preferences: {
        countryCode: input.countryCode,
        primaryCurrency: input.primaryCurrency,
        locale: `${input.language}-${input.countryCode}`,
        financialInterests: [...input.financialInterests],
        accessibility: { ...input.accessibility },
      },
    }

    this.accounts.set(userId, active)
    storeAccessibility(userId, active.preferences.accessibility)
    this.wallets.set(userId, {
      id: randomId(),
      ownerId: userId,
      currency: input.primaryCurrency,
      balanceMinorUnits: INITIAL_WALLET_BALANCES_MINOR_UNITS[input.primaryCurrency] ?? 50000,
      createdAt: now,
    })
    this.transfers.set(userId, [])
    this.passports.set(userId, {
      id: randomId(),
      ownerId: userId,
      status: 'initialized',
      createdAt: now,
      events: [
        { id: randomId(), ownerId: userId, type: 'account_activated', occurredAt: now, referenceId: `account:${userId}` },
        { id: randomId(), ownerId: userId, type: 'wallet_activated', occurredAt: now, referenceId: `wallet:${userId}`, metadata: { currency: input.primaryCurrency } },
      ],
      stamps: [],
    })
    this.notifications.set(userId, {
      id: randomId(),
      ownerId: userId,
      title: 'Te damos la bienvenida a Nexora',
      message: 'Tu identidad digital y billetera inicial están listas.',
      createdAt: now,
    })
    this.onboarding.delete(userId)
    return active
  }

  updateAccessibilityPreferences(userId: string, accessibility: Account['preferences']['accessibility']): Account {
    const account = this.requireAccount(userId, 'active')
    const updated: Account = {
      ...account,
      preferences: {
        ...account.preferences,
        accessibility: { ...accessibility },
      },
    }
    this.accounts.set(userId, updated)
    storeAccessibility(userId, updated.preferences.accessibility)
    return updated
  }

  getWallet(userId: string): Wallet | null {
    return this.wallets.get(userId) ?? null
  }

  debitWallet(userId: string, amountMinorUnits: number): Wallet {
    const wallet = this.wallets.get(userId)
    if (!wallet) throw new AppError('WALLET_NOT_FOUND', 'No se encontró la billetera de la cuenta.')
    const cleanAmount = Math.round(amountMinorUnits)
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      throw new AppError('INVALID_AMOUNT', 'El monto a descontar debe ser mayor a cero.')
    }
    if (cleanAmount > wallet.balanceMinorUnits) {
      throw new AppError('INSUFFICIENT_BALANCE', 'El monto supera tu saldo disponible simulado.')
    }
    const updated: Wallet = {
      ...wallet,
      balanceMinorUnits: wallet.balanceMinorUnits - cleanAmount,
    }
    this.wallets.set(userId, updated)
    return updated
  }

  topUpWallet(userId: string, amountMinorUnits: number): Wallet {
    const wallet = this.wallets.get(userId)
    if (!wallet) throw new AppError('WALLET_NOT_FOUND', 'No se encontró la billetera de la cuenta.')
    const cleanAmount = Math.round(amountMinorUnits)
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      throw new AppError('INVALID_AMOUNT', 'El monto a recargar debe ser mayor a cero.')
    }
    const updated: Wallet = {
      ...wallet,
      balanceMinorUnits: wallet.balanceMinorUnits + cleanAmount,
    }
    this.wallets.set(userId, updated)
    return updated
  }

  recordTransfer(userId: string, record: WalletTransferRecord): WalletTransferRecord {
    const account = this.requireAccount(userId, 'active')
    const existing = this.transfers.get(userId) ?? []
    const duplicate = existing.find(item => item.referenceCode === record.referenceCode)
    if (duplicate) return duplicate
    this.transfers.set(userId, [record, ...existing])
    if (record.targetCountryCode) {
      this.recordPassportEvent(userId, {
        id: `passport-transfer:${record.id}`,
        ownerId: userId,
        type: 'international_transfer_completed',
        occurredAt: new Date().toISOString(),
        referenceId: `transfer:${record.referenceCode}`,
        metadata: {
          originCountry: account.preferences.countryCode,
          destinationCountry: record.targetCountryCode,
          currency: record.targetCurrency,
          route: record.routeName,
        },
      })
    }
    return record
  }

  getTransfers(userId: string): readonly WalletTransferRecord[] {
    return this.transfers.get(userId) ?? []
  }

  getPassport(userId: string): FinancialPassport | null {
    return this.passports.get(userId) ?? null
  }

  recordPassportEvent(userId: string, event: PassportEvent): FinancialPassport {
    this.requireAccount(userId, 'active')
    const passport = this.passports.get(userId)
    if (!passport) throw new AppError('INVALID_STATE_TRANSITION', 'El pasaporte todavía no está disponible.')
    if (event.ownerId !== userId) throw new AppError('INVALID_STATE_TRANSITION', 'El evento no pertenece a esta cuenta.')
    if (passport.events.some((item) => item.referenceId === event.referenceId)) return passport
    const updated = { ...passport, events: [...passport.events, event] }
    this.passports.set(userId, updated)
    return updated
  }

  getWelcomeNotification(userId: string): WelcomeNotification | null {
    return this.notifications.get(userId) ?? null
  }

  private requireAccount(userId: string, expectedStatus?: Account['status']): Account {
    const account = this.accounts.get(userId)
    if (!account) throw new AppError('USER_NOT_FOUND', 'No se encontró la cuenta.')
    if (expectedStatus && account.status !== expectedStatus) {
      throw new AppError('INVALID_STATE_TRANSITION', 'El estado de la cuenta no permite esta acción.')
    }
    return account
  }

  private createSession(userId: string, now = new Date()): MockSession {
    const session: MockSession = {
      id: randomId(),
      userId,
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
    }
    this.sessions.set(session.id, session)
    return session
  }

  private createNexoraTag(alias: string): string {
    const base = alias.replace(/[^a-z0-9]/g, '').slice(0, 16)
    let tag = `@${base}-${randomTagSuffix()}`
    while ([...this.accounts.values()].some((account) => account.nexoraTag === tag)) {
      tag = `@${base}-${randomTagSuffix()}`
    }
    return tag
  }
}
