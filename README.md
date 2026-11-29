# Nexora — Plata sin fronteras, sin miedo

![Hackathon 30X](https://img.shields.io/badge/Hackathon-30X-0F3D4C?style=for-the-badge)
![Reto Belo](https://img.shields.io/badge/Reto_02-Belo_Plata_sin_Fronteras-E06D53?style=for-the-badge)
![Stack](https://img.shields.io/badge/React_·_TypeScript_·_Vite-1E293B?style=for-the-badge)
![Control Humano](https://img.shields.io/badge/IA_Segura-Control_Humano_100%25-2E7D6B?style=for-the-badge)

**Equipo:** Agentes P  
**Demo en vivo:** [https://nexora-chi-two-37.vercel.app](https://nexora-chi-two-37.vercel.app)

---

## 1. El problema que resolvemos

En Latinoamérica, mover dinero entre países sigue siendo una experiencia llena de fricción y miedo por dos dolores críticos:

1. **Estafas en tiempo real:** mensajes de urgencia familiar por WhatsApp, códigos QR alterados y ofertas falsas que aprovechan la presión emocional para provocar transferencias irreversibles.
2. **El "efecto pasamanos":** al recibir una remesa o pago internacional, millones de personas retiran el 100% a moneda local de inmediato por desconfianza o falta de claridad, perdiendo poder adquisitivo frente a la inflación y comisiones ocultas.

---

## 2. Qué es Nexora

**Nexora** es un copiloto financiero diseñado como una **capa modular integrable en Belo**, pensado para migrantes, freelancers y personas sin experiencia bancaria. Combina transparencia radical, educación práctica y asistencia conversacional por voz.

> **Principio innegociable de seguridad:** *La IA explica, previene y prepara borradores, pero **el humano siempre decide**.* Nexora no utiliza agentes autónomos que muevan dinero sin confirmación explícita del usuario.

---

## 3. Guía rápida para jurados (recorrido en 2 minutos)

1. Abre la demo en [https://nexora-chi-two-37.vercel.app](https://nexora-chi-two-37.vercel.app) (diseñada en marco móvil estricto de `393px`).
2. Usa el **acceso rápido para jurados** en el Login (o crea una cuenta simulada en 10 segundos).
3. En **Inicio**, pulsa **Recibir** para probar el **Plan Anti-Pasamanos** con una remesa simulada de `+$300 USDC`.
4. Toca el botón coral del **micrófono** para hablar con **Tu Contador Nexora** en modo *En Vivo* (ej. *"Quiero enviar 250 mil pesos a mi mamá en Chile"* o *"Quiero invertir mi dinero"*).
5. En **Transferencia Global**, prueba el **GPS del dinero**, el **Espejo Financiero** y selecciona un monto alto o destinatario nuevo para ver la **Pausa Humana interactiva de 5 segundos con alerta de voz**.
6. Abre **Protección** para analizar mensajes sospechosos, códigos QR o facturas con el **Escudo Anti-Estafas**.

---

## 4. Módulos y funcionalidades

| Módulo | Qué resuelve | Cómo funciona |
| :--- | :--- | :--- |
| **Plan Anti-Pasamanos** (`HomeView`) | Evita retirar el 100% de las remesas y perder contra la inflación. | Simula la llegada de USDC, calcula la pérdida estimada si se retira todo hoy y permite dividir el dinero en 1 toque (gastos locales, USDC con rendimiento y ahorro). |
| **Transferencia Global** (`TransfersView`) | Elimina comisiones ocultas, rechazos y envíos impulsivos. | Incluye **GPS del dinero** (comparativa de rutas, tiempos y ahorro frente a bancos/remesadoras), **Espejo Financiero** (cuánto sale vs. cuánto recibe exacto), semáforo de validación sin rechazos y **Pausa Humana de 5s con voz**. |
| **Centro de Protección** (`ProtectionView`) | Frena estafas por WhatsApp, SMS, QR y facturas falsas. | Motor heurístico local que analiza texto, enlaces/QR y cobros, entregando un veredicto de riesgo claro y acciones recomendadas sin enviar datos sensibles a terceros. |
| **Tu Contador Nexora** (`AssistantView`) | Acompaña a usuarios sin experiencia bancaria en lenguaje humano. | Modo *En Vivo* con `Web Speech API` + `speechSynthesis`. Responde por voz, prepara borradores de transferencia y conecta directamente con el módulo de Inversiones. |
| **Inversiones con IA** | Orienta a usuarios que quieren hacer crecer su saldo. | Integrado con Gemini a través de una **Vercel Serverless Function** (`/api/gemini`), manteniendo la API key 100% protegida en servidor. |
| **Ecosistema Complementario** | Fomenta hábitos financieros y colaboración familiar. | Incluye **Bolsillo Familiar** multipaís, **Pasaporte Financiero** (misiones y logros), **Simulador** y **Educación**. |

---

## 5. Arquitectura y Stack Técnico

* **Frontend:** React, TypeScript, Vite y Tailwind CSS.
* **Voz nativa en navegador:** `Web Speech API` (reconocimiento) y `speechSynthesis` (respuesta hablada), garantizando latencia cero y disponibilidad sin depender de cuotas externas en el asistente principal.
* **Backend Serverless (Inversiones):** Vercel Serverless Function (`/api/gemini`) con variables de entorno privadas (`GEMINI_API_KEY`), evitando exponer secretos en el cliente.
* **Seguridad y criptografía local:** `Web Crypto API` con derivación de contraseñas mediante **PBKDF2-SHA-256** (cero almacenamiento en texto plano ni en `localStorage`).
* **Integración con Belo:** Interfaz construida con arquitectura modular y tokens de diseño, lista para adoptar el *design system* de Belo y conectarse a sus APIs reales de liquidez, KYC y rieles USDC.

---

## 6. Ejecutar en desarrollo

La raíz del repositorio es la raíz de la aplicación. Abre una terminal y ejecuta:

```bash
npm install
npm run dev