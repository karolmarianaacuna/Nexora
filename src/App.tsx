import { DeviceFrame } from './components/DeviceFrame'
import { LeftPanel, RightPanel } from './components/SidePanels'
import { WelcomeView } from './views/WelcomeView'

export default function App() {
  return (
    <DeviceFrame left={<LeftPanel />} right={<RightPanel />}>
      {/* PUNTO DE INTEGRACIÓN: solo la persona encargada de navegación edita esta selección. */}
      <WelcomeView />
    </DeviceFrame>
  )
}
