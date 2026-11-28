import { useState } from 'react'
import { createMemoryRouter, Navigate, RouterProvider } from 'react-router-dom'
import { rutasBolsilloFamiliar } from './bolsillo/rutas'

/**
 * Metas / bolsillo familiar.
 * Las pantallas del módulo viven en ./bolsillo. La navegación entre ellas usa un router
 * en memoria, para no tocar la URL ni la navegación general que decide integración.
 * Los datos son simulados (modo demo) salvo que existan las variables VITE_SUPABASE_*.
 */
export function GoalsView() {
  const [router] = useState(() =>
    createMemoryRouter(
      [
        ...rutasBolsilloFamiliar,
        { path: '*', element: <Navigate to="/bolsillo-familiar" replace /> },
      ],
      { initialEntries: ['/bolsillo-familiar'] },
    ),
  )
  return <RouterProvider router={router} />
}
