import { z } from 'zod'

// Mismo criterio que Habilidad.#normalizarTitulo: el código se deriva del título,
// así que el título tiene que dejar al menos un carácter [a-z0-9] después de normalizar.
const generaCodigoValido = (titulo) =>
  /[a-z0-9]/.test(titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))

const TituloSchema = z
  .string({ error: (i) => (i.input === undefined ? 'El título es obligatorio' : 'El título debe ser un texto') })
  .trim()
  .min(1, 'El título es obligatorio')
  .max(100, 'El título no puede superar los 100 caracteres')
  .refine(generaCodigoValido, 'El título debe contener al menos una letra o un número')

const DescripcionSchema = z
  .string({ error: (i) => (i.input === undefined ? 'La descripción es obligatoria' : 'La descripción debe ser un texto') })
  .trim()
  .min(1, 'La descripción es obligatoria')
  .max(500, 'La descripción no puede superar los 500 caracteres')

// POST y PUT: ambos campos obligatorios.
// El código NO se recibe: lo genera el dominio a partir del título.
export const HabilidadSchema = z.object({
  titulo: TituloSchema,
  descripcion: DescripcionSchema
})

// PATCH: cualquier subconjunto, pero al menos un campo.
export const HabilidadPatchSchema = HabilidadSchema.partial().refine(
  (cambios) => Object.keys(cambios).length > 0,
  'Indicá al menos un campo para modificar'
)
