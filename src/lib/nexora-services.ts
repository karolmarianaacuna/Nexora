import { AuthService } from '../features/auth/service.ts'
import { NotificationsService } from '../features/notifications/service.ts'
import { OnboardingService } from '../features/onboarding/service.ts'
import { PassportService } from '../features/passport/service.ts'
import { WalletService } from '../features/wallet/service.ts'
import { MockProvider } from '../infrastructure/providers/mock/provider.ts'

const mockProvider = new MockProvider()

export const nexoraServices = {
  auth: new AuthService(mockProvider),
  notifications: new NotificationsService(mockProvider),
  onboarding: new OnboardingService(mockProvider),
  passport: new PassportService(mockProvider),
  wallet: new WalletService(mockProvider),
}
