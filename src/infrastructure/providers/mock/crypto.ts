const PASSWORD_ITERATIONS = 600_000
const CODE_ITERATIONS = 120_000

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function derive(value: string, salt: Uint8Array, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(value), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  )
  return toHex(new Uint8Array(bits))
}

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { salt: toHex(salt), hash: await derive(password, salt, PASSWORD_ITERATIONS) }
}

export async function verifyPassword(password: string, saltHex: string, expectedHash: string): Promise<boolean> {
  const salt = Uint8Array.from(saltHex.match(/.{2}/g) ?? [], (byte) => Number.parseInt(byte, 16))
  const actualHash = await derive(password, salt, PASSWORD_ITERATIONS)
  if (actualHash.length !== expectedHash.length) return false
  let difference = 0
  for (let index = 0; index < actualHash.length; index += 1) {
    difference |= actualHash.charCodeAt(index) ^ expectedHash.charCodeAt(index)
  }
  return difference === 0
}

export async function hashVerificationCode(code: string): Promise<{ salt: string; hash: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { salt: toHex(salt), hash: await derive(code, salt, CODE_ITERATIONS) }
}

export async function verifyCode(code: string, saltHex: string, expectedHash: string): Promise<boolean> {
  const salt = Uint8Array.from(saltHex.match(/.{2}/g) ?? [], (byte) => Number.parseInt(byte, 16))
  const actualHash = await derive(code, salt, CODE_ITERATIONS)
  if (actualHash.length !== expectedHash.length) return false
  let difference = 0
  for (let index = 0; index < actualHash.length; index += 1) {
    difference |= actualHash.charCodeAt(index) ^ expectedHash.charCodeAt(index)
  }
  return difference === 0
}

export function randomId(): string {
  return crypto.randomUUID()
}

export function randomVerificationCode(): string {
  const limit = Math.floor(0x1_0000_0000 / 1_000_000) * 1_000_000
  let value: number
  do {
    value = crypto.getRandomValues(new Uint32Array(1))[0]
  } while (value >= limit)
  return String(value % 1_000_000).padStart(6, '0')
}

export function randomTagSuffix(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(3))).toUpperCase()
}
