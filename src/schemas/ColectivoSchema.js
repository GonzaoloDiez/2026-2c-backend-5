import { z } from 'zod'
import { UbicacionSchema } from './UbicacionSchema.js'
import { TipoColectivo } from '../domains/enums/TipoColectivo.js'

export const ColectivoSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio'),
  descripcion: z.string().min(1, 'La descripción es obligatoria'),
  ubicacion: UbicacionSchema.optional(),
  tipo: z.enum(Object.values(TipoColectivo))
})

export const ColectivoPatchSchema = ColectivoSchema.partial()
