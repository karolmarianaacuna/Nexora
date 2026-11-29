/** Credenciales ficticias y públicas para la presentación del prototipo. */
export const JURY_DEMO_DOCUMENT = '1023456789'
export const JURY_DEMO_PIN = '2468'
export const JURY_DEMO_ALIAS = `cc${JURY_DEMO_DOCUMENT}`
export const JURY_DEMO_EMAIL = 'jurado@example.test'

export function juryDemoPassword(): string {
  return `Nexora-${JURY_DEMO_DOCUMENT}-${JURY_DEMO_PIN}!A`
}
