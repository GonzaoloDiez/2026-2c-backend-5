import { z } from 'zod'

// El proyecto viene en la URL: POST /proyectos/:proyectoId/colaboraciones
export const ColaboracionSchema = z.object({
  colaboradorId: z.string().min(1, 'El colaboradorId es obligatorio'),
  perfilId: z.string().min(1, 'El perfilId es obligatorio'),
  anonima: z.boolean().default(false)
})

// colaboradorId identifica a quien pide el cambio: solo la autora puede modificarla.
export const ColaboracionDateSchema = z.object({
  colaboradorId: z.string().min(1, 'El colaboradorId es obligatorio'),
  fecha: z.coerce.date().optional(),
  anonima: z.boolean().optional()
}).refine((cambios) => cambios.fecha !== undefined || cambios.anonima !== undefined, {
  message: 'Se debe indicar fecha o anonima para actualizar la colaboración'
})
