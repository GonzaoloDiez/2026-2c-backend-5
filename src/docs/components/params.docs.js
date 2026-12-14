import { z } from 'zod'

// Id de Mongo (ObjectId): 24 caracteres hexadecimales.
export const ObjectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/)
  .meta({ id: 'ObjectId', example: '66f0c0ffee0000000000abcd' })

// Uso: requestParams: idParams('Id del colectivo')
export const idParams = (descripcion, nombre = 'id') => ({
  path: z.object({
    [nombre]: ObjectIdSchema.meta({ description: descripcion })
  })
})

// Para rutas anidadas con varios ids.
// Uso: requestParams: pathParams({ colectivoId: 'Id del colectivo', proyectoId: 'Id del proyecto' })
export const pathParams = (descripciones) => ({
  path: z.object(
    Object.fromEntries(
      Object.entries(descripciones).map(([nombre, descripcion]) => [
        nombre,
        ObjectIdSchema.meta({ description: descripcion })
      ])
    )
  )
})
