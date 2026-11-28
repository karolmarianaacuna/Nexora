import { useState } from 'react'
import type { Account } from '../features/auth/models'
import { useAuth } from '../context/AuthContext'
import { nexoraServices } from '../lib/nexora-services'
import { FlowButton, FlowPage, FormError } from '../components/flow/FlowPrimitives'
import { getErrorMessage } from '../utils/errors'

interface HomeViewProps {
  readonly account: Account
  readonly onLogout: () => void
}

export function HomeView({ account, onLogout }: HomeViewProps) {
  const { logout } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const wallet = nexoraServices.wallet.getPrimaryWallet(account.id)
  const formattedBalance = wallet
    ? new Intl.NumberFormat(account.preferences.locale, { style: 'currency', currency: wallet.currency }).format(wallet.balanceMinorUnits / 100)
    : 'No disponible'

  function signOut() {
    setError(null)
    try {
      logout()
      onLogout()
    } catch (reason) {
      setError(getErrorMessage(reason, 'No se pudo cerrar la sesión.'))
    }
  }

  return (
    <FlowPage className="nx-flow--home" eyebrow="TU ESPACIO NEXORA" title={`Hola, ${account.firstName}.`} description="Tu identidad y tu billetera digital, en un solo lugar.">
      <div className="nx-balance-card">
        <span>Billetera principal · {wallet?.currency ?? account.preferences.primaryCurrency}</span>
        <strong>{formattedBalance}</strong>
        <small>Saldo inicial · Sin dinero real</small>
      </div>
      <div className="nx-dashboard-tag">
        <span>Tu Nexora Tag</span>
        <strong>{account.nexoraTag}</strong>
      </div>
      <div className="nx-notice-card">
        <div>
          <strong>Pasaporte financiero</strong>
          <p>{nexoraServices.passport.getInitialPassport(account.id) ? 'Tu pasaporte inicial está activo.' : 'Todavía no está disponible.'}</p>
        </div>
      </div>
      {error && <FormError>{error}</FormError>}
      <p className="nx-form-note">Proveedor Mock en memoria. Tu cuenta no está conectada a servicios financieros reales.</p>
      <FlowButton onClick={signOut} type="button" variant="secondary">Cerrar sesión</FlowButton>
    </FlowPage>
  )
}
