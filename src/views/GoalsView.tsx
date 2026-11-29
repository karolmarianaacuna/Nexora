import { useState } from 'react'
import { createMemoryRouter, Navigate, RouterProvider } from 'react-router-dom'
import { rutasBolsilloFamiliar } from './bolsillo/rutas'
import { SalidaBolsillo } from './bolsillo/salida'

/**
 * Metas / bolsillo familiar.
 * Las pantallas del módulo viven en ./bolsillo. La navegación entre ellas usa un router
 * en memoria, para no tocar la URL ni la navegación general que decide integración.
 * Los datos son simulados (modo demo) salvo que existan las variables VITE_SUPABASE_*.
 * `onExit` regresa a la app principal (botón "Inicio" de la barra inferior).
 */
export function GoalsView({ onExit }: { onExit?: () => void }) {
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
    <SalidaBolsillo.Provider value={onExit ?? null}>
      <RouterProvider router={router} />
    </SalidaBolsillo.Provider>
  )
}
