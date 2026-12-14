import { z } from 'zod'
import {
  HabilidadSchema,
  HabilidadPatchSchema
} from '../../schemas/HabilidadSchema.js'
import { errorResponses } from '../components/errors.docs.js'

const ejemplo = {
  titulo: 'Desarrollo Web React',
  descripcion: 'Construcción de interfaces con React'
}

// Request: se reutilizan los schemas de validación. El código NO se envía:
// lo genera el dominio a partir del título.
const HabilidadInput = HabilidadSchema.meta({
  id: 'HabilidadInput',
  example: ejemplo
})
const HabilidadPatchInput = HabilidadPatchSchema.meta({
  id: 'HabilidadPatchInput',
  description: 'Al menos uno de los campos. El código no se modifica.'
})

// Response: coincide con toDTO() de HabilidadService.
const HabilidadResponse = z
  .object({
    codigo: z.string().meta({
      description:
        'Identificador único, derivado del título (minúsculas, sin tildes, separado con "_")'
    }),
    titulo: z.string(),
    descripcion: z.string()
  })
  .meta({
    id: 'Habilidad',
    example: { codigo: 'desarrollo_web_react', ...ejemplo }
  })

const codigoParams = {
  path: z.object({
    codigo: z
      .string()
      .meta({ description: 'Código de la habilidad', example: 'desarrollo_web_react' })
  })
}

const json = (schema) => ({ 'application/json': { schema } })

export const habilidadesPaths = {
  '/habilidades': {
    get: {
      tags: ['Habilidades'],
      summary: 'Listar habilidades',
      responses: {
        200: {
          description: 'Catálogo de habilidades',
          content: json(z.array(HabilidadResponse))
        }
      }
    },
    post: {
      tags: ['Habilidades'],
      summary: 'Crear una habilidad',
      description:
        'El código se genera a partir del título. Si ya existe una habilidad con ese código, responde 409.',
      requestBody: { required: true, content: json(HabilidadInput) },
      responses: {
        201: { description: 'Habilidad creada', content: json(HabilidadResponse) },
        ...errorResponses(400, 409)
      }
    }
  },
  '/habilidades/{codigo}': {
    get: {
      tags: ['Habilidades'],
      summary: 'Obtener una habilidad por código',
      requestParams: codigoParams,
      responses: {
        200: { description: 'La habilidad', content: json(HabilidadResponse) },
        ...errorResponses(404)
      }
    },
    put: {
      tags: ['Habilidades'],
      summary: 'Reemplazar una habilidad',
      description:
        'Reemplaza título y descripción. El código no cambia aunque cambie el título.',
      requestParams: codigoParams,
      requestBody: { required: true, content: json(HabilidadInput) },
      responses: {
        200: { description: 'Habilidad actualizada', content: json(HabilidadResponse) },
        ...errorResponses(400, 404)
      }
    },
    patch: {
      tags: ['Habilidades'],
      summary: 'Modificar parcialmente una habilidad',
      description: 'El código no cambia aunque cambie el título.',
      requestParams: codigoParams,
      requestBody: { required: true, content: json(HabilidadPatchInput) },
      responses: {
        200: { description: 'Habilidad actualizada', content: json(HabilidadResponse) },
        ...errorResponses(400, 404)
      }
    },
    delete: {
      tags: ['Habilidades'],
      summary: 'Eliminar una habilidad',
      requestParams: codigoParams,
      responses: {
        204: { description: 'Habilidad eliminada' },
        ...errorResponses(404)
      }
    }
  }
}
