import { z } from 'zod'
import { TipoUbicacion } from '../domains/enums/TipoUbicacion.js'

export const UbicacionSchema = z.object({
  tipo: z.enum(Object.values(TipoUbicacion)),
  texto: z.string().min(1)
})
