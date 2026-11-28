import type { MockProviderContract } from '../../infrastructure/providers/mock/contracts.ts'
import type { FinancialPassport } from '../auth/models.ts'

export class PassportService {
  private readonly provider: MockProviderContract

  constructor(provider: MockProviderContract) {
    this.provider = provider
  }

  getInitialPassport(userId: string): FinancialPassport | null {
    return this.provider.getPassport(userId)
  }
}
