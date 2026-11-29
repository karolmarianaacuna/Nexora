import { lazy, Suspense, useState } from 'react'
import type { Account } from '../features/auth/models'
import type { TransferDraft } from '../features/transfers/models'
import { useAuth } from '../context/AuthContext'
import { AccountActivatedView } from './AccountActivatedView'
import { AssistantView } from './AssistantView'
import { CrearBolsilloView } from './bolsillo/crear/CrearBolsilloView'
import { GoalsView } from './GoalsView'
import { HomeView } from './HomeView'
import { LoginSuccessView } from './LoginSuccessView'
import { VerificationView } from './IdentityViews'
import { RegisterView } from './AccessViews'
import { OnboardingView } from './OnboardingView'
import { ProtectionView } from './ProtectionView'
import { TransfersView } from './TransfersView'
import type { ImportedPlan } from './SimulatorView'

const InvestmentsView = lazy(() => import('./InvestmentsView').then((module) => ({ default: module.InvestmentsView })))
const SimulatorView = lazy(() => import('./SimulatorView').then((module) => ({ default: module.SimulatorView })))
const AcademyView = lazy(() => import('./AcademyView').then((module) => ({ default: module.AcademyView })))

function FeatureLoading() {
  return <div className="flex min-h-screen items-center justify-center bg-marfil text-sm font-semibold text-petroleo">Cargando sección…</div>
}
import { WelcomeView } from './WelcomeView'

type Route =
  | 'welcome'
  | 'login-success'
  | 'register'
  | 'verification'
  | 'onboarding'
  | 'activated'
  | 'home'
  | 'transfers'
  | 'protection'
  | 'assistant'
  | 'pocketCreate'
  | 'pocket'
  | 'investments'
  | 'simulator'
  | 'academy'

export function NexoraFlow() {
  const { account, pendingAccount } = useAuth()
  const [route, setRoute] = useState<Route>('welcome')
  const [transferDraft, setTransferDraft] = useState<TransferDraft | null>(null)
  const [protectionPrefill, setProtectionPrefill] = useState<string | undefined>(undefined)
  const [protectionReturnRoute, setProtectionReturnRoute] = useState<'home' | 'transfers' | 'assistant'>('home')
  const [importedPlan, setImportedPlan] = useState<ImportedPlan | null>(null)

  function onLogin(nextAccount: Account) {
    if (nextAccount.status === 'active') setRoute('login-success')
    else if (nextAccount.status === 'pending_onboarding') setRoute('onboarding')
    else setRoute('verification')
  }

  function onRegistered(_nextAccount: Account) {
    setRoute('verification')
  }

  function onActivated(_nextAccount: Account) {
    setRoute('activated')
  }

  function openTransfers(draft?: TransferDraft | null) {
    setTransferDraft(draft ?? null)
    setRoute('transfers')
  }

  function openProtection(prefillText?: string, fromRoute: 'home' | 'transfers' | 'assistant' = 'home') {
    setProtectionPrefill(prefillText)
    setProtectionReturnRoute(fromRoute)
    setRoute('protection')
  }

  if (route === 'welcome') {
    return <WelcomeView onLogin={onLogin} onRegister={() => setRoute('register')} />
  }
  if (route === 'register') {
    return <RegisterView onBack={() => setRoute('welcome')} onLogin={() => setRoute('welcome')} onRegistered={onRegistered} />
  }
  if (route === 'login-success' && account) {
    return <LoginSuccessView account={account} onContinue={() => setRoute('home')} />
  }
  if (route === 'verification' && pendingAccount) {
    return <VerificationView account={pendingAccount} onBack={() => setRoute('welcome')} onVerified={() => setRoute('onboarding')} />
  }
  if (route === 'onboarding' && pendingAccount) {
    return <OnboardingView onComplete={onActivated} />
  }
  if (route === 'activated' && account) {
    return <AccountActivatedView account={account} onContinue={() => setRoute('home')} />
  }
  if (route === 'transfers' && account) {
    return (
      <TransfersView
        initialDraft={transferDraft}
        onBack={() => {
          setTransferDraft(null)
          setRoute('home')
        }}
        onOpenProtection={(prefillText) => openProtection(prefillText, 'transfers')}
      />
    )
  }
  if (route === 'protection' && account) {
    return (
      <ProtectionView
        initialMessage={protectionPrefill}
        onBack={() => {
          setProtectionPrefill(undefined)
          setRoute(protectionReturnRoute)
        }}
        onReturnToTransfer={
          protectionReturnRoute === 'transfers'
            ? () => {
                setProtectionPrefill(undefined)
                setRoute('transfers')
              }
            : undefined
        }
      />
    )
  }
  if (route === 'assistant' && account) {
    return (
      <AssistantView
        onBack={() => setRoute('home')}
        onOpenInvestments={() => {
          setImportedPlan(null)
          setRoute('investments')
        }}
        onOpenProtection={(prefillText) => openProtection(prefillText, 'assistant')}
        onOpenTransferDraft={(draft) => openTransfers(draft)}
      />
    )
  }
  if (route === 'investments' && account) {
    return (
      <Suspense fallback={<FeatureLoading />}>
      <InvestmentsView
        initialPlan={importedPlan}
        onBack={() => setRoute('home')}
        onOpenSimulator={() => setRoute('simulator')}
        onOpenAcademy={() => setRoute('academy')}
      />
      </Suspense>
    )
  }
  if (route === 'simulator' && account) {
    return (
      <Suspense fallback={<FeatureLoading />}>
      <SimulatorView
        onBack={() => setRoute('home')}
        onApplyPlan={(plan) => {
          setImportedPlan(plan)
          setRoute('investments')
        }}
      />
      </Suspense>
    )
  }
  if (route === 'academy' && account) {
    return <Suspense fallback={<FeatureLoading />}><AcademyView onBack={() => setRoute('home')} onOpenSimulator={() => setRoute('simulator')} /></Suspense>
  }
  if (route === 'pocketCreate' && account) {
    return (
      <CrearBolsilloView
        nombreUsuario={account.firstName}
        onBack={() => setRoute('home')}
        onCreated={() => setRoute('pocket')}
      />
    )
  }
  if (route === 'pocket' && account) {
    return (
      <GoalsView
        onNavigate={(destino) => {
          if (destino === 'inicio') setRoute('home')
          else if (destino === 'transferir') openTransfers(null)
          else if (destino === 'asistente') setRoute('assistant')
          else openProtection(undefined, 'home')
        }}
      />
    )
  }
  if (route === 'home' && account) {
    return (
      <HomeView
        account={account}
        onLogout={() => {
          setTransferDraft(null)
          setProtectionPrefill(undefined)
          setRoute('welcome')
        }}
        onOpenAssistant={() => setRoute('assistant')}
        onOpenInvestments={() => {
          setImportedPlan(null)
          setRoute('investments')
        }}
        onOpenSimulator={() => setRoute('simulator')}
        onOpenAcademy={() => setRoute('academy')}
        onOpenProtection={() => openProtection(undefined, 'home')}
        onOpenTransfers={() => openTransfers(null)}
        onCreatePocket={() => setRoute('pocketCreate')}
        onOpenPocket={() => setRoute('pocket')}
      />
    )
  }
  return <WelcomeView onLogin={onLogin} onRegister={() => setRoute('register')} />
}
