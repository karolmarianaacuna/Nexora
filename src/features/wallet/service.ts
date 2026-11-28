import type { MockProviderContract } from '../../infrastructure/providers/mock/contracts.ts'
import type { Wallet } from '../auth/models.ts'

export class WalletService {
  private readonly provider: MockProviderContract

  constructor(provider: MockProviderContract) {
    this.provider = provider
  }

  getPrimaryWallet(userId: string): Wallet | null {
    return this.provider.getWallet(userId)
  }
}
