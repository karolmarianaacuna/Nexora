import { DeviceFrame } from './components/DeviceFrame'
import { LeftPanel, RightPanel } from './components/SidePanels'
import { GoalsView } from './views/GoalsView'

export default function App() {
  return (
    <DeviceFrame left={<LeftPanel />} right={<RightPanel />}>
      {/* PUNTO DE INTEGRACIÓN: solo la persona encargada de navegación edita esta selección. */}
      <GoalsView />
    </DeviceFrame>
  )
}
