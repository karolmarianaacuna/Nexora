# Nexora

## Ejecutar en desarrollo

La raíz del repositorio ya es la raíz de la aplicación. Abre una terminal en esta carpeta y ejecuta:

```bash
npm install
npm run dev
```

Vite mostrará en la terminal la dirección local para abrir el proyecto en el navegador, normalmente `http://localhost:5173`.

## Compilar para producción

```bash
npm run build
```

El resultado se genera en `dist/`.

## Revisar la compilación local

Después de compilar, ejecuta:

```bash
npm run preview
```

Para detener el servidor de desarrollo o de vista previa, presiona `Ctrl + C` en la terminal.

## Flujo de autenticación

El recorrido de bienvenida, registro, verificación, onboarding y activación usa el proveedor `Mock` en memoria. No requiere dependencias npm adicionales: reutiliza React, Vite, TypeScript y Web Crypto disponibles en el navegador.

Las contraseñas se derivan con PBKDF2-SHA-256; no se guardan en texto plano ni en `localStorage`. Los códigos de verificación son temporales y se muestran en pantalla para la simulación: no se envía correo. Las sesiones, cuentas y billeteras se reinician al recargar la página. Este proveedor no es un backend de producción ni autoriza movimientos de dinero real; Supabase sigue pendiente de integración.

Comandos de validación:

```bash
npm run typecheck
npm test
```

La suite usa el test runner integrado de Node y la eliminación experimental de tipos, validada con Node 22.20.0. Incluye registro, credenciales incorrectas, duplicados, verificación, onboarding, activación idempotente y aislamiento de billeteras.