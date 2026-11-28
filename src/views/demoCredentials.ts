/** Frontend adapter: lets the mock auth flow accept a document number and PIN
 * while keeping its existing email/password provider contract unchanged. */
export function normalizeDocument(value: string): string {
  return value.replace(/\D/g, '').slice(0, 10)
}

export function createDemoCredentials(documentNumber: string, pin: string) {
  const document = normalizeDocument(documentNumber)
  return {
    alias: `cc${document}`,
    password: `Nexora-${document}-${pin}!A`,
  }
}

export function spokenDocumentToDigits(transcript: string): string {
  const digitWords: Record<string, string> = {
    cero: '0', uno: '1', un: '1', una: '1', dos: '2', tres: '3', cuatro: '4',
    cinco: '5', seis: '6', siete: '7', ocho: '8', nueve: '9',
  }
  const words = transcript.toLocaleLowerCase('es-CO').normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/)
  return words.map((word) => digitWords[word] ?? word.replace(/\D/g, '')).join('').slice(0, 10)
}
