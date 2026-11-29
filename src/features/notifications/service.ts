import type { MockProviderContract } from '../../infrastructure/providers/mock/contracts.ts'
import type { WelcomeNotification } from '../auth/models.ts'

export class NotificationsService {
  private readonly provider: MockProviderContract

  constructor(provider: MockProviderContract) {
    this.provider = provider
  }

  getWelcomeNotification(userId: string): WelcomeNotification | null {
    return this.provider.getWelcomeNotification(userId)
  }
}
