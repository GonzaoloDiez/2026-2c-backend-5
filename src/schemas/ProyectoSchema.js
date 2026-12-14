import { z } from 'zod'
import { EstadoProyecto } from '../domains/enums/EstadoProyecto.js'

// Habilidades, compromiso y modalidades ahora viven en el Perfil
export const ProyectoSchema = z.object({
  titulo: z.string().trim().min(1, 'El título es obligatorio'),
  descripcion: z.string().trim().min(1, 'La descripción es obligatoria')
})

export const ProyectoPatchSchema = ProyectoSchema.partial()

export const FinalizarProyectoSchema = z.object({
  estado: z.literal(
    EstadoProyecto.FINALIZADO,
    `El único estado permitido es '${EstadoProyecto.FINALIZADO}'`
  )
})

export const ProyectosSugeridosQuerySchema = z.object({
  colaboradorId: z
    .string('El colaboradorId es obligatorio')
    .trim()
    .min(1, 'El colaboradorId es obligatorio')
})
