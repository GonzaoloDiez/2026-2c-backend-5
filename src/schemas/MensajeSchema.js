import { z } from 'zod'

const ObjectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Debe ser un ObjectId válido')

export const MensajeSchema = z.object({
  colectivoId: ObjectIdSchema,
  colaboradorId: ObjectIdSchema,
  proyectoId: ObjectIdSchema,
  perfilId: ObjectIdSchema,
  texto: z.string().trim().min(1, 'El texto del mensaje es obligatorio')
})

export const MensajeLeidoSchema = z.object({
  colaboradorId: ObjectIdSchema
})
