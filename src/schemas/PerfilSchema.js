import { z } from 'zod'
import { UnidadCompromiso } from '../domains/enums/UnidadCompromiso.js'
import { ModalidadColaboracion } from '../domains/enums/ModalidadColaboracion.js'

export const CompromisoSchema = z.object({
  cantidad: z
    .number('La cantidad de horas debe ser un número')
    .positive('La cantidad de horas debe ser mayor a 0'),
  tipo: z.enum(UnidadCompromiso, 'La unidad de compromiso no es válida')
})

const CodigoHabilidadSchema = z
  .string('El código de habilidad debe ser un texto')
  .trim()
  .min(1, 'El código de habilidad no puede estar vacío')

const sinDuplicados = (lista) => [...new Set(lista)]

// Sin refinamientos, para poder usar .partial() en el PATCH
const PerfilBaseSchema = z.object({
  descripcion: z
    .string('La descripción debe ser un texto')
    .trim()
    .min(1, 'La descripción del perfil es obligatoria'),
  habilidadesRequeridasCodigo: z
    .array(CodigoHabilidadSchema)
    .min(1, 'El perfil necesita al menos una habilidad requerida')
    .transform(sinDuplicados),
  habilidadesOpcionalesCodigo: z
    .array(CodigoHabilidadSchema)
    .transform(sinDuplicados)
    .optional(),
  tipoCompromiso: CompromisoSchema,
  modalidadesColaboracion: z
    .array(z.enum(ModalidadColaboracion, 'La modalidad de colaboración no es válida'))
    .min(1, 'Indicá al menos una modalidad de colaboración')
    .transform(sinDuplicados)
})

const validarSolapamiento = (datos, ctx) => {
  const requeridas = datos.habilidadesRequeridasCodigo ?? []
  const opcionales = datos.habilidadesOpcionalesCodigo ?? []
  const repetidas = opcionales.filter((codigo) => requeridas.includes(codigo))

  if (repetidas.length > 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['habilidadesOpcionalesCodigo'],
      message: `Las habilidades ${repetidas.join(', ')} no pueden ser requeridas y opcionales a la vez`
    })
  }
}

export const PerfilSchema = PerfilBaseSchema.superRefine(validarSolapamiento)

export const PerfilPatchSchema = PerfilBaseSchema.partial()
  .superRefine(validarSolapamiento)
  .refine(
    (cambios) => Object.keys(cambios).length > 0,
    'Indicá al menos un campo para modificar'
  )
