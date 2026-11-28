import { AppError } from '../../shared/errors/AppError.ts'
import type { MockProviderContract } from '../../infrastructure/providers/mock/contracts.ts'
import type { Account, OnboardingInput, OnboardingProgress } from '../auth/models.ts'

const SUPPORTED_COUNTRIES = new Set(['AR', 'BR', 'CL', 'CO', 'ES', 'MX', 'PE', 'US'])
const SUPPORTED_CURRENCIES = new Set(['ARS', 'BRL', 'CLP', 'COP', 'EUR', 'MXN', 'PEN', 'USD'])
const LANGUAGES = new Set(['es', 'en', 'pt'])

export class OnboardingService {
  private readonly provider: MockProviderContract

  constructor(provider: MockProviderContract) {
    this.provider = provider
  }

  getProgress(userId: string): OnboardingProgress {
    return this.provider.getOnboardingProgress(userId)
  }

  saveProgress(userId: string, progress: OnboardingProgress): OnboardingProgress {
    return this.provider.saveOnboardingProgress(userId, progress)
  }

  complete(userId: string, input: OnboardingInput): Account {
    if (!SUPPORTED_COUNTRIES.has(input.countryCode) || !SUPPORTED_CURRENCIES.has(input.primaryCurrency)) {
      throw new AppError('VALIDATION_ERROR', 'Selecciona un país y una moneda disponibles.')
    }
    if (!LANGUAGES.has(input.language)) {
      throw new AppError('VALIDATION_ERROR', 'Selecciona un idioma disponible.')
    }
    return this.provider.activateAccount(userId, input)
  }
}
