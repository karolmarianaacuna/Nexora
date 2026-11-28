import { Link, Outlet, useParams, type RouteObject } from "react-router-dom";
import { BolsilloProvider } from "./BolsilloProvider";
import { PantallaBolsillo } from "./pantallas/PantallaBolsillo";
import { PantallaMeta } from "./pantallas/PantallaMeta";

/** Proveedor de datos + contenedor: el marco del celular (DeviceFrame) ya da el ancho y el scroll */
function LayoutBolsillo() {
  return (
    <BolsilloProvider>
      <div className="relative flex min-h-full w-full flex-col bg-white">
        <Outlet />
      </div>
    </BolsilloProvider>
  );
}

function MetaDesdeRuta() {
  const { metaId = "" } = useParams();
  return <PantallaMeta metaId={metaId} />;
}

function NoEncontrada() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-tinta-suave">Esta página no existe.</p>
      <Link to="/bolsillo-familiar" className="font-semibold text-nexus-600">
        Ir al bolsillo familiar
      </Link>
    </div>
  );
}

/**
 * Rutas internas del módulo. GoalsView las monta en un router en memoria, así no tocan la URL
 * ni la navegación general de la app.
 */
export const rutasBolsilloFamiliar: RouteObject[] = [
  {
    path: "/bolsillo-familiar",
    element: <LayoutBolsillo />,
    children: [
      { index: true, element: <PantallaBolsillo /> },
      { path: ":metaId", element: <MetaDesdeRuta /> },
      { path: "*", element: <NoEncontrada /> },
    ],
  },
];
