import { z } from 'zod'

const UrlHttp = z.url({ protocol: /^https?$/, error: 'Debe ser una URL http(s) válida' })

export const LogroSchema = z.object({
  titulo: z.string('El título debe ser un texto').trim().min(1, 'El título es obligatorio'),
  descripcion: z.string('La descripción debe ser un texto').trim().optional(),
  porcentajeConcrecion: z
    .number('El porcentaje debe ser un número')
    .int('El porcentaje debe ser un entero')
    .min(0, 'El porcentaje mínimo es 0')
    .max(100, 'El porcentaje máximo es 100'),
  urlSistema: UrlHttp.nullish(),
  urlCodigoFuente: UrlHttp.nullish()
})

export const LogroPatchSchema = LogroSchema.partial().refine(
  (cambios) => Object.keys(cambios).length > 0,
  'Indicá al menos un campo para modificar'
)
