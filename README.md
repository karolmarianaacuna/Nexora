# Nexora

**Plata sin fronteras.** Prototipo de una app financiera inclusiva para mover, ahorrar y proteger dinero entre países. Proyecto del Hackathon 30X, Reto 02 (Belo).

La interfaz se diseña primero para celular. En computador, la plantilla presenta la app dentro de un marco de teléfono con paneles de marca a los lados. En un celular, el marco desaparece y la pantalla ocupa el dispositivo.

> **Estado actual:** el proyecto contiene la plantilla responsive y una vista inicial de ejemplo que muestra «Hola, mundo.». Las demás vistas de este documento son una propuesta de trabajo; se deben crear antes de integrarlas. Para contexto de producto, arquitectura y acuerdos de equipo, consulta [`CONTEXTO.md`](CONTEXTO.md).

---

## Índice

1. [Inicio rápido](#inicio-rápido)
2. [Estructura del proyecto](#estructura-del-proyecto)
3. [Estado y alcance del prototipo](#estado-y-alcance-del-prototipo)
4. [Asignación de vistas](#asignación-de-vistas)
5. [Reglas para evitar conflictos](#reglas-para-evitar-conflictos)
6. [Cómo crear una vista](#cómo-crear-una-vista)
7. [Uso de Tailwind CSS](#uso-de-tailwind-css)
8. [Integración y revisión](#integración-y-revisión)
9. [Accesibilidad y seguridad](#accesibilidad-y-seguridad)
10. [Marca e integraciones](#marca-e-integraciones)

---

## Inicio rápido

La aplicación Vite está dentro de `plantilla-celular/plantilla`. Ejecuta los comandos desde esa carpeta:

```bash
cd plantilla-celular/plantilla
npm install
npm run dev
```

Para generar y revisar la compilación de producción:

```bash
npm run build
npm run preview
```

**Tecnologías:** React 19, TypeScript, Vite y Tailwind CSS v4.

---

## Estructura del proyecto

```text
plantilla-celular/plantilla/
├── index.html                     # Documento HTML de entrada
├── package.json                   # Scripts y dependencias
├── public/
│   ├── agentes-logo.png           # Logo para fondo claro
│   └── agentes-logo-blanco.png    # Logo para fondo oscuro
└── src/
    ├── main.tsx                   # Monta React y carga los estilos globales
    ├── App.tsx                    # Composición principal e integración de vistas
    ├── components/
    │   ├── DeviceFrame.tsx        # Marco, barra de estado y área de pantalla
    │   └── SidePanels.tsx         # Paneles decorativos de computador
    ├── views/
    │   └── WelcomeView.tsx        # Vista actual: «Hola, mundo.»
    └── styles/
        └── index.css              # Tailwind, tema, marco y estilos compartidos
```

Las vistas futuras se agregan dentro de `src/views/`, cada una en su propio archivo. Si una vista necesita CSS adicional, se crea un archivo junto a ella, por ejemplo `TransfersView.css`. Ese archivo no debe modificar estilos globales.

### Responsabilidad de cada zona

| Archivo o carpeta | Responsabilidad | Quién lo modifica |
|---|---|---|
| `src/views/<Vista>View.tsx` | Contenido y comportamiento local de una vista | Persona asignada a esa vista |
| `src/views/<Vista>View.css` | Estilos locales opcionales de esa vista | La misma persona asignada |
| `src/App.tsx` | Seleccionar la vista activa y conectar navegación | Responsable de integración |
| `src/components/DeviceFrame.tsx` | Marco, escala, barra de estado y contenedor de pantalla | Responsable de infraestructura; cambios coordinados |
| `src/components/SidePanels.tsx` | Mensajes, logos y decoración lateral de escritorio | Responsable de marca; cambios coordinados |
| `src/styles/index.css` | Tailwind, colores del tema y reglas compartidas | Responsable de estilos globales; cambios coordinados |
| `package.json` y configuración | Dependencias, scripts y configuración de herramientas | Responsable técnico; cambios coordinados |

Las vistas reciben el espacio interior de `DeviceFrame`. **No deben renderizar otro `DeviceFrame` ni modificar el marco.** En escritorio, `SidePanels` muestra contenido de marca alrededor del celular; en teléfono real, esos paneles no se muestran.

---

## Estado y alcance del prototipo

La vista implementada actualmente es `WelcomeView`: muestra únicamente «Hola, mundo.» centrado. La navegación, los flujos financieros y las vistas de producto de la tabla siguiente son trabajo futuro, salvo que el equipo ya los haya implementado por separado.

La visión de Nexora incluye estos módulos:

| Módulo de producto | Comportamiento esperado |
|---|---|
| Transferencias globales | Comparar rutas de envío por tasa, tiempo y comisión. |
| Espejo financiero | Mostrar cuánto recibe el destinatario en su moneda antes de confirmar. |
| Asistente por voz | Entender una solicitud y preparar un borrador de operación. |
| Confirmación humana | Mostrar resumen y pedir confirmación explícita antes de cualquier movimiento. |
| Bolsillo familiar y metas | Compartir aportes y visualizar progreso de objetivos comunes. |
| Academia financiera | Presentar lecciones breves y progreso de aprendizaje. |
| Inversión y simulador | Explicar escenarios y permitir prácticas con datos simulados. |
| Protección financiera | Revisar señales de riesgo en mensajes, códigos QR u ofertas. |
| Tarjeta virtual y perfil | Consultar controles, privacidad y preferencias de accesibilidad. |

**Los datos son simulados** mientras no exista una integración aprobada y documentada. La interfaz no debe afirmar que una transferencia, inversión o pago real se ejecutó.

---

## Asignación de vistas

El equipo debe asignar una persona responsable por vista antes de empezar. Las rutas indicadas son archivos propuestos: si todavía no existen, la persona asignada los crea. Cada persona trabaja en su componente y sus estilos locales.

| Vista | Archivos asignados | Incluye |
|---|---|---|
| Bienvenida | `src/views/WelcomeView.tsx` | Entrada al prototipo y presentación inicial. Actualmente es solo «Hola, mundo.» |
| Inicio / resumen | `src/views/HomeView.tsx` y `HomeView.css` | Saldo, actividad reciente y accesos principales. |
| Explorar | `src/views/ExploreView.tsx` y `ExploreView.css` | Catálogo de herramientas, academia y simulador. |
| Transferencias | `src/views/TransfersView.tsx` y `TransfersView.css` | Destinatario, ruta, espejo de moneda, costos y revisión final. |
| Metas / bolsillo familiar | `src/views/GoalsView.tsx` y `GoalsView.css` | Metas personales, aportes y fondo compartido. |
| Asistente | `src/views/AssistantView.tsx` y `AssistantView.css` | Conversación, entrada de voz y borrador de operación. |
| Perfil / accesibilidad | `src/views/ProfileView.tsx` y `ProfileView.css` | Preferencias, privacidad, tamaño de texto y controles de tarjeta. |

Una persona puede encargarse de más de una vista si se acuerda con el equipo, pero cada archivo debe tener una persona responsable clara. La navegación y la conexión entre vistas corresponden a una sola persona integradora.

---

## Reglas para evitar conflictos

1. **Asignar antes de editar.** Registrar en el tablero del equipo la vista, la persona responsable y los archivos que va a tocar. No editar simultáneamente el mismo archivo.
2. **Mantener cada vista aislada.** Todo el JSX y el estado local de una vista van en su componente. Sus estilos van en su CSS local o como utilidades Tailwind en el JSX.
3. **No usar `App.tsx` como espacio de trabajo compartido.** Solo la persona integradora modifica `src/App.tsx`, y lo hace para importar vistas y conectar navegación. No pegar ahí el contenido completo de cada pantalla.
4. **No modificar infraestructura para resolver una necesidad local.** Las personas asignadas a vistas no cambian `DeviceFrame.tsx`, `SidePanels.tsx`, `index.css`, configuración ni dependencias para avanzar su pantalla.
5. **Acordar primero los elementos compartidos.** Si una vista requiere un componente, tipo, dato o callback utilizado por otras, proponer su nombre y contrato al integrador. Una sola persona crea o modifica el archivo compartido.
6. **Evitar estilos globales.** No usar selectores generales como `h1`, `button`, `body` o `*` en el CSS de una vista. Usar clases Tailwind en el componente o clases con prefijo propio, como `.transfers-summary`.
7. **No reemplazar trabajo ajeno.** Antes de guardar o combinar cambios, revisar la lista de archivos modificados. Si aparece un archivo asignado a otra persona, detener la integración y coordinarlo.
8. **Integrar una vista a la vez.** La persona integradora importa el componente terminado, conecta únicamente las props acordadas y comprueba que los archivos de otras vistas no hayan cambiado.
9. **Coordinar dependencias y recursos.** Consultar antes de añadir paquetes, cambiar scripts, renombrar archivos compartidos o reemplazar logos e imágenes de `public/`.
10. **Entregar con contexto.** Quien termina una vista informa qué archivos creó, qué props necesita, qué datos son simulados y qué falta integrar. Mantener los cambios de cada entrega pequeños y revisables.

Si el equipo usa Git, lo más seguro es trabajar en ramas separadas y combinar cada rama mediante revisión. Si varias personas trabajan en la misma rama, deben seguir igualmente la asignación de archivos y avisar antes de modificar una zona compartida.

---

## Cómo crear una vista

1. Crear `src/views/NombreView.tsx` y exportar un componente React, por ejemplo `export function HomeView() { ... }`.
2. Escribir dentro del componente únicamente el contenido que debe aparecer en la pantalla del teléfono. No incluir `<DeviceFrame>`.
3. Usar un `<main>` como contenedor principal y diseñar el contenido para el ancho móvil. La pantalla puede desplazarse verticalmente si el contenido supera el alto disponible.
4. Usar clases Tailwind en el JSX. Si se requiere CSS adicional, crear `NombreView.css`, importarlo desde esa vista y mantener selectores con prefijo propio.
5. No importar una vista nueva desde `App.tsx` directamente. Entregarla al responsable de integración para que la conecte.
6. Informar props, callbacks, datos de ejemplo y dependencias necesarias. No inventar una segunda copia de contratos compartidos.

Ejemplo mínimo:

```tsx
export function HomeView() {
  return (
    <main className="min-h-full bg-marfil p-6 text-petroleo">
      <h1 className="text-2xl font-bold">Inicio</h1>
    </main>
  )
}
```

---

## Uso de Tailwind CSS

Tailwind CSS v4 se importa desde `src/styles/index.css`; el tema de Nexora también se define allí. En los componentes, las utilidades se escriben en el atributo `className`:

```tsx
<main className="flex min-h-full items-center justify-center bg-white px-6 text-center">
  <h1 className="text-5xl font-extrabold tracking-tight text-petroleo">
    Hola, <span className="text-coral">mundo.</span>
  </h1>
</main>
```

Colores disponibles en las clases de Tailwind:

| Token | Valor | Ejemplos de clase |
|---|---|---|
| `petroleo` | `#193842` | `bg-petroleo`, `text-petroleo` |
| `oceano` | `#24515C` | `bg-oceano`, `text-oceano` |
| `coral` | `#E45B38` | `bg-coral`, `text-coral` |
| `menta` | `#D3EBDD` | `bg-menta`, `text-menta` |
| `marfil` | `#F8F7F3` | `bg-marfil`, `text-marfil` |
| `salmon` | `#EB927D` | `bg-salmon`, `text-salmon` |

Usa utilidades responsive cuando la composición necesite cambiar según el ancho, por ejemplo `text-2xl md:text-3xl`. No cambies los tokens compartidos ni agregues reglas globales en `index.css` sin coordinarlo con integración.

---

## Integración y revisión

La persona integradora conserva `App.tsx` como el lugar donde se selecciona la vista activa. Antes de combinar una vista, debe:

- confirmar que la persona asignada terminó y entregó los archivos acordados;
- conectar la vista con una importación y una selección de navegación, sin copiar su código;
- comprobar que las props y tipos coinciden con el contrato acordado;
- revisar que no se hayan incluido cambios accidentales en archivos de otra persona;
- ejecutar `npm run build` para detectar errores de TypeScript o compilación;
- abrir la app en una ventana de escritorio y, cuando sea posible, en un ancho móvil para revisar el diseño.

Los cambios al marco o a los paneles se integran aparte de las vistas, porque afectan a toda la aplicación.

---

## Accesibilidad y seguridad

- Mantener contraste suficiente, navegación por teclado y etiquetas accesibles para controles e iconos.
- Procurar objetivos táctiles de al menos 44 × 44 px y permitir texto ampliado.
- No depender solo del color para comunicar un estado.
- La experiencia debe poder adaptarse a distintos niveles de familiaridad financiera y a asistencia por voz.
- No guardar claves privadas ni credenciales en el frontend.
- Una operación financiera debe mostrar sus detalles y requerir confirmación explícita; la IA solo puede preparar una propuesta, nunca ejecutar movimientos por su cuenta.

---

## Marca e integraciones

- **Equipo:** Agentes P.
- **Frase de marca:** Plata sin fronteras.
- **Paneles de escritorio:** `src/components/SidePanels.tsx`.
- **Logos:** recursos en `public/`.
- **Colores:** declarados en el tema Tailwind de `src/styles/index.css`.
- **Belo, MPC e IA:** las integraciones requieren documentación y configuración aprobadas; hasta entonces, usar datos simulados.