import { z } from 'zod'
import { LogroSchema, LogroPatchSchema } from '../../schemas/LogroSchema.js'
import { ObjectIdSchema, pathParams } from '../components/params.docs.js'
import { errorResponses } from '../components/errors.docs.js'

const ejemplo = {
  titulo: 'Mapa navegable',
  descripcion: 'Primera versión pública del mapa',
  porcentajeConcrecion: 60,
  urlSistema: 'https://murales.example.org',
  urlCodigoFuente: 'https://git.example.org/furgoneta/mapa-de-murales'
}

const LogroInput = LogroSchema.meta({
  id: 'LogroInput',
  description:
    'Porcentaje de concreción entero entre 0 y 100. Los enlaces, si se envían, tienen que ser URLs http(s).',
  example: ejemplo
})
const LogroPatchInput = LogroPatchSchema.meta({
  id: 'LogroPatchInput',
  description: 'Al menos uno de los campos del logro',
  example: { porcentajeConcrecion: 75 }
})

// Coincide con toDTO() de LogroService.
const LogroResponse = z
  .object({
    id: ObjectIdSchema,
    proyectoId: ObjectIdSchema,
    fecha: z.string().datetime(),
    titulo: z.string(),
    descripcion: z.string(),
    porcentajeConcrecion: z.number().int(),
    urlSistema: z.string().nullable(),
    urlCodigoFuente: z.string().nullable()
  })
  .meta({
    id: 'Logro',
    description: 'Cada carga es un logro nuevo: el historial no se pisa.',
    example: {
      id: '66f0c0ffee0000000000ab01',
      proyectoId: '66f0c0ffee0000000000aa01',
      fecha: '2026-10-01T12:00:00.000Z',
      ...ejemplo
    }
  })

const json = (schema) => ({ 'application/json': { schema } })
const delProyecto = pathParams({
  colectivoId: 'Id del colectivo dueño del proyecto',
  proyectoId: 'Id del proyecto'
})
const delLogro = pathParams({
  colectivoId: 'Id del colectivo dueño del proyecto',
  proyectoId: 'Id del proyecto',
  logroId: 'Id del logro'
})
const edicion =
  'La carga es del colectivo dueño del proyecto. Si el proyecto está finalizado responde 400.'

export const logrosPaths = {
  '/colectivos/{colectivoId}/proyectos/{proyectoId}/logros': {
    post: {
      tags: ['Logros'],
      summary: 'Cargar un logro del proyecto',
      description: `${edicion} Devuelve la URL del logro en el header Location.`,
      requestParams: delProyecto,
      requestBody: { required: true, content: json(LogroInput) },
      responses: {
        201: { description: 'Logro cargado', content: json(LogroResponse) },
        ...errorResponses(400, 404)
      }
    }
  },
  '/colectivos/{colectivoId}/proyectos/{proyectoId}/logros/{logroId}': {
    put: {
      tags: ['Logros'],
      summary: 'Reemplazar un logro',
      description: edicion,
      requestParams: delLogro,
      requestBody: { required: true, content: json(LogroInput) },
      responses: {
        200: { description: 'Logro actualizado', content: json(LogroResponse) },
        ...errorResponses(400, 404)
      }
    },
    patch: {
      tags: ['Logros'],
      summary: 'Modificar parcialmente un logro',
      description: edicion,
      requestParams: delLogro,
      requestBody: { required: true, content: json(LogroPatchInput) },
      responses: {
        200: { description: 'Logro actualizado', content: json(LogroResponse) },
        ...errorResponses(400, 404)
      }
    },
    delete: {
      tags: ['Logros'],
      summary: 'Eliminar un logro',
      description: edicion,
      requestParams: delLogro,
      responses: {
        204: { description: 'Logro eliminado' },
        ...errorResponses(400, 404)
      }
    }
  },
  '/proyectos/{proyectoId}/logros': {
    get: {
      tags: ['Logros'],
      summary: 'Historial de logros de un proyecto',
      description: 'Del más reciente al más antiguo.',
      requestParams: pathParams({ proyectoId: 'Id del proyecto' }),
      responses: {
        200: { description: 'Logros del proyecto', content: json(z.array(LogroResponse)) },
        ...errorResponses(404)
      }
    }
  },
  '/proyectos/{proyectoId}/logros/{logroId}': {
    get: {
      tags: ['Logros'],
      summary: 'Obtener un logro',
      requestParams: pathParams({ proyectoId: 'Id del proyecto', logroId: 'Id del logro' }),
      responses: {
        200: { description: 'El logro', content: json(LogroResponse) },
        ...errorResponses(404)
      }
    }
  }
}
