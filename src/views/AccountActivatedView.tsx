import { useState } from 'react'
import type { Account } from '../features/auth/models'
import { nexoraServices } from '../lib/nexora-services'
import { FlowButton, FlowPage, FormError } from '../components/flow/FlowPrimitives'

interface AccountActivatedViewProps {
  readonly account: Account
  readonly onContinue: () => void
}

export function AccountActivatedView({ account, onContinue }: AccountActivatedViewProps) {
  const wallet = nexoraServices.wallet.getPrimaryWallet(account.id)
  const passport = nexoraServices.passport.getInitialPassport(account.id)
  const notification = nexoraServices.notifications.getWelcomeNotification(account.id)
  const [copyError, setCopyError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function copyTag() {
    setCopyError(null)
    setCopied(false)
    try {
      await navigator.clipboard.writeText(account.nexoraTag)
      setCopied(true)
    } catch {
      setCopyError('El navegador no permitió copiar el Nexora Tag.')
    }
  }

  const formattedBalance = wallet
    ? new Intl.NumberFormat(account.preferences.locale, { style: 'currency', currency: wallet.currency }).format(wallet.balanceMinorUnits / 100)
    : 'No disponible'

  return (
    <FlowPage className="nx-flow--activated" eyebrow="REGISTRO COMPLETADO" title="¡Cuenta lista!" description="Ya puedes empezar a usar Nexora.">
      <div aria-live="polite" className="nx-success-dialog" role="status">
      <div className="nx-activated-badge" aria-hidden="true">✓</div>
      <div className="nx-tag-card">
        <span className="nx-tag-card__label">TU NEXORA TAG</span>
        <strong>{account.nexoraTag}</strong>
        <button className="nx-link" onClick={() => void copyTag()} type="button">{copied ? 'Copiado' : 'Copiar tag'}</button>
      </div>
      {wallet ? (
        <div className="nx-balance-card">
          <span>Billetera inicial · {wallet.currency}</span>
          <strong>{formattedBalance}</strong>
          <small>Saldo inicial simulado</small>
        </div>
      ) : <FormError>No se encontró la billetera inicial.</FormError>}
      {copyError && <FormError>{copyError}</FormError>}
      <div className="nx-info-card">
        <div>
          <strong>{passport ? 'Pasaporte financiero listo' : 'Pasaporte no disponible'}</strong>
          <p>{notification?.message ?? 'Tu cuenta de prueba está lista.'}</p>
        </div>
      </div>
      <p className="nx-form-note">Cuenta de prueba · Sin dinero real</p>
      <FlowButton onClick={onContinue} type="button">Ir a mi inicio</FlowButton>
      </div>
    </FlowPage>
  )
}
