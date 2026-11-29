# Nexora — contexto del proyecto

> **Plata sin fronteras.** Documento de contexto para el equipo y para cualquier asistente que contribuya al proyecto. Leer junto con `README.md` antes de cambiar código.

## 1. Producto

Nexora es el concepto de una aplicación financiera inclusiva para enviar, ahorrar, invertir y proteger dinero entre países. El proyecto pertenece al equipo **Agentes P**, para el **Hackathon 30X, Reto 02 (Belo)**.

La interfaz debe ayudar a las personas a entender qué va a pasar con su dinero y sentirse seguras al usarlo. Está pensada para usuarios expertos, familias con miembros en distintos países, adultos mayores y personas con dificultades de lectura o escritura.

**Formato:** aplicación web diseñada primero para celular. En escritorio, el celular se presenta dentro de un marco de CSS y se acompaña de paneles de marca. En un celular real, el marco se oculta y la interfaz ocupa la pantalla.

### Estado real del código

El prototipo implementado contiene la plantilla React, una pantalla `SplashScreen` que se muestra en cada carga completa y luego pasa a `WelcomeView`, que muestra «Hola, mundo.». La animación usa `public/nexora-splash.json` y cubre el área interior completa del celular detrás de los indicadores de estado e inicio; su estado no se guarda entre cargas. Los módulos de producto descritos más adelante son objetivos y propuestas para el equipo; no se deben tratar como funciones implementadas hasta que exista código integrado que las soporte. Los datos y operaciones del prototipo son simulados.

## 2. Regla principal de interfaz: construir dentro del celular

El producto que desarrolla el equipo vive dentro de la pantalla de `DeviceFrame`. Los paneles laterales, el marco, la barra de estado, el notch y los controles decorativos forman parte de la plantilla compartida.

```text
Escritorio: panel de marca | marco del celular / vista activa | panel de marca
Teléfono:   vista activa a pantalla completa
```

| Área | Archivos | Regla de trabajo |
|---|---|---|
| Vista que ve el usuario | `src/views/` | Cada pantalla nueva va en su propio componente. |
| Integración y selección de la vista | `src/App.tsx` | Lo modifica solo la persona integradora. |
| Marco, área de contenido, notch y barra de estado | `src/components/DeviceFrame.tsx` | Infraestructura compartida; no modificar para resolver estilos locales de una vista. |
| Paneles externos de marca | `src/components/SidePanels.tsx` | Infraestructura visual compartida; no son pantallas de la app. |
| Tema, Tailwind y estilos del marco | `src/styles/index.css` | Estilos globales compartidos; coordinar cualquier cambio. |

Las vistas no deben renderizar su propio `DeviceFrame`, barra de estado ni notch. `App.tsx` compone la plantilla y muestra la vista elegida. El contenido de una vista se entrega como `children` a `DeviceFrame`.

### Límites del área de pantalla

- En el marco de escritorio, el área interior usa un ancho base de **393 px** y desplazamiento vertical interno cuando hace falta.
- En teléfono real, el contenido ocupa el ancho disponible y respeta las áreas seguras del sistema.
- Diseñar primero para un ancho móvil aproximado de **320 a 430 px**. El marco se escala para caber en la ventana de escritorio.
- No crear una versión de escritorio de las pantallas financieras: el escritorio es una presentación del teléfono.
- Evitar desbordamiento horizontal. Si una fila requiere desplazamiento lateral, debe controlar su propio `overflow-x-auto`.
- Mantener el scroll del contenido dentro del área del celular; no trasladarlo al `body`.
- Preferir `w-full`, `max-w-full`, `min-h-full`, flex y grid. No usar `w-screen`, `100vw` o `h-screen` dentro de una vista porque toman como referencia la ventana, no la pantalla del celular.
- La navegación inferior, si se implementa, pertenece a la app y debe vivir dentro de la vista o de un componente compartido integrado dentro de `DeviceFrame`. Reservar espacio para que no tape el contenido.
- No añadir una segunda barra de estado ni otro notch: ya los dibuja `DeviceFrame`.

## 3. Estructura actual y estructura futura

La raíz del repositorio Git es también la raíz de la aplicación Vite. `package.json`, `src/`, `public/`, `README.md` y este `CONTEXTO.md` están en el mismo nivel. No hay que entrar a una subcarpeta para instalar o ejecutar la app.

```text
Nexora/
├── README.md                     # Guía para ejecutar y colaborar
├── CONTEXTO.md                   # Producto, arquitectura y acuerdos del equipo
├── package.json                  # Scripts y dependencias de la app
├── index.html
├── public/                       # Logos y recursos estáticos
└── src/
    ├── main.tsx                  # Punto de entrada React; importa estilos globales
    ├── App.tsx                   # Integración y selección de vista
    ├── components/
    │   ├── DeviceFrame.tsx       # Marco y área de pantalla
    │   └── SidePanels.tsx        # Paneles externos para escritorio
    ├── views/
    │   ├── SplashScreen.tsx      # Animación de entrada al cargar la página
    │   ├── SplashScreen.css      # Presentación del splash
    │   └── WelcomeView.tsx       # Vista después de la animación
    └── styles/
        └── index.css             # Tailwind, tokens y estilos compartidos
```

Carpetas como `features/`, `services/`, `mocks/` y `types/` pueden proponerse cuando una necesidad concreta lo requiera. **No existen todavía en esta plantilla**; acordar su diseño antes de crearlas para evitar estructuras duplicadas.

## 4. Objetivos del producto

Estos módulos son el alcance conceptual previsto. Cada uno debe implementarse como vista o componente aislado cuando el equipo lo asigne:

| Área | Propósito |
|---|---|
| Inicio | Resumen de saldos, actividad y accesos frecuentes. |
| Mover dinero | Comparar transferencias internacionales por tasa, costo y tiempo, mostrar cuánto recibe el destinatario y permitir revisar el envío. |
| Asistente por voz | Recibir una instrucción y preparar una propuesta que la persona pueda revisar. |
| Ahorro en familia | Mostrar metas personales y un fondo compartido con familiares en otros países. |
| Inversión y simulador | Explicar perfiles y escenarios; permitir prácticas sin riesgo con datos simulados. |
| Protección | Ayudar a detectar posibles fraudes en códigos QR, mensajes, ofertas o facturas. |
| Aprender | Ofrecer lecciones financieras según la experiencia de cada usuario. |
| Perfil | Configurar accesibilidad, privacidad y seguridad. |

### Asignación sugerida por vista

Los archivos futuros se crean en `src/views/`. La asignación debe anotarse en el tablero del equipo antes de comenzar; una persona es dueña de cada archivo durante ese trabajo.

| Vista / persona responsable | Archivos propios | Alcance |
|---|---|---|
| Entrada / splash | `SplashScreen.tsx`, `SplashScreen.css` y `public/nexora-splash.json` | Animación de entrada en cada carga completa. |
| Bienvenida | `WelcomeView.tsx` | Vista después del splash; actualmente muestra «Hola, mundo.». |
| Inicio / resumen | `HomeView.tsx` y `HomeView.css` | Saldo, actividad y accesos rápidos. |
| Explorar | `ExploreView.tsx` y `ExploreView.css` | Descubrir herramientas, academia y simuladores. |
| Transferencias | `TransfersView.tsx` y `TransfersView.css` | Destinatario, ruta, espejo de moneda, costos y revisión previa. |
| Metas / bolsillo familiar | `GoalsView.tsx` y `GoalsView.css` | Progreso de ahorro y aportes compartidos. |
| Asistente | `AssistantView.tsx` y `AssistantView.css` | Conversación y borrador de una operación. |
| Perfil / accesibilidad | `ProfileView.tsx` y `ProfileView.css` | Preferencias, privacidad, accesibilidad y controles. |

Los nombres de las personas se acuerdan entre el equipo; esta tabla define límites sugeridos de archivos y responsabilidad, no asigna personas automáticamente.

## 5. Cómo trabajar en una vista

1. Confirmar con el equipo la vista asignada y registrar quién modifica sus archivos.
2. Crear un componente independiente `NombreView.tsx` en `src/views/`.
3. Mantener en ese componente el JSX y el estado local de la pantalla. No copiar la pantalla dentro de `App.tsx`.
4. Crear un CSS junto al componente solo cuando Tailwind no alcance. Importarlo desde esa vista y usar nombres de clase con un prefijo propio, por ejemplo `transfers-summary`.
5. No renderizar `DeviceFrame` desde la vista. La persona integradora le pasa la vista a la plantilla.
6. Si se necesita compartir datos, tipos, callbacks o componentes, acordar primero el contrato con integración. No crear copias con nombres distintos.
7. Al entregar, enumerar archivos modificados, datos simulados, props requeridas y asuntos pendientes.

Ejemplo de una vista aislada:

```tsx
export function HomeView() {
  return (
    <main className="min-h-full bg-marfil p-6 text-petroleo">
      <h1 className="text-2xl font-bold">Inicio</h1>
    </main>
  )
}
```

## 6. Acuerdos para evitar choques y sobrescrituras

1. **Una persona por archivo a la vez.** No editar el mismo componente o CSS en paralelo. Si hace falta cambiarlo, coordinar una entrega o esperar a que la persona responsable termine.
2. **`App.tsx` tiene un solo responsable de integración.** El resto entrega componentes aislados; no modifica imports, navegación ni selección de vista.
3. **Los archivos compartidos tienen responsable.** `DeviceFrame.tsx`, `SidePanels.tsx`, `styles/index.css`, `package.json`, la configuración y recursos de marca no se editan como parte normal del trabajo de una vista. Los cambios necesarios se proponen y se asignan expresamente.
4. **No agregar dependencias por cuenta propia.** Proponer el paquete y su motivo; la persona responsable técnica decide e integra el cambio.
5. **Evitar selectores globales en estilos de vista.** No poner reglas generales para `body`, `h1`, `button` o `*`. Usar utilidades en el JSX o clases con prefijo exclusivo de la vista.
6. **Revisar los archivos antes de integrar.** Comparar la lista de cambios con la asignación del tablero. Si aparece un archivo de otra persona, no sobrescribirlo; hablar con su responsable.
7. **Integrar una vista a la vez.** La persona integradora añade el import y conecta la vista con el contrato acordado. No copiar/pegar código ni reemplazar `App.tsx` completo.
8. **Usar ramas Git cuando sea posible.** Cada aporte se desarrolla en una rama y se revisa antes de combinar. En una rama compartida, mantener la asignación de archivos y avisar antes de tocar un archivo común.

## 7. Tailwind y estilos

Tailwind CSS v4 se carga desde `src/styles/index.css`; los colores personalizados también se definen allí. Usar utilidades en `className`:

```tsx
<main className="flex min-h-full items-center justify-center bg-white px-6 text-center">
  <h1 className="text-5xl font-extrabold tracking-tight text-petroleo">
    Hola, <span className="text-coral">mundo.</span>
  </h1>
</main>
```

| Token | Hex | Clases de ejemplo |
|---|---|---|
| `petroleo` | `#193842` | `bg-petroleo`, `text-petroleo` |
| `oceano` | `#24515C` | `bg-oceano`, `text-oceano` |
| `coral` | `#E45B38` | `bg-coral`, `text-coral` |
| `menta` | `#D3EBDD` | `bg-menta`, `text-menta` |
| `marfil` | `#F8F7F3` | `bg-marfil`, `text-marfil` |
| `salmon` | `#EB927D` | `bg-salmon`, `text-salmon` |

Usar modificadores responsive de Tailwind si una composición lo necesita (`text-2xl md:text-3xl`), sin convertir la vista móvil en una página de escritorio. No cambiar ni duplicar los tokens sin coordinarlo.

## 8. Integración, comandos y revisión

La persona integradora conserva `src/App.tsx` como punto de composición: importa la vista elegida y la coloca dentro de `<DeviceFrame>`. La navegación entre vistas, si se agrega, se decide centralmente; no hay que asumir que React Router está instalado.

Desde la raíz del repositorio:

```bash
npm install
npm run dev
npm run build
```

Antes de combinar una vista, revisar los archivos modificados, validar que no se tocó infraestructura sin acuerdo y ejecutar `npm run build`. Abrir el prototipo en escritorio y en un ancho de teléfono para revisar el encuadre, el scroll y los elementos táctiles.

## 9. Principios visuales, inclusión y seguridad

- **Claridad:** lenguaje cotidiano y una tarea principal clara por pantalla.
- **Inclusión:** ofrecer progresivamente experiencias esencial, avanzada y asistida por voz.
- **Accesibilidad:** contraste legible, navegación por teclado, soporte para lectores de pantalla, texto ajustable y objetivos táctiles de al menos 44 × 44 px.
- **Honestidad:** identificar datos simulados y no prometer capacidades que no se hayan implementado.
- **Control humano:** la IA puede explicar o preparar una operación; el usuario revisa, confirma y autentica. La IA no ejecuta movimientos por sí sola.
- **Seguridad:** nunca incluir secretos o credenciales en el frontend. Integraciones reales deben pasar por un backend propio.

## 10. Identidad visual e integraciones

**Estilo:** fintech premium, minimalista y con espacio en blanco. Usar montos y acciones con jerarquía clara, iconografía consistente y microinteracciones discretas. Evitar dashboards genéricos, saturación de tarjetas, emojis como iconos y sombras intensas.

| Color | Hex | Uso sugerido |
|---|---|---|
| Blanco | `#FFFFFF` | Superficie principal |
| Petróleo | `#193842` | Texto y acciones principales |
| Océano | `#24515C` | Secundario |
| Coral | `#E45B38` | Acentos y acciones destacadas |
| Menta | `#D3EBDD` | Superficies suaves |
| Marfil | `#F8F7F3` | Fondo complementario |
| Salmón | `#EB927D` | Acento de tarjeta |

La plantilla usa React, TypeScript, Vite y Tailwind CSS v4. Los logos están en `public/`. Belo, MPC y servicios de IA son integraciones previstas, pendientes de documentación y backend; hasta entonces, usar datos simulados. No asumir que bibliotecas como React Router o Lucide están instaladas: confirmar `package.json` antes de importarlas.

## Instrucciones para asistentes de IA

- Leer `README.md` y este `CONTEXTO.md` antes de implementar una vista.
- Confirmar el estado real del código inspeccionando los archivos; distinguir lo implementado de lo propuesto en este documento.
- Trabajar solo en los archivos asignados a la tarea. Crear vistas aisladas y no sobrescribir `App.tsx` ni archivos compartidos para añadir una pantalla.
- No cambiar marco, paneles, tema, dependencias o configuración a menos que el usuario lo solicite directamente o sea imprescindible; si lo es, explicar el cambio y limitar su alcance.
- No inventar datos reales, integraciones, rutas ni dependencias.
- Respetar la estética y los principios de accesibilidad, seguridad y confirmación humana descritos aquí.
