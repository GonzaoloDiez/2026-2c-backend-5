import { z } from 'zod'
import { UbicacionSchema } from '../../schemas/UbicacionSchema.js'
import { TipoColectivo } from '../../domains/enums/TipoColectivo.js'
import { ObjectIdSchema } from './params.docs.js'

// Datos de una entidad relacionada que vienen dentro de otra respuesta (src/services/resumenes.js).
// Son null si la entidad fue dada de baja.

export const ColectivoResumen = z
  .object({
    id: ObjectIdSchema,
    nombre: z.string(),
    descripcion: z.string(),
    ubicacion: UbicacionSchema.nullable(),
    tipo: z.enum(Object.values(TipoColectivo))
  })
  .nullable()
  .meta({ id: 'ColectivoResumen', description: 'El colectivo dueño, para no tener que pedirlo aparte' })

export const ProyectoResumen = z
  .object({ id: ObjectIdSchema, titulo: z.string() })
  .nullable()
  .meta({ id: 'ProyectoResumen' })

export const ColaboradorResumen = z
  .object({
    id: ObjectIdSchema,
    nombreFantasia: z.string().nullable(),
    nombre: z.string().nullable(),
    apellido: z.string().nullable(),
    urlPerfilGit: z.string().nullable()
  })
  .nullable()
  .meta({ id: 'ColaboradorResumen', description: 'Solo los datos públicos: nunca el contacto' })
