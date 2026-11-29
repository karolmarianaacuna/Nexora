import { AppError } from '../../shared/errors/AppError.ts'
import { hashPassword } from '../../infrastructure/providers/mock/crypto.ts'
import type { MockProviderContract, SessionIdentity } from '../../infrastructure/providers/mock/contracts.ts'
import type { AccessibilityPreferences, Account, RegisterAccountInput, VerificationChallenge } from './models.ts'
import { validateRegistration } from './validation.ts'

export class AuthService {
  private readonly provider: MockProviderContract

  constructor(provider: MockProviderContract) {
    this.provider = provider
  }

  async register(input: RegisterAccountInput): Promise<SessionIdentity> {
    const validated = validateRegistration(input)
    const credential = await hashPassword(validated.password)
    return this.provider.register(validated, credential)
  }

  login(identifier: string, password: string): Promise<SessionIdentity> {
    if (!identifier.trim() || !password) {
      throw new AppError('VALIDATION_ERROR', 'Ingresa tu usuario o correo y contraseña.')
    }
    return this.provider.login(identifier, password)
  }

  getCurrentUser(sessionId: string): Account {
    if (!sessionId) throw new AppError('SESSION_REQUIRED', 'Inicia sesión para continuar.')
    return this.provider.getCurrentUser(sessionId)
  }

  logout(sessionId: string): void {
    this.provider.logout(sessionId)
  }

  updateAccessibilityPreferences(userId: string, preferences: AccessibilityPreferences): Account {
    return this.provider.updateAccessibilityPreferences(userId, preferences)
  }

  requestVerificationCode(userId: string): Promise<VerificationChallenge> {
    return this.provider.requestVerificationCode(userId)
  }

  verifyAccount(userId: string, code: string): Promise<Account> {
    if (!/^\d{6}$/.test(code.trim())) {
      throw new AppError('INVALID_VERIFICATION_CODE', 'Ingresa un código de seis dígitos.')
    }
    return this.provider.verifyAccount(userId, code.trim())
  }

  requestRecovery(): { readonly available: false } {
    return { available: false }
  }
}
