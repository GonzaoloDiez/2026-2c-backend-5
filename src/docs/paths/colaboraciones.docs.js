import { z } from 'zod'
import {
  ColaboracionDateSchema,
  ColaboracionSchema
} from '../../schemas/ColaboracionSchema.js'
import { ObjectIdSchema, idParams, pathParams } from '../components/params.docs.js'
import { errorResponses } from '../components/errors.docs.js'

// El proyecto va en la URL (POST /proyectos/{proyectoId}/colaboraciones), no en el body.
const ejemplo = {
  proyectoId: '66f0c0ffee0000000000aa01',
  perfilId: '66f0c0ffee0000000000ff01',
  colaboradorId: '66f0c0ffee0000000000bb01',
  anonima: false
}

const ColaboracionInput = ColaboracionSchema.meta({
  id: 'ColaboracionInput',
  description:
    'Se anota a un perfil del proyecto. Con `anonima: true` la colaboración aparece en la plataforma sin indicar quién la hizo.',
  example: {
    colaboradorId: ejemplo.colaboradorId,
    perfilId: ejemplo.perfilId,
    anonima: ejemplo.anonima
  }
})
const ColaboracionPatchInput = ColaboracionDateSchema.meta({
  id: 'ColaboracionPatchInput',
  description:
    '`colaboradorId` tiene que ser el de quien se anotó (si no, 403). Se puede modificar la fecha o si la colaboración es anónima.',
  example: { colaboradorId: ejemplo.colaboradorId, anonima: true }
})

const ProyectoResponse = z.object({
  id: ObjectIdSchema,
  titulo: z.string(),
  colectivoId: ObjectIdSchema
})
const ColaboradorPublico = z.object({
  id: ObjectIdSchema,
  nombreFantasia: z.string().nullish(),
  nombre: z.string().nullish(),
  apellido: z.string().nullish()
})
const camposColaboracion = {
  id: ObjectIdSchema,
  fecha: z.string().datetime(),
  perfilId: ObjectIdSchema,
  anonima: z.boolean(),
  proyecto: ProyectoResponse
}

const ColaboracionResponse = z
  .object({
    ...camposColaboracion,
    colaborador: ColaboradorPublico.nullable().meta({
      description: 'null si la colaboración es anónima'
    })
  })
  .meta({
    id: 'Colaboracion',
    description:
      'Vista pública: nunca incluye datos de contacto, y si es anónima no dice quién la hizo.',
    example: {
      id: '66f0c0ffee0000000000cc01',
      fecha: '2026-10-24T18:00:00.000Z',
      perfilId: ejemplo.perfilId,
      anonima: false,
      proyecto: {
        id: ejemplo.proyectoId,
        titulo: 'Mapa de murales',
        colectivoId: '66f0c0ffee0000000000dd01'
      },
      colaborador: {
        id: ejemplo.colaboradorId,
        nombreFantasia: 'Dami',
        nombre: null,
        apellido: null
      }
    }
  })

const ColaboracionDelColectivoResponse = z
  .object({
    ...camposColaboracion,
    colaborador: ColaboradorPublico.extend({
      contacto: z
        .object({ mail: z.string().nullish(), numeroTelefono: z.string().nullish() })
        .nullish()
    })
      .nullable()
      .meta({ description: 'null si la colaboración es anónima' })
  })
  .meta({
    id: 'ColaboracionDelColectivo',
    description:
      'Vista del colectivo dueño del proyecto: incluye el contacto de quienes se anotaron, salvo en las anónimas.'
  })

const json = (schema) => ({ 'application/json': { schema } })
const proyectoParams = idParams('Id del proyecto', 'proyectoId')
const colaboradorParams = idParams('Id del colaborador', 'colaboradorId')

export const colaboracionesPaths = {
  '/proyectos/{proyectoId}/colaboraciones': {
    get: {
      tags: ['Colaboraciones'],
      summary: 'Listar colaboraciones de un proyecto',
      description: 'Incluye las anónimas, sin indicar quién las hizo. No incluye datos de contacto.',
      requestParams: proyectoParams,
      responses: {
        200: {
          description: 'Colaboraciones del proyecto',
          content: json(z.array(ColaboracionResponse))
        },
        ...errorResponses(404)
      }
    },
    post: {
      tags: ['Colaboraciones'],
      summary: 'Anotar un colaborador a un perfil del proyecto',
      description:
        'El colaborador tiene que tener todas las habilidades requeridas del perfil elegido, y el proyecto no puede estar finalizado. ' +
        'Puede anotarse a varios perfiles del mismo proyecto, pero no dos veces al mismo (409). ' +
        'Devuelve la URL de la colaboración en el header Location.',
      requestParams: proyectoParams,
      requestBody: { required: true, content: json(ColaboracionInput) },
      responses: {
        201: { description: 'Colaboración creada', content: json(ColaboracionResponse) },
        ...errorResponses(400, 404, 409)
      }
    }
  },
  '/colectivos/{colectivoId}/proyectos/{proyectoId}/colaboraciones': {
    get: {
      tags: ['Colaboraciones'],
      summary: 'Listar las colaboraciones de un proyecto, vistas por su colectivo',
      description:
        'Al anotarse, los datos de contacto de la colaboradora quedan visibles para el colectivo del proyecto. ' +
        'Si el proyecto no es de ese colectivo responde 404.',
      requestParams: pathParams({
        colectivoId: 'Id del colectivo dueño del proyecto',
        proyectoId: 'Id del proyecto'
      }),
      responses: {
        200: {
          description: 'Colaboraciones con el contacto de quienes se anotaron',
          content: json(z.array(ColaboracionDelColectivoResponse))
        },
        ...errorResponses(404)
      }
    }
  },
  '/colaboradores/{colaboradorId}/colaboraciones': {
    get: {
      tags: ['Colaboraciones'],
      summary: 'Listar el historial de colaboraciones de un colaborador',
      description:
        'No incluye las anónimas: la URL ya dice de quién es el historial, así que mostrarlas revelaría quién las hizo.',
      requestParams: colaboradorParams,
      responses: {
        200: {
          description: 'Colaboraciones públicas del colaborador',
          content: json(z.array(ColaboracionResponse))
        },
        ...errorResponses(404)
      }
    }
  },
  '/colaboraciones/{id}': {
    get: {
      tags: ['Colaboraciones'],
      summary: 'Obtener una colaboración por id',
      description: 'Si es anónima, se devuelve sin indicar quién la hizo.',
      requestParams: idParams('Id de la colaboración'),
      responses: {
        200: { description: 'La colaboración', content: json(ColaboracionResponse) },
        ...errorResponses(404)
      }
    },
    patch: {
      tags: ['Colaboraciones'],
      summary: 'Modificar una colaboración por id',
      requestParams: idParams('Id de la colaboración'),
      requestBody: { required: true, content: json(ColaboracionPatchInput) },
      responses: {
        200: {
          description: 'Colaboración actualizada',
          content: json(ColaboracionResponse)
        },
        ...errorResponses(400, 403, 404)
      }
    },
    delete: {
      tags: ['Colaboraciones'],
      summary: 'Eliminar una colaboración por id',
      requestParams: idParams('Id de la colaboración'),
      responses: {
        204: { description: 'Colaboración eliminada' },
        ...errorResponses(404)
      }
    }
  }
}
