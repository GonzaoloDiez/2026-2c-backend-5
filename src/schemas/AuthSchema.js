import { z } from 'zod'
import { ColectivoSchema } from './ColectivoSchema.js'
import { ColaboradorSchema } from './ColaboradorSchema.js'

const EmailSchema = z
  .string('El email debe ser un texto')
  .trim()
  .toLowerCase()
  .pipe(z.email('El email no es válido'))

const PasswordNuevaSchema = z
  .string('La contraseña debe ser un texto')
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña no puede superar los 72 caracteres')

const Credenciales = { email: EmailSchema, password: PasswordNuevaSchema }

export const RegistroColectivoSchema = ColectivoSchema.extend(Credenciales)

// POST /auth/registro/colaborador: los datos de la colaboradora + los de la cuenta.
export const RegistroColaboradorSchema = ColaboradorSchema.safeExtend(Credenciales)

// POST /auth/login. Acá no se validan las reglas de la contraseña: si no coincide, es 401.
export const LoginSchema = z.object({
  email: EmailSchema,
  password: z.string('La contraseña debe ser un texto').min(1, 'La contraseña es obligatoria')
})
