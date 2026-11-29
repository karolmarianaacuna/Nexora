import { useState } from 'react'
import { createMemoryRouter, Navigate, RouterProvider } from 'react-router-dom'
import { rutasBolsilloFamiliar } from './bolsillo/rutas'
import { NavegacionApp, type DestinoApp } from './bolsillo/salida'

/**
 * Metas / bolsillo familiar.
 * Las pantallas del módulo viven en ./bolsillo. La navegación entre ellas usa un router
 * en memoria, para no tocar la URL ni la navegación general que decide integración.
 * Los datos son simulados (modo demo) salvo que existan las variables VITE_SUPABASE_*.
 * `onNavigate` lleva a otras secciones de la app principal desde la barra inferior.
 */
export function GoalsView({ onNavigate }: { onNavigate?: (destino: DestinoApp) => void }) {
  const [router] = useState(() =>
    createMemoryRouter(
      [
        ...rutasBolsilloFamiliar,
        { path: '*', element: <Navigate to="/bolsillo-familiar" replace /> },
      ],
      { initialEntries: ['/bolsillo-familiar'] },
    ),
  )
  return (
    <NavegacionApp.Provider value={onNavigate ?? null}>
      <RouterProvider router={router} />
    </NavegacionApp.Provider>
  )
}
