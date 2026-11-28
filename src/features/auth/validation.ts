import { AppError } from '../../shared/errors/AppError.ts'
import type { RegisterAccountInput } from './models.ts'

const RESERVED_ALIASES = new Set(['admin', 'help', 'nexora', 'official', 'support', 'system'])

export function validateRegistration(input: RegisterAccountInput): RegisterAccountInput {
  const firstName = input.firstName.trim().replace(/\s+/g, ' ')
  const lastName = input.lastName.trim().replace(/\s+/g, ' ')
  const alias = input.alias.trim().toLowerCase()
  const email = input.email.trim().toLowerCase()

  if (firstName.length < 2 || firstName.length > 50 || lastName.length < 2 || lastName.length > 50) {
    throw new AppError('VALIDATION_ERROR', 'Revisa tu nombre y apellido.')
  }
  if (!/^[a-z0-9][a-z0-9._-]{2,23}$/.test(alias) || RESERVED_ALIASES.has(alias)) {
    throw new AppError('VALIDATION_ERROR', 'El nombre de usuario no tiene un formato válido.')
  }
  if (email.length > 100 || !/^[a-z0-9._%+-]+@example\.test$/.test(email)) {
    throw new AppError('VALIDATION_ERROR', 'Usa un correo ficticio terminado en @example.test.')
  }
  if (
    input.password.length < 8 ||
    input.password.length > 128 ||
    !/[a-z]/.test(input.password) ||
    !/[A-Z]/.test(input.password) ||
    !/[0-9]/.test(input.password) ||
    !/[^A-Za-z0-9]/.test(input.password)
  ) {
    throw new AppError(
      'VALIDATION_ERROR',
      'La contraseña debe tener 8 caracteres e incluir mayúscula, minúscula, número y símbolo.',
    )
  }

  return { firstName, lastName, alias, email, password: input.password }
}
