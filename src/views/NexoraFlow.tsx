import { useState } from 'react'
import type { Account } from '../features/auth/models'
import { useAuth } from '../context/AuthContext'
import { AccountActivatedView } from './AccountActivatedView'
import { HomeView } from './HomeView'
import { LoginView, RegisterView, VerificationView } from './IdentityViews'
import { OnboardingView } from './OnboardingView'
import { WelcomeView } from './WelcomeView'

type Route = 'welcome' | 'login' | 'register' | 'verification' | 'onboarding' | 'activated' | 'home'

export function NexoraFlow() {
  const { account, pendingAccount } = useAuth()
  const [route, setRoute] = useState<Route>('welcome')

  function onLogin(nextAccount: Account) {
    if (nextAccount.status === 'active') setRoute('home')
    else if (nextAccount.status === 'pending_onboarding') setRoute('onboarding')
    else setRoute('verification')
  }

  function onRegistered(_nextAccount: Account) {
    setRoute('verification')
  }

  function onActivated(_nextAccount: Account) {
    setRoute('activated')
  }

  if (route === 'welcome') {
    return <WelcomeView onLogin={() => setRoute('login')} onRegister={() => setRoute('register')} />
  }
  if (route === 'login') {
    return <LoginView onBack={() => setRoute('welcome')} onLogin={onLogin} onRegister={() => setRoute('register')} />
  }
  if (route === 'register') {
    return <RegisterView onBack={() => setRoute('welcome')} onLogin={() => setRoute('login')} onRegistered={onRegistered} />
  }
  if (route === 'verification' && pendingAccount) {
    return <VerificationView account={pendingAccount} onBack={() => setRoute('login')} onVerified={() => setRoute('onboarding')} />
  }
  if (route === 'onboarding' && pendingAccount) {
    return <OnboardingView onComplete={onActivated} />
  }
  if (route === 'activated' && account) {
    return <AccountActivatedView account={account} onContinue={() => setRoute('home')} />
  }
  if (route === 'home' && account) {
    return <HomeView account={account} onLogout={() => setRoute('welcome')} />
  }
  return <WelcomeView onLogin={() => setRoute('login')} onRegister={() => setRoute('register')} />
}
