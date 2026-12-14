import { z } from 'zod'
import {
  ColectivoSchema,
  ColectivoPatchSchema
} from '../../schemas/ColectivoSchema.js'
import { UbicacionSchema } from '../../schemas/UbicacionSchema.js'
import { TipoColectivo } from '../../domains/enums/TipoColectivo.js'
import { ObjectIdSchema, idParams } from '../components/params.docs.js'
import { errorResponses } from '../components/errors.docs.js'

const ejemplo = {
  nombre: 'Fundación Manos Abiertas',
  descripcion: 'Acompañamiento a comedores barriales',
  ubicacion: { tipo: 'PROVINCIA', texto: 'Buenos Aires' },
  tipo: 'FUNDACION'
}

// 1) Cuerpos de request: se reutilizan los schemas de validación existentes.
const ColectivoInput = ColectivoSchema.meta({
  id: 'ColectivoInput',
  example: ejemplo
})
const ColectivoPatchInput = ColectivoPatchSchema.meta({
  id: 'ColectivoPatchInput',
  description: 'Cualquier subconjunto de los campos del colectivo'
})

// 2) Respuesta: coincide con toDTO() de ColectivoService.
const ColectivoResponse = z
  .object({
    id: ObjectIdSchema,
    nombre: z.string(),
    descripcion: z.string(),
    ubicacion: UbicacionSchema.optional(),
    tipo: z.enum(Object.values(TipoColectivo))
  })
  .meta({ id: 'Colectivo', example: { id: '66f0c0ffee0000000000abcd', ...ejemplo } })

const json = (schema) => ({ 'application/json': { schema } })

// 3) Rutas.
export const colectivosPaths = {
  '/colectivos': {
    get: {
      tags: ['Colectivos'],
      summary: 'Listar colectivos',
      responses: {
        200: {
          description: 'Lista de colectivos',
          content: json(z.array(ColectivoResponse))
        }
      }
    },
    post: {
      tags: ['Colectivos'],
      summary: 'Crear un colectivo',
      requestBody: { required: true, content: json(ColectivoInput) },
      responses: {
        201: { description: 'Colectivo creado', content: json(ColectivoResponse) },
        ...errorResponses(400, 409)
      }
    }
  },
  '/colectivos/{id}': {
    get: {
      tags: ['Colectivos'],
      summary: 'Obtener un colectivo por id',
      requestParams: idParams('Id del colectivo'),
      responses: {
        200: { description: 'El colectivo', content: json(ColectivoResponse) },
        ...errorResponses(404)
      }
    },
    put: {
      tags: ['Colectivos'],
      summary: 'Reemplazar un colectivo',
      requestParams: idParams('Id del colectivo'),
      requestBody: { required: true, content: json(ColectivoInput) },
      responses: {
        200: { description: 'Colectivo actualizado', content: json(ColectivoResponse) },
        ...errorResponses(400, 404, 409)
      }
    },
    patch: {
      tags: ['Colectivos'],
      summary: 'Modificar parcialmente un colectivo',
      requestParams: idParams('Id del colectivo'),
      requestBody: { required: true, content: json(ColectivoPatchInput) },
      responses: {
        200: { description: 'Colectivo actualizado', content: json(ColectivoResponse) },
        ...errorResponses(400, 404, 409)
      }
    },
    delete: {
      tags: ['Colectivos'],
      summary: 'Eliminar un colectivo',
      requestParams: idParams('Id del colectivo'),
      responses: {
        204: { description: 'Colectivo eliminado' },
        ...errorResponses(404, 409)
      }
    }
  }
}
