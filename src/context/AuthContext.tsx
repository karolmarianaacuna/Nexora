import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import { AppError } from '../shared/errors/AppError'
import type {
  Account,
  AccessibilityPreferences,
  MockSession,
  OnboardingInput,
  OnboardingProgress,
  RegisterAccountInput,
  VerificationChallenge,
} from '../features/auth/models'
import { nexoraServices } from '../lib/nexora-services'

interface AuthContextValue {
  readonly account: Account | null
  readonly pendingAccount: Account | null
  readonly session: MockSession | null
  login(identifier: string, password: string): Promise<Account>
  register(input: RegisterAccountInput): Promise<Account>
  requestVerificationCode(): Promise<VerificationChallenge>
  verifyAccount(code: string): Promise<Account>
  getOnboardingProgress(): OnboardingProgress
  saveOnboardingProgress(progress: OnboardingProgress): OnboardingProgress
  completeOnboarding(input: OnboardingInput): Account
  updateAccessibilityPreferences(preferences: AccessibilityPreferences): Account
  requestRecovery(email: string): { readonly available: false }
  logout(): void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: PropsWithChildren) {
  const [account, setAccount] = useState<Account | null>(null)
  const [pendingAccount, setPendingAccount] = useState<Account | null>(null)
  const [session, setSession] = useState<MockSession | null>(null)

  const setIdentity = useCallback((nextAccount: Account, nextSession: MockSession) => {
    setSession(nextSession)
    if (nextAccount.status === 'active') {
      setAccount(nextAccount)
      setPendingAccount(null)
    } else {
      setAccount(null)
      setPendingAccount(nextAccount)
    }
  }, [])

  const login = useCallback(async (identifier: string, password: string) => {
    const identity = await nexoraServices.auth.login(identifier, password)
    setIdentity(identity.account, identity.session)
    return identity.account
  }, [setIdentity])

  const register = useCallback(async (input: RegisterAccountInput) => {
    const identity = await nexoraServices.auth.register(input)
    setIdentity(identity.account, identity.session)
    return identity.account
  }, [setIdentity])

  const requestVerificationCode = useCallback(() => {
    if (!pendingAccount) throw new AppError('INVALID_STATE_TRANSITION', 'No hay una cuenta pendiente de verificación.')
    return nexoraServices.auth.requestVerificationCode(pendingAccount.id)
  }, [pendingAccount])

  const verifyAccount = useCallback(async (code: string) => {
    if (!pendingAccount) throw new AppError('INVALID_STATE_TRANSITION', 'No hay una cuenta pendiente de verificación.')
    const verified = await nexoraServices.auth.verifyAccount(pendingAccount.id, code)
    setPendingAccount(verified)
    return verified
  }, [pendingAccount])

  const getOnboardingProgress = useCallback(() => {
    if (!pendingAccount) throw new AppError('INVALID_STATE_TRANSITION', 'No hay una cuenta pendiente de configuración.')
    return nexoraServices.onboarding.getProgress(pendingAccount.id)
  }, [pendingAccount])

  const saveOnboardingProgress = useCallback((progress: OnboardingProgress) => {
    if (!pendingAccount) throw new AppError('INVALID_STATE_TRANSITION', 'No hay una cuenta pendiente de configuración.')
    return nexoraServices.onboarding.saveProgress(pendingAccount.id, progress)
  }, [pendingAccount])

  const completeOnboarding = useCallback((input: OnboardingInput) => {
    if (!pendingAccount) throw new AppError('INVALID_STATE_TRANSITION', 'No hay una cuenta pendiente de activación.')
    const activeAccount = nexoraServices.onboarding.complete(pendingAccount.id, input)
    setAccount(activeAccount)
    setPendingAccount(null)
    return activeAccount
  }, [pendingAccount])

  const requestRecovery = useCallback((_email: string) => nexoraServices.auth.requestRecovery(), [])

  const updateAccessibilityPreferences = useCallback((preferences: AccessibilityPreferences) => {
    if (!account) throw new AppError('SESSION_REQUIRED', 'Inicia sesiÃ³n para cambiar tus preferencias.')
    const updated = nexoraServices.auth.updateAccessibilityPreferences(account.id, preferences)
    setAccount(updated)
    return updated
  }, [account])

  const logout = useCallback(() => {
    if (session) nexoraServices.auth.logout(session.id)
    setSession(null)
    setAccount(null)
    setPendingAccount(null)
  }, [session])

  const value = useMemo<AuthContextValue>(() => ({
    account,
    pendingAccount,
    session,
    login,
    register,
    requestVerificationCode,
    verifyAccount,
    getOnboardingProgress,
    saveOnboardingProgress,
    completeOnboarding,
    updateAccessibilityPreferences,
    requestRecovery,
    logout,
  }), [
    account,
    pendingAccount,
    session,
    login,
    register,
    requestVerificationCode,
    verifyAccount,
    getOnboardingProgress,
    saveOnboardingProgress,
    completeOnboarding,
    updateAccessibilityPreferences,
    requestRecovery,
    logout,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider.')
  return context
}
