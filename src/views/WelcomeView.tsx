import { FlowButton, FlowPage } from '../components/flow/FlowPrimitives'

interface WelcomeViewProps {
  readonly onLogin: () => void
  readonly onRegister: () => void
}

export function WelcomeView({ onLogin, onRegister }: WelcomeViewProps) {
  return (
    <FlowPage
      eyebrow="Plata sin fronteras"
      title="Tu dinero. Tu mundo."
      description="Explora una nueva forma de relacionarte con tus finanzas, estés donde estés."
      hero="wallet"
    >
      <div className="nx-welcome-actions">
        <FlowButton onClick={onRegister} type="button">Crear mi cuenta</FlowButton>
        <FlowButton onClick={onLogin} type="button" variant="secondary">Iniciar sesión</FlowButton>
      </div>
      <p className="nx-form-note nx-welcome-note">Prototipo de Nexora · Usa únicamente datos ficticios.</p>
    </FlowPage>
  )
}
