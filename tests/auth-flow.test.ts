import assert from 'node:assert/strict'
import test from 'node:test'
import { AuthService } from '../src/features/auth/service.ts'
import { NotificationsService } from '../src/features/notifications/service.ts'
import { OnboardingService } from '../src/features/onboarding/service.ts'
import { PassportService } from '../src/features/passport/service.ts'
import { WalletService } from '../src/features/wallet/service.ts'
import { INITIAL_WALLET_BALANCES_MINOR_UNITS, MockProvider } from '../src/infrastructure/providers/mock/provider.ts'
import type { OnboardingInput, RegisterAccountInput } from '../src/features/auth/models.ts'

const registration: RegisterAccountInput = {
  firstName: 'María',
  lastName: 'Prueba',
  alias: 'maria.prueba',
  email: 'maria.prueba@example.test',
  password: 'Nexora!2026',
}

const onboardingInput: OnboardingInput = {
  countryCode: 'CO',
  primaryCurrency: 'COP',
  language: 'es',
  financialInterests: ['save', 'travel'],
  accessibility: {
    experience: 'essential',
    textSize: 'normal',
    highContrast: false,
    simpleExplanations: true,
    reducedMotion: false,
  },
}

function createServices() {
  const provider = new MockProvider()
  return {
    auth: new AuthService(provider),
    onboarding: new OnboardingService(provider),
    wallet: new WalletService(provider),
    passport: new PassportService(provider),
    notifications: new NotificationsService(provider),
  }
}

test('registers with unique identifiers and rejects invalid credentials', async () => {
  const services = createServices()
  const identity = await services.auth.register(registration)
  assert.equal(identity.account.status, 'pending_verification')
  assert.notEqual(identity.session.id, '')

  await assert.rejects(
    services.auth.login(registration.alias, 'Wrong!Pass1'),
    (error: unknown) => error instanceof Error && 'code' in error && error.code === 'INVALID_CREDENTIALS',
  )
  await assert.rejects(
    services.auth.register({ ...registration, alias: 'another.user' }),
    (error: unknown) => error instanceof Error && 'code' in error && error.code === 'DUPLICATE_ACCOUNT',
  )
  await assert.rejects(
    services.auth.register({ ...registration, email: 'another.user@example.test' }),
    (error: unknown) => error instanceof Error && 'code' in error && error.code === 'DUPLICATE_ACCOUNT',
  )

  const login = await services.auth.login(registration.alias, registration.password)
  assert.equal(login.account.id, identity.account.id)
  const emailLogin = await services.auth.login(registration.email, registration.password)
  assert.equal(emailLogin.account.id, identity.account.id)
})

test('verifies, onboards, activates once, and creates isolated simulated-balance artifacts', async () => {
  const services = createServices()
  const identity = await services.auth.register(registration)
  const challenge = await services.auth.requestVerificationCode(identity.account.id)
  assert.equal(challenge.code.length, 6)

  await assert.rejects(
    services.auth.verifyAccount(identity.account.id, challenge.code === '000000' ? '000001' : '000000'),
    (error: unknown) => error instanceof Error && 'code' in error && error.code === 'INVALID_VERIFICATION_CODE',
  )
  const verified = await services.auth.verifyAccount(identity.account.id, challenge.code)
  assert.equal(verified.status, 'pending_onboarding')

  services.onboarding.saveProgress(identity.account.id, {
    currentStep: 3,
    preferences: onboardingInput,
  })
  const active = services.onboarding.complete(identity.account.id, onboardingInput)
  assert.equal(active.status, 'active')
  assert.match(active.nexoraTag, /^@mariaprueba-[A-F0-9]{6}$/)
  assert.equal(
    services.wallet.getPrimaryWallet(active.id)?.balanceMinorUnits,
    INITIAL_WALLET_BALANCES_MINOR_UNITS.COP,
  )
  assert.equal(services.passport.getInitialPassport(active.id)?.status, 'initialized')
  assert.equal(services.notifications.getWelcomeNotification(active.id)?.ownerId, active.id)

  const walletId = services.wallet.getPrimaryWallet(active.id)?.id
  const repeatedActivation = services.onboarding.complete(active.id, onboardingInput)
  assert.equal(repeatedActivation.nexoraTag, active.nexoraTag)
  assert.equal(services.wallet.getPrimaryWallet(active.id)?.id, walletId)

  const second = await services.auth.register({
    ...registration,
    alias: 'second.user',
    email: 'second.user@example.test',
  })
  assert.notEqual(second.account.id, active.id)
  assert.equal(services.wallet.getPrimaryWallet(second.account.id), null)
  const secondChallenge = await services.auth.requestVerificationCode(second.account.id)
  await services.auth.verifyAccount(second.account.id, secondChallenge.code)
  const secondActive = services.onboarding.complete(second.account.id, onboardingInput)
  const secondWallet = services.wallet.getPrimaryWallet(secondActive.id)
  assert.equal(secondWallet?.ownerId, secondActive.id)
  assert.notEqual(secondWallet?.id, walletId)
})

test('updates smart preferences per user without changing wallet or Passport data', async () => {
  const services = createServices()
  const identity = await services.auth.register({
    ...registration,
    alias: 'preferencias.user',
    email: 'preferencias@example.test',
  })
  const challenge = await services.auth.requestVerificationCode(identity.account.id)
  await services.auth.verifyAccount(identity.account.id, challenge.code)
  const active = services.onboarding.complete(identity.account.id, onboardingInput)
  const walletBefore = services.wallet.getPrimaryWallet(active.id)
  const passportBefore = services.passport.getInitialPassport(active.id)

  const updated = services.auth.updateAccessibilityPreferences(active.id, {
    experience: 'assisted',
    textSize: 'small',
    highContrast: true,
    simpleExplanations: true,
    reducedMotion: true,
  })

  assert.deepEqual(updated.preferences.accessibility, {
    experience: 'assisted',
    textSize: 'small',
    highContrast: true,
    simpleExplanations: true,
    reducedMotion: true,
  })
  assert.equal(services.wallet.getPrimaryWallet(active.id)?.id, walletBefore?.id)
  assert.equal(services.wallet.getPrimaryWallet(active.id)?.balanceMinorUnits, walletBefore?.balanceMinorUnits)
  assert.equal(services.passport.getInitialPassport(active.id)?.id, passportBefore?.id)
  assert.deepEqual(services.passport.getInitialPassport(active.id)?.events, passportBefore?.events)
  const loggedInAgain = await services.auth.login('preferencias.user', registration.password)
  assert.deepEqual(loggedInAgain.account.preferences.accessibility, updated.preferences.accessibility)
})
